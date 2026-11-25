# App web de Guikidd (versión para pruebas)

El mismo código de la app, exportado para el navegador: se entra con un enlace, sin instalar nada.

- **Exportar:** `npx expo export -p web` (queda en `dist/`).
- **Probar en este Mac:** `node scripts/servir-web.mjs` → http://localhost:8090 (imita a Vercel).
- **Publicar:** `vercel.json` ya está listo (toda ruta entrega `index.html`).

## Qué cambia respecto del teléfono

Expo usa los archivos `.web` en el navegador; el teléfono no los toca.

| Pieza | Teléfono | Navegador |
|---|---|---|
| Datos de la familia (`cajon`) | SQLite | localStorage |
| PIN y recuperación (`llavero`) | Llavero cifrado | localStorage, **sin cifrar** |
| Fotos (`fotoNino`) | Archivo en la app | Copia de 480 px en localStorage |
| Sonidos (`sonidos`) | expo-audio | Reproductor del navegador |
| Anuncios (`anunciar`) | VoiceOver / TalkBack | Zona aria-live |
| Más ideas en la web (`web-actividades`) | La web dentro de la app | Lista con las 11 actividades |

## Límites

- Los datos quedan en ese navegador: no se sincronizan ni llegan a un servidor. Al borrar los datos del sitio o en ventana privada se pierden.
- El PIN no está protegido de verdad: no usar datos personales reales en las pruebas.
- La lista de actividades (`codigoWeb.ts`) es una copia: si la web de Guikidd agrega una, hay que sumarla.
- Lleva `noindex`: los buscadores no deberían mostrarla, pero cualquiera con el enlace puede entrar.
