# love.exe

Una terminal de Navidad con ilustraciones de Vitani y contenido cifrado.

## Uso

Abrir `index.html` en un navegador actualizado o visitar el sitio publicado.
No necesita instalación, dependencias ni compilación.

## Publicación

Después de integrar el pull request en `main`, configurar **Settings → Pages**:

- Source: **Deploy from a branch**.
- Branch: **main**.
- Folder: **/(root)**.

Dirección prevista: https://sjar03.github.io/love.exe/

Los cambios se preparan en una rama y se integran mediante pull request.
GitHub Pages publica la versión de `main`.

## Contenido privado

`index.html` contiene la portada pública y el contenido privado cifrado.
La contraseña y la clave no se guardan en el repositorio.
El cifrado no impide que alguien intente adivinar la contraseña sin conexión.

Para personalizar regalos o textos privados, hay que descifrar el contenido
localmente y volver a cifrarlo. No subir versiones descifradas ni contraseñas.

## Editar y volver a cifrar

Requiere Node.js 20 o posterior, sin instalar paquetes. Desde la carpeta del proyecto:

En esta computadora, si el comando `node` falla por permisos del gestor Volta,
usa `& 'C:\Program Files\nodejs\node.exe'` en lugar de `node` en los comandos.
Ese ejecutable local también está instalado.

```powershell
node tools/private-content.mjs decrypt
```

Escribe la contraseña actual cuando la pida; no se muestra ni se guarda.
Esto crea `private/content.html`, ignorado por Git. Si ya existe, la herramienta
se detiene para no sobrescribir tus ediciones.

Edita ese archivo:

- `REGALOS`: nombres, notas, enlaces e imágenes integradas.
- `function letter()`: carta personal.
- `function surprise()`: vale y películas.
- `<style>`: apariencia del contenido privado.

Después ejecuta:

```powershell
node tools/private-content.mjs encrypt
```

Introduce la misma contraseña. La herramienta comprueba la clave actual,
genera salt e IV nuevos, cifra y verifica el resultado antes de actualizar
`index.html`. La portada pública queda conservada. Revisa la web con Ctrl+F5.
Este comando mantiene la contraseña actual; no sirve para cambiarla.

Si editas solo la portada, el botón de la pista o la pantalla de acceso,
trabaja directamente en `index.html`, sin tocar el bloque `SEALED`.

Antes de subir:

```powershell
git status --short
git check-ignore private/content.html
```

El segundo comando debe devolver `private/content.html`. No subas esa carpeta
ni su contenido. Cuando termines, puedes eliminar manualmente la copia
descifrada de `private/`. Conserva `index.html`, que permite recuperarla con la clave.

### Continuar desde otro chat de Codex

Abre este repositorio y pide:

> Lee AGENTS.md y README.md. Quiero modificar la carta o la lista de regalos.
> Usa tools/private-content.mjs y conserva el contenido cifrado en index.html.
> No guardes la contraseña ni subas archivos descifrados. Trabaja en una rama;
> yo haré el PR y la integración.

Ese chat deberá pedirte la contraseña si no la tiene en su contexto. No hace
falta guardar ni copiar esta conversación completa.

La herramienta también exporta funciones para que Codex trabaje en memoria:

```javascript
const { decryptHtml, encryptHtml } = await import('./tools/private-content.mjs');
// password es una variable en memoria, nunca un literal en un archivo versionado.
const privateHtml = decryptHtml(publicHtml, password);
const updatedPublicHtml = encryptHtml(publicHtml, editedPrivateHtml, password);
```

Para ejecución no interactiva existe `--password-stdin`. No escribas la clave
literal en comandos de PowerShell: quedarían en su historial. Para uso manual,
prefiere el modo interactivo de arriba.

### Formato del cifrado

- Algoritmo: AES-256-GCM.
- Clave: PBKDF2-HMAC-SHA256, 600000 iteraciones, 32 bytes.
- `salt`: 16 bytes aleatorios, en Base64.
- `iv`: 12 bytes aleatorios, en Base64.
- Datos autenticados adicionales (AAD): texto UTF-8 `navidad-v2`.
- `data`: contenido cifrado seguido de la etiqueta GCM de 16 bytes, todo en Base64.
- `iterations`: número usado para derivar la clave.

El navegador usa Web Crypto para hacer la misma operación al entrar.
El sitio público debe servirse por HTTPS, como en GitHub Pages. Descifrar
es recuperar el HTML privado; no es quitar u ocultar un bloqueo visual.
