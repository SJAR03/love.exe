# Instrucciones para futuros chats de Codex

- Lee el README antes de editar la página.
- Respeta la preferencia del usuario de evitar compilaciones, ejecución de la app y logs innecesarios. Este sitio no requiere compilación.
- Trabaja en una rama. Publica mediante pull request a `main`; no hagas push directo a `main` ni eludas protecciones. El usuario se encarga del PR y la integración salvo una instrucción posterior explícita.
- El archivo desplegable es `index.html`. Mantén el formato de una sola página con imágenes integradas.
- La portada y el acceso son públicos. Carta, regalos, vale, estilos, scripts e imágenes de la parte privada están dentro de `const SEALED`.
- Nunca pongas contraseñas, claves derivadas ni contenido descifrado en archivos versionados, mensajes de commit, descripciones de PR o salidas de herramientas.
- La contraseña no está en el repositorio. Si no está disponible en el contexto del nuevo chat, solicítala al usuario. No intentes adivinarla.
- Usa `tools/private-content.mjs`: exporta `decryptHtml(publicHtml, password)` y `encryptHtml(publicHtml, privateHtml, password)`. Preferiblemente edita en memoria; para edición manual, usa únicamente `private/content.html`, que está ignorado por Git.
- No alteres AES-256-GCM, PBKDF2-SHA256, 600000 iteraciones, salt de 16 bytes, IV de 12 bytes, AAD `navidad-v2` ni la etiqueta de 16 bytes al final de `data` sin actualizar también el descifrador del navegador.
- Al cifrar, conserva la portada pública, genera salt e IV nuevos y comprueba que se puede recuperar exactamente el contenido privado.
- Revisa qué archivos vas a subir. Nunca agregues `private/` con `git add -f` ni la publiques.
- No prometas que el cifrado es imposible de romper: un visitante puede intentar adivinar la contraseña sin conexión.
- En textos para ella, usa tú/ti y amorcito; los comandos van en inglés. Conserva el significado de las palabras del usuario sin inventar hechos personales.
