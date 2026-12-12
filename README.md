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
