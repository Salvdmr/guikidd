# Guikidd — app móvil (Expo + TypeScript)

Proyecto de título INACAP · Salvador Del Mauro y Nacael Bravo.

## Cómo abrirla en tu iPhone

```bash
cd ~/Proyectos/guikidd
npm install          # solo la primera vez (o cuando cambien las dependencias)
npx expo start       # enciende la app
```

Escanea el código QR con la cámara del iPhone (Mac y iPhone en la misma WiFi).
Si no conecta: `npx expo start --tunnel`.

## Dónde está cada cosa

| Carpeta / archivo | Qué contiene |
| --- | --- |
| `src/app/` | Pantallas. Cada archivo es una pantalla (`index.tsx` = bienvenida). |
| `src/app/_layout.tsx` | Carga de fuentes y navegación general. |
| `src/theme/tokens.ts` | **Colores, fuentes, tamaños y espacios.** Cambia aquí y cambia toda la app. |
| `src/components/ui/` | Piezas reutilizables: botón, campo de texto, chips, barra de progreso… |
| `src/components/brand/` | Logo y personajes Guikidd. |
| `src/lib/progreso.ts` | Reglas de XP y niveles (un solo lugar para que todo coincida). |

## Pantallas actuales (Fase 1)

- `/` — ¿Quién eres hoy?
- `/registro` — Crea tu perfil familiar
- `/nino` — vista previa del modo niño
- `/tutor` — vista previa del panel del tutor

## Accesibilidad incluida

- Etiquetas arriba de cada campo; errores anunciados por VoiceOver.
- Áreas táctiles de 48 px o más.
- Contraste AA: textos pequeños usan las variantes oscuras de la paleta.
- Respeta "Reducir movimiento" del iPhone (las animaciones se apagan).
- Texto escalable con el tamaño de letra del sistema.
- Diseño de dos columnas en tablet u horizontal.
