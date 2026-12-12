import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { emitKeypressEvents } from 'node:readline';

const PAYLOAD = /\bconst SEALED\s*=\s*(\{[^;]+\});/;
const AAD = Buffer.from('navidad-v2', 'utf8');
const ITERATIONS = 600000;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function readPayload(html) {
  const match = html.match(PAYLOAD);
  if (!match) throw new Error('No se encontró el bloque SEALED en el HTML.');
  const payload = JSON.parse(match[1]);
  if (!Number.isSafeInteger(payload.iterations) || payload.iterations < ITERATIONS || payload.iterations > 10000000) {
    throw new Error('Cantidad de iteraciones no admitida.');
  }
  for (const field of ['salt', 'iv', 'data']) {
    if (typeof payload[field] !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload[field])) {
      throw new Error(`Campo cifrado no válido: ${field}.`);
    }
  }
  if (Buffer.from(payload.salt, 'base64').length !== 16 || Buffer.from(payload.iv, 'base64').length !== 12 || Buffer.from(payload.data, 'base64').length < 16) {
    throw new Error('Longitudes del contenido cifrado no válidas.');
  }
  return payload;
}

function requirePassword(password) {
  if (typeof password !== 'string' || !password.length) throw new Error('La contraseña no puede estar vacía.');
}

export function decryptHtml(html, password) {
  requirePassword(password);
  const payload = readPayload(html);
  const key = pbkdf2Sync(password, Buffer.from(payload.salt, 'base64'), payload.iterations, 32, 'sha256');
  try {
    const bytes = Buffer.from(payload.data, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(payload.iv, 'base64'));
    decipher.setAAD(AAD);
    decipher.setAuthTag(bytes.subarray(-16));
    return Buffer.concat([decipher.update(bytes.subarray(0, -16)), decipher.final()]).toString('utf8');
  } catch {
    throw new Error('No se pudo descifrar: contraseña incorrecta o contenido alterado.');
  } finally {
    key.fill(0);
  }
}

export function encryptHtml(publicHtml, privateHtml, password) {
  requirePassword(password);
  // Validar que el archivo de destino tiene el formato esperado.
  readPayload(publicHtml);
  if (typeof privateHtml !== 'string' || !privateHtml.trim()) throw new Error('El HTML privado está vacío.');
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256');
  try {
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(AAD);
    const bytes = Buffer.concat([cipher.update(privateHtml, 'utf8'), cipher.final(), cipher.getAuthTag()]);
    const payload = {
      iterations: ITERATIONS,
      salt: salt.toString('base64'),
      iv: iv.toString('base64'),
      data: bytes.toString('base64'),
    };
    return publicHtml.replace(PAYLOAD, () => `const SEALED=${JSON.stringify(payload)};`);
  } finally {
    key.fill(0);
  }
}

async function passwordFromInput(fromStdin) {
  if (fromStdin) {
    let input = '';
    for await (const chunk of process.stdin) input += chunk.toString();
    const password = input.replace(/\r?\n$/, '');
    if (/[\r\n]/.test(password)) throw new Error('Envía solamente la contraseña en una línea.');
    requirePassword(password);
    return password;
  }
  if (!process.stdin.isTTY) throw new Error('Usa una terminal interactiva o --password-stdin.');
  return new Promise((resolvePassword, reject) => {
    let password = '';
    emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stderr.write('Contraseña (no se muestra): ');
    function finish(error) {
      process.stdin.off('keypress', onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stderr.write('\n');
      if (error) reject(error);
      else resolvePassword(password);
    }
    function onKey(text, key = {}) {
      if (key.ctrl && key.name === 'c') return finish(new Error('Operación cancelada.'));
      if (key.name === 'return' || key.name === 'enter') {
        if (!password.length) return finish(new Error('La contraseña no puede estar vacía.'));
        return finish();
      }
      if (key.name === 'backspace') password = Array.from(password).slice(0, -1).join('');
      else if (!key.ctrl && !key.meta && text && !/[\u0000-\u001f\u007f]/.test(text)) password += text;
    }
    process.stdin.on('keypress', onKey);
  });
}

async function main() {
  const [command, ...flags] = process.argv.slice(2);
  if (!['decrypt', 'encrypt'].includes(command) || flags.some(flag => flag !== '--password-stdin')) {
    throw new Error('Uso: node tools/private-content.mjs decrypt|encrypt [--password-stdin]');
  }
  const indexPath = resolve(ROOT, 'index.html');
  const privatePath = resolve(ROOT, 'private', 'content.html');
  const publicHtml = await readFile(indexPath, 'utf8');
  let password = await passwordFromInput(flags.includes('--password-stdin'));
  try {
    if (command === 'decrypt') {
      const clear = decryptHtml(publicHtml, password);
      await mkdir(dirname(privatePath), { recursive: true });
      try {
        await writeFile(privatePath, clear, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      } catch (error) {
        if (error.code === 'EEXIST') throw new Error('private/content.html ya existe. Conserva tus ediciones; no se sobrescribió.');
        throw error;
      }
      process.stdout.write('Creado private/content.html. Es privado y Git lo ignora.\n');
    } else {
      // Confirmar la clave actual antes de reemplazar el archivo público.
      decryptHtml(publicHtml, password);
      const clear = await readFile(privatePath, 'utf8');
      const next = encryptHtml(publicHtml, clear, password);
      if (decryptHtml(next, password) !== clear) throw new Error('Falló la comprobación del cifrado. No se guardó.');
      await writeFile(indexPath, next, 'utf8');
      process.stdout.write('Actualizado index.html. Revisa la web antes de subir la rama.\n');
    }
  } finally {
    password = '';
  }
}

if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
