# Enlace entre la web y la app de Guikidd

La web funciona como banco de actividades. El tutor la abre desde la app, elige una actividad y la trae a la pantalla "Nueva misión", donde la revisa y se la asigna a un niño.

El código de la app que maneja esto está en `src/lib/enlaceWeb.ts`.

## 1. Ida: la app abre la web

La app abre esta dirección en el Safari integrado del iPhone:

```
https://guikidd-web.vercel.app/actividades.html?desde=app&edad=9&gustos=Deportes,Ciencia&volver=<url-de-vuelta>
```

| Parámetro | Ejemplo | Para qué sirve |
|---|---|---|
| `desde` | `app` | Indica que la abrió la app; la web debe mostrar el botón "Usar en Guikidd". |
| `edad` | `9` | Edad del niño (opcional), para filtrar actividades. |
| `gustos` | `Deportes,Ciencia` | Gustos del niño separados por coma (opcional), para ordenar recomendaciones. |
| `volver` | `guikidd://nueva-mision` | Dirección a la que la web debe volver. Viene codificada; en desarrollo con Expo Go empieza con `exp://`. Usar tal cual llega. |

Gustos posibles: Deportes, Lectura, Música, Dibujo y arte, Videojuegos, Naturaleza, Animales, Ciencia, Cocinar, Bailar, Construir, Manualidades.

## 2. Vuelta: la web devuelve la actividad

Cuando el tutor toca "Usar en Guikidd", la web navega a la dirección `volver`, agregando la actividad como parámetros:

```
<volver>?titulo=Leer%20un%20cap%C3%ADtulo&descripcion=Un%20cap%C3%ADtulo%20de%20su%20libro&categoria=Cognitiva&icono=%F0%9F%93%96&duracion=20&minutos=20&pasos=Elige%20tu%20libro%7CLee%20un%20cap%C3%ADtulo%7CCu%C3%A9ntale%20a%20tu%20tutor
```

| Parámetro | Obligatorio | Formato | Límite |
|---|---|---|---|
| `titulo` | Sí | Texto | 3 a 40 caracteres |
| `descripcion` | No | Texto | 60 caracteres |
| `categoria` | No | `Cognitiva`, `Física`, `Hogar`, `Creativa` o `Social` | Si no coincide, queda `Cognitiva` |
| `icono` | No | Un emoji | — |
| `duracion` | No | Minutos que dura la actividad | 5 a 90, se redondea a múltiplos de 5 |
| `minutos` | No | Minutos de pantalla que gana | 5 a 90, se redondea a múltiplos de 5 |
| `pasos` | No | Pasos separados por `\|` | Máximo 6, de 60 caracteres cada uno |

Notas:

- Todos los valores deben ir codificados (`encodeURIComponent`).
- La app agrega sola el último paso, "Avísale a tu tutor con un toque"; no hace falta mandarlo.
- La app valida y recorta todo lo que llega. Si falta `titulo`, el enlace se ignora.
- Si `volver` ya trae `?`, agregar los parámetros con `&`.

Ejemplo en JavaScript para el botón "Usar en Guikidd":

```js
const volver = new URLSearchParams(location.search).get('volver');
const datos = new URLSearchParams({
  titulo: actividad.titulo,
  descripcion: actividad.descripcion,
  categoria: actividad.categoria,
  icono: actividad.icono,
  duracion: String(actividad.duracion),
  minutos: String(actividad.minutos),
  pasos: actividad.pasos.join('|'),
});
location.href = `${volver}${volver.includes('?') ? '&' : '?'}${datos}`;
```

## 3. Estado actual (29 de octubre de 2026)

- La app ya abre `https://guikidd-web.vercel.app/actividades.html` desde "Nueva misión" y desde la Biblioteca. La dirección sin `.html` (`/actividades`) da 404.
- **Falta en la web (para tu compañero):**
  1. **No pedir el perfil cuando viene de la app.** Hoy `app.js` manda a `ingreso.html` si no hay perfil guardado, y el navegador que abre la app parte sin perfil, así que el tutor ve "Crea tu perfil familiar" antes de las actividades. Sugerencia: si la dirección trae `desde=app`, no redirigir (y guardar `volver` en `sessionStorage` para no perderlo al navegar).
  2. **Botón "Usar en Guikidd"** en `actividad.html` (o en cada tarjeta), visible solo si hay `volver`. Ejemplo con los campos de `datos.js`:

```js
// En actividad.html, con la actividad `a` ya cargada (window.GUIKIDD_DATOS)
var volver = new URLSearchParams(location.search).get('volver') || sessionStorage.getItem('guikidd-volver');
if (volver) {
  // enfoque de la web → categoría de la app
  var CATEGORIA = { movimiento: 'Física', creatividad: 'Creativa', emociones: 'Social', naturaleza: 'Cognitiva', lenguaje: 'Cognitiva' };
  var ICONO = { movimiento: '🏃', creatividad: '🎨', emociones: '💛', naturaleza: '🌿', lenguaje: '📚' };
  var datos = new URLSearchParams({
    titulo: a.titulo,
    descripcion: a.descripcion.split('.')[0],      // la app recorta a 60 caracteres
    categoria: CATEGORIA[a.enfoque] || 'Cognitiva',
    icono: ICONO[a.enfoque] || '⭐',
    duracion: String(a.duracion),
    minutos: String(a.duracion),                    // minutos de pantalla que gana
    pasos: a.pasos.map(function (p) { return p.titulo; }).join('|')
  });
  boton.addEventListener('click', function () {
    location.href = volver + (volver.indexOf('?') >= 0 ? '&' : '?') + datos.toString();
  });
}
```

  3. (Opcional) Usar `edad` para dejar elegido el filtro: 6–8 → `6-8`, 9–10 → `9-10`, 11–12 → `11-12`.

## 4. Cambiar la dirección

La dirección vive en `URL_WEB_GUIKIDD` dentro de `src/lib/enlaceWeb.ts`, sin `/` al final. Si queda vacía, la app muestra "Muy pronto" en vez de abrirla.
