# Enlace entre la web y la app de Guikidd

La web funciona como banco de actividades. El tutor la abre desde la app, toca **"Añadir a la app"** en una actividad y esta aparece en la pantalla "Nueva misión", donde la revisa y se la asigna a un niño.

El código de la app que maneja esto está en `src/lib/enlaceWeb.ts`.

## 1. Cómo funciona hoy (botón "Añadir a la app")

1. En "Nueva misión" (o en la Biblioteca) el tutor toca **"Más ideas en la web"**.
2. La app abre `https://guikidd-web.vercel.app/actividades.html?desde=app&edad=9&gustos=...` **dentro de la app** (WebView, pantalla `src/app/web-actividades.tsx`), como una hoja que sube desde abajo.
3. Antes de cargar, la app deja en el `localStorage` de la web un perfil (`guikidd-perfil`) con el nombre del tutor y de los hijos, **solo si la web no tenía uno**. Así la web no pide "Crea tu perfil familiar".
4. Cuando el tutor toca "Añadir a la app", la web guarda la actividad en `guikidd-estado.misiones` y dispara el evento `guikidd:cambio`. Un script que la app inyecta escucha ese evento, lee la actividad con `Guikidd.misiones()` y se la manda a la app con `window.ReactNativeWebView.postMessage`.
5. Al tocar "Listo", la última actividad añadida queda **cargada** en "Nueva misión", y todas las añadidas aparecen primero en "Ideas para…" con la etiqueta "De la web".

**No hace falta ningún cambio en la web** mientras se mantengan estos nombres:

| Lo que usa la app | Dónde está en la web |
|---|---|
| `window.Guikidd.misiones()` → `[{ id, fecha, item }]` | `app.js` |
| Evento `guikidd:cambio` con `detail = { coleccion: 'misiones', id, activo }` | `app.js` (`escribir`) |
| Campos de la actividad: `id`, `titulo`, `descripcion`, `enfoque`, `duracion`, `edad: [min, max]`, `pasos: [{ titulo }]` | `datos.js` |
| Clave del perfil `guikidd-perfil` con `{ tutor, hijos: [{ nombre, edad }] }` | `app.js` |

Si se cambia alguno de esos nombres, hay que avisar para ajustar `src/lib/enlaceWeb.ts`.

**Cómo se traduce cada actividad:**

- `enfoque` → tipo de misión: movimiento → Física, creatividad → Creativa, emociones → Social, naturaleza y lenguaje → Cognitiva.
- `descripcion` → primera oración, máximo 60 caracteres.
- `pasos[].titulo` → pasos de la misión (máximo 6); la app agrega al final "Avísale a tu tutor con un toque".
- `duracion` → duración y minutos de pantalla que gana (entre 5 y 90).

La app valida todo lo que llega: solo acepta mensajes de `https://guikidd-web.vercel.app`, recorta los textos y descarta actividades sin título. Los enlaces que salen de la web se abren en Safari, fuera de la app.

## 2. Alternativa: volver por enlace (opcional)

La app también acepta que la web la abra con un enlace, por ejemplo si algún día se usa la web fuera de la app:

```
guikidd://nueva-mision?titulo=...&descripcion=...&categoria=Física&icono=🏃&duracion=20&minutos=20&pasos=Paso%201|Paso%202
```

Se aplican los mismos límites que arriba. `categoria` debe ser `Cognitiva`, `Física`, `Hogar`, `Creativa` o `Social`.

## 3. Cambiar la dirección

La dirección vive en `URL_WEB_GUIKIDD` dentro de `src/lib/enlaceWeb.ts`, sin `/` al final. La página del banco es `actividades.html`; la dirección sin `.html` da 404 en Vercel.
