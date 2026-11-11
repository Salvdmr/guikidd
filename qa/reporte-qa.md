# Reporte QA — Guikidd

**Fecha:** 10 de noviembre de 2026
**Versión probada:** commit `036b0ac` (rama `main`), Expo SDK 58 en Expo Go
**Dispositivos:** simulador iPhone 17 (402 × 874 pt) y simulador iPhone 17 Pro Max (440 × 956 pt), iOS
**Datos:** datos de ejemplo de la app (familia de Ana con Mateo, Rafael y Sofía). Durante la prueba se agregó al niño "Tomas", se aprobó una misión, se devolvió otra, se envió "Leer 20 minutos" y Mateo propuso "Cuento dibujado".
**Capturas:** carpeta `qa/capturas/` (61 imágenes).

> Alcance: probar y reportar. No se modificó ningún archivo del proyecto, salvo esta carpeta `qa/`.

---

## 1. Resumen por severidad

| Severidad | Cantidad |
|---|---|
| Crítica | 0 |
| Alta | 2 |
| Media | 10 |
| Baja | 20 |
| **Total** | **32** |

La app no se cayó en ningún momento y Metro no mostró errores ni advertencias. Los flujos principales funcionan de punta a punta:
- **Tutor:** crea una misión, el niño la hace y la envía, el tutor la aprueba y el niño abre su premio.

Los problemas más serios son de dos tipos:
- un error en la confirmación de envío de la pestaña "En curso";
- lo que **falta**: ajustes del tutor, editar o borrar perfiles, y cerrar sesión.

### Top 5 prioridades

1. **QA-01 (Alta). La confirmación de envío muestra otra misión, y "deshacer" no deshace nada.** Al enviar una misión desde la pestaña En curso, el aviso "¡Listo! Se la enviaste a Ana" nombra la *siguiente* misión, con su XP y sus minutos. Además, "Me equivoqué, deshacer" dice "Envío deshecho", pero la misión sigue enviada.
2. **QA-02 (Alta). El tutor no tiene ajustes.** No puede cerrar sesión, cambiar el PIN, configurar los minutos o premios de forma general, ni editar la familia.
3. **QA-03 / QA-04 (Media). Promesas de cuenta que no se cumplen.**
   - El registro pide correo y contraseña "para entrar y recuperar tu cuenta", pero nunca se usan.
   - Para recuperar el PIN se sugiere reinstalar la app, lo que borra los datos.
4. **QA-06 (Media). Las cifras del Inicio del tutor se contradicen.** Dice "3 Misiones listas" frente a "2 misiones por aprobar", y la frase "25% de sus metas sin alertas" no se entiende.
5. **QA-10 / QA-11 / QA-12 (Media). Estados vacíos del niño confusos.**
   - Al niño sin misiones se le felicita "¡Bien hecho!" sin que haya hecho nada.
   - La pestaña En curso rebota sin explicar por qué.
   - Con 0 minutos, "Usar mi tiempo" se ve disponible.

---

## 2. Tabla de hallazgos

| ID | Perfil | Pantalla | Categoría | Severidad | Descripción | Cómo reproducirlo | Captura | Sugerencia |
|---|---|---|---|---|---|---|---|---|
| QA-01 | Niño | En curso → "¡Listo! Se la enviaste a Ana" | Funcional | Alta | Al enviar, la pestaña cambia sola a la siguiente misión activa, y el aviso usa esa misión. En la prueba se envió "Leer 20 minutos" (+50 XP, +20 min) y el aviso mostró "Hacer la tarea de mates 30 min" (+60 XP, +25 min). "Me equivoqué, deshacer" intenta deshacer la misión equivocada: no pasa nada, pero se anuncia "Envío deshecho" y "Leer 20 minutos" sigue enviada. Si no queda otra misión activa, la pestaña probablemente redirige a Misiones y el aviso ni se ve (no verificado). | 1. Entrar como Mateo, que tiene 2 misiones "en curso". 2. Abrir la pestaña En curso. 3. Marcar todos los pasos. 4. Tocar "Marcar como listo". | nino-13-pasos-completos, nino-14-mision-enviada | Guardar en el aviso la misión que se envió, no la que se muestra ahora. Otra opción: no cambiar la misión de la pestaña mientras el aviso está abierto. |
| QA-02 | Tutor | General (Inicio, Progreso, Biblioteca) | Funcional | Alta | No existe una pantalla de ajustes. El tutor no puede: cerrar sesión o volver al selector de perfiles (solo con "Modo Niño"); cambiar el PIN; definir de forma general cuántos minutos vale cada misión, el tope diario o los premios; ni editar los datos de la familia. | Buscar "Ajustes", "Cerrar sesión" o "Cambiar PIN" en las 4 pestañas del tutor. | tutor-10-inicio-tutor, tutor-30-progreso | Agregar Ajustes (ícono en el encabezado del tutor) con PIN, tiempo y premios por defecto, familia, y "Salir del modo tutor". |
| QA-03 | Tutor | Registro | Incoherencia | Media | Se pide correo y contraseña ("Con ellos entras a la app y recuperas tu cuenta"), pero después solo se entra con el PIN y no hay recuperación de cuenta. | Abrir Registro y leer el texto bajo "Correo". Luego entrar como tutor: solo se pide el PIN. | tutor-01-registro | Quitar correo y contraseña hasta que exista una cuenta en línea, o cambiar el texto a "para la versión con cuenta". |
| QA-04 | Tutor | PIN | Incoherencia | Media | "¿Olvidaste tu PIN? Por ahora se recupera reinstalando la app": reinstalar borra toda la familia. Además menciona una cuenta en línea que no existe. En el testeo con padres puede verse como un callejón sin salida. | Inicio → Soy Tutor → leer el pie de la pantalla del PIN. | tutor-08-pin | Ofrecer una pregunta de seguridad o el correo del registro, o al menos advertir que se pierden los datos. |
| QA-05 | Tutor | Validar | Visual | Media | Con 4 niños, el filtro "Todos" se corta en dos líneas ("Todo / s"). | Agregar un 4.º niño → pestaña Validar. | tutor-33-validar-recibida | Permitir desplazamiento horizontal en el filtro, o acortar los nombres con "…" y fijar un ancho mínimo para "Todos". |
| QA-06 | Tutor | Inicio tutor | Incoherencia | Media | "3 Misiones listas" (suma aprobadas y enviadas) junto a "2 misiones por aprobar". "Fomentando acuerdos sanos: … el 25% de sus metas sin alertas" no explica qué son las alertas. | Entrar como tutor y comparar la franja ámbar con "Resumen de hoy". | tutor-10-inicio-tutor, tutor-32-inicio-tras-envio | Separar "Aprobadas hoy" de "Por aprobar" y reescribir la frase, por ejemplo: "Hoy tus hijos cumplieron 1 de 4 misiones". |
| QA-07 | Tutor | Inicio tutor (lista de niños) | Funcional | Media | Una vez creado un niño, no se puede editar ni eliminar su perfil (nombre, edad, avatar). | Agregar un niño → desplegarlo en el Inicio: no hay opción de editar. | tutor-19-nino-desplegado | Agregar "Editar perfil" y "Eliminar perfil" (con confirmación) en el niño desplegado. |
| QA-08 | Tutor | Registro | Funcional | Media | Al tocar "Crear cuenta" con errores, la vista se queda junto al botón y el primer error (Nombre) queda fuera de pantalla. | Registro → bajar → "Crear cuenta" con los campos vacíos. | tutor-03-registro-campos-vacios, tutor-04-registro-errores-arriba | Llevar el scroll y el foco al primer campo con error. |
| QA-09 | Común | Inicio | Funcional | Media | "¿QUÉ ES GUIKIDD?" parece un enlace, pero al tocarlo no pasa nada. | Inicio → bajar → tocar "¿QUÉ ES GUIKIDD?". | comun-03-que-es-guikidd | Abrir una explicación breve, o darle estilo de título (sin color de enlace). |
| QA-10 | Niño | Misiones (sin misiones) | Incoherencia | Media | A un niño recién creado se le muestra "Ya no te quedan misiones por hacer hoy. ¡Bien hecho!" sin haber hecho nada, y sin una acción a seguir. | Tutor agrega un niño → Modo Niño → elegirlo. | nino-02-inicio-sin-misiones | Distinguir "todavía no tienes misiones" de "terminaste todo", y ofrecer "Proponer una misión". |
| QA-11 | Niño | En curso (sin misión) | Funcional | Media | Si no hay misión en curso, tocar la pestaña "En curso" devuelve a Misiones sin ningún mensaje: parece que la pestaña no funciona. | Niño sin misiones en curso → tocar "En curso". | nino-03-en-curso-vacio | Mostrar un estado vacío amable ("Elige una misión para empezar") con un botón a Misiones. |
| QA-12 | Niño | Premios (0 min) | Incoherencia | Media | Con 0 minutos: "Usar mi tiempo" se ve activo, aparece la etiqueta "Tiempo aprobado por Ana" sin nada aprobado y las apps se ven disponibles. Al tocar sí aparece un aviso amable. | Niño nuevo → Premios → "Usar mi tiempo". | nino-04-premios-sin-tiempo, nino-05-usar-tiempo-sin-minutos, nino-06-sin-tiempo-respuesta | Con 0 min, mostrar el botón en estado de "meta" ("Completa una misión para ganar tiempo") y ocultar la etiqueta de tiempo aprobado. |
| QA-13 | Niño | Mis logros | Incoherencia | Baja | El encabezado dice "1 día de racha" y la insignia "Racha de 7" marca "5 de 7". La insignia usa la mejor racha histórica, pero no lo dice. | Mateo → Perfil → Insignias (Mis logros). | nino-15-mis-logros | En la insignia, decir "Tu mejor racha: 5 días", o usar la racha actual. |
| QA-14 | Niño | ¿Quién eres hoy? | Visual | Baja | Antes de elegir un niño, detrás del selector ya se ve el aviso "Estás en el Modo Niño · ¡Hola, Sofía!". | Inicio → ¡Soy Niño! → Entrar. | nino-01-quien-eres-hoy | Mostrar el saludo solo después de elegir el perfil. |
| QA-15 | Niño | Misiones (encabezado) | Incoherencia | Baja | "75 min ganados" se confunde con el "banco" de minutos disponibles: no queda claro si son minutos totales o disponibles. | Mateo después de abrir un premio. | nino-08-inicio-mateo, nino-10-premio-abierto | Usar un solo término ("75 min para usar") en todas las pantallas. |
| QA-16 | Niño | Premio por abrir | Visual | Baja | Gran espacio vacío bajo el contenido; la pantalla se siente incompleta. | Tutor aprueba → Mateo → "¡Tienes un premio!". | nino-09-premio-por-abrir | Centrar el contenido verticalmente o agregar una ilustración. |
| QA-17 | Tutor | Detalle de misión | Incoherencia | Baja | Tras usar "Le falta", el detalle sigue ofreciendo "Le falta" para la misma misión ya devuelta. | Validar → Ver detalle → "Le falta" → volver al detalle. | tutor-28-le-falta, tutor-29-mision-devuelta | Ocultar o desactivar "Le falta" cuando la misión ya está en curso de nuevo. |
| QA-18 | Tutor | Biblioteca | Visual | Baja | El círculo elevado de la barra de pestañas tapa el texto de la tarjeta de abajo. | Pestaña Biblioteca → mirar la parte baja de la pantalla. | tutor-31-biblioteca | Aumentar el margen inferior del contenido en lo que sobresale el círculo. |
| QA-19 | Tutor | Inicio tutor | Visual | Baja | En "Tiempo libre disponible (familia)", "(familia)" queda en una línea suelta bajo los íconos. | Inicio tutor → Resumen de hoy. | tutor-10-inicio-tutor | Poner "(familia)" junto al título o quitarlo. |
| QA-20 | Tutor | Inicio tutor | Incoherencia | Baja | Un niño sin misiones muestra "✓ Todo al día" y a la vez "no tiene misiones asignadas". | Eliminar todas las misiones de un niño. | tutor-24-mision-eliminada | Mostrar "Sin misiones" en lugar de "Todo al día". |
| QA-21 | Tutor | Tarjeta de misión (editar) | Visual | Baja | Con la edición abierta, "Cerrar edición" empuja "Eliminar" contra el borde derecho. | Validar → "Editar" en una tarjeta. | tutor-20-editar-mision | Pasar las acciones a dos líneas o dejar "Eliminar" dentro del formulario. |
| QA-22 | Tutor | Nueva misión | Incoherencia | Baja | Al abrir el formulario ya dice "4 de 5 listo" sin que el tutor haya hecho nada, y sugiere ideas para el último niño usado aunque se acabe de crear otro. | Inicio tutor → "Nueva misión". | tutor-15-nueva-mision | Contar solo los campos que llenó el tutor y preseleccionar el niño desde el que se abrió. |
| QA-23 | Tutor | PIN | Visual | Baja | Al equivocarse de PIN desaparece la pista "el PIN es 1234", justo cuando más se necesita. | Escribir un PIN incorrecto. | tutor-09-pin-incorrecto | Mantener la pista visible junto al mensaje de error. |
| QA-24 | Tutor | Registro | Funcional | Baja | Al salir del registro sin terminarlo, iOS ofrece "¿Guardar contraseña?" para una cuenta que no existe. | Escribir una contraseña → volver sin crear la cuenta. | tutor-08-pin | Marcar el campo con `textContentType="newPassword"` y no enviar el formulario al salir, o quitar el campo (ver QA-03). |
| QA-25 | Tutor | Registro | Visual | Baja | El borde del campo activo es lila (color del niño) en una pantalla del tutor, que usa verde. | Registro → tocar un campo. | tutor-05-registro-teclado | Usar el color de foco del tutor. |
| QA-26 | Común | Inicio | Incoherencia | Baja | "45m libre" usa "m", y el resto de la app usa "min". | Mirar las tarjetas de los niños en el Inicio. | comun-01-inicio | Unificar en "45 min libres". |
| QA-27 | Común | Inicio | Incoherencia | Baja | El título dice "Iniciar sesión", pero no hay inicio de sesión: es un selector de perfil. | Abrir la app. | comun-01-inicio | Cambiarlo, por ejemplo, a "¿Quién usa Guikidd hoy?". |
| QA-28 | Niño | Fondo geométrico (varias pantallas) | Visual | Baja | Algunas formas del fondo caen sobre títulos y textos ("Mis logros", "¿Se la mandamos a Ana?", "Le mandamos…"). El texto se lee (contraste ≥ 4.5:1), pero se ve desordenado. | Entrar varias veces a Mis logros o a Proponer misión: el reparto cambia cada vez. | nino-15-mis-logros, nino-18-proponer-paso3, nino-19-propuesta-enviada | Dejar sin formas la franja de títulos, o reducir las formas en la zona superior. |
| QA-29 | Tutor | Inicio tutor | Visual | Baja | El aviso "Estás en el Modo Tutor" tapa el saludo del encabezado durante unos segundos al entrar. | Ingresar el PIN. | tutor-32-inicio-tras-envio | Mostrarlo bajo el encabezado o acortar su duración. |
| QA-30 | Niño | En curso (Pro Max) | Visual | Baja | El título "Jugar afuera en la plaza 30 min" deja la palabra "min" sola en la segunda línea. | iPhone 17 Pro Max → Sofía → En curso. | promax-03-en-curso | Usar un espacio no separable entre el número y "min" ("30 min"). |
| QA-31 | Niño | En curso | Incoherencia | Baja | "Marcar como listo" está activo aunque falten pasos. Puede ser intencional, pero contradice "La meta" del mapa. | Abrir una misión con pasos pendientes → bajar hasta la meta. | nino-12-en-curso-meta | Si es intencional, mostrar "Te faltan N pasos, ¿la envías igual?". Si no, activarlo al completar los pasos. |
| QA-32 | Común | Dependencias | Carga | Baja | Metro avisa: "An update for expo is available: 58.0.21 → ~58.0.23" y "8 other packages may need updating". | Ver la terminal de `npx expo start`. | — | Ejecutar `npx expo install --check` antes del build de testeo. |

---

## 3. Lo que se verificó y funciona bien

- **Registro:** los mensajes de validación son claros, con ícono y texto, y no usan rojo punitivo.
- **PIN incorrecto:** avisa cuántos intentos quedan.
- **Misiones del tutor:**
  - agregar un niño;
  - crear, editar y eliminar una misión (con confirmación);
  - aprobar con el aviso "Deshacer";
  - "Le falta", que devuelve la misión al niño.
- **Flujo cruzado tutor → niño:** al aprobar, Mateo pasa de 320 a 400 XP y de 45 a 75 min, y ve "¡Tienes un premio!" con una celebración corta.
- **Flujo cruzado niño → tutor:** la misión enviada ("Leer 20 minutos · Mateo · Hace 1 min") aparece en Validar con el número en la pestaña. La propuesta "Cuento dibujado" aparece en el Inicio del tutor con "Otro día / Ajustar / Aceptar".
- **Proponer misión:** 3 pasos claros, con botón de escuchar y confirmación positiva.
- **Mapa de pasos y tablero:**
  - el avance se pinta en verde;
  - aparece el porcentaje por paso;
  - la ficha (avatar) avanza.
- **iPhone 17 Pro Max:** las pantallas se adaptan bien (Inicio, Misiones, En curso) y no hay cortes ni superposiciones nuevas, salvo QA-30.
- **Logs:** Metro no mostró errores, advertencias ni pantallas rojas durante toda la sesión. La primera carga del bundle en desarrollo tarda unos 9 s. Es normal en Expo Go y no aplica a la app final.

## 4. Flujos que no se pudieron probar y por qué

| Flujo | Motivo |
|---|---|
| Login con contraseña incorrecta | La app no tiene login con contraseña: solo un PIN. Se probó el PIN incorrecto en su lugar. |
| Cerrar sesión y ajustes del tutor | No existen en la app (ver QA-02). |
| Configuración general de tiempo y premios | No existe. Solo se definen minutos y XP por misión al crearla o editarla. |
| Terminar el registro de una cuenta nueva | Crear la cuenta reemplaza los datos de la familia de ejemplo y habría cortado el resto de la prueba. Se probaron las validaciones, pero no el envío final. |
| Teclado en pantalla | El simulador usa el teclado físico del Mac, así que el teclado de iOS no aparece. Se revisaron los campos con foco, pero no si el teclado tapa los botones. Hay que repetirlo en un iPhone real. |
| Estado "se acabó el tiempo" mientras se usa | La app no tiene temporizador real de uso de apps. Solo se probó el estado con 0 minutos. |
| Si el aviso de envío desaparece cuando no queda otra misión activa (parte de QA-01) | Habría requerido modificar los datos para dejar una sola misión en curso. Queda como sospecha a confirmar. |
| VoiceOver, Android y modo oscuro | Fuera del alcance de esta sesión, que se hizo solo con simuladores iOS. Se recomienda una pasada aparte con VoiceOver en un iPhone real. |
| Emojis | El simulador los muestra como "?" en un recuadro. Es un problema del simulador, no de la app, y no se reporta como hallazgo. |
| Botón azul con engranaje | Es el menú de desarrollo de Expo Go y no aparece en la app final. Los textos que tapa ("Cambiar", "La estás haciendo") no se reportan. |

---

## 5. Estado de las correcciones (actualizado el 10 de noviembre de 2026)

Todos los hallazgos se corrigieron después del reporte. Cada grupo quedó en su propio commit y se probó en el simulador (iPhone 17 y, cuando hizo falta otra familia de prueba, iPhone 17 Pro Max).

| Hallazgos | Commit | Cambio |
|---|---|---|
| QA-01 | `c3dfb56` | La pestaña En curso fija la misión enviada: el aviso y "deshacer" usan la misión correcta. |
| QA-02 | `90e73b3` | Pantalla de Ajustes del tutor: nombre, cambiar PIN, premio por defecto, restablecer y salir. |
| QA-03, QA-04 | `c04e6cb` | Correo y contraseña del registro sirven para recuperar el PIN en el teléfono (sin reinstalar). |
| QA-05, QA-06 | `b640ad2` | Filtro por niño deslizable; cifras del Inicio del tutor coherentes. |
| QA-07, QA-08 | `a5710e3` | Editar y eliminar el perfil de un niño; el registro lleva al primer error. |
| QA-09, QA-10 | `b60826d` | "¿Qué es Guikidd?" explica la app; el niño sin misiones puede proponer una. |
| QA-11, QA-12 | `90ee303` | En curso vacío con explicación; Premios con 0 minutos muestra la meta. |
| QA-13, 15, 17, 19–23, 26, 27, 30 | `1bc8466` | Textos y etiquetas más claros; ajustes del tutor (detalle, tarjeta, nueva misión, PIN). |
| QA-14, 16, 18, 24, 25, 28, 29, 31, 32 | `3805179` | Visuales, confirmación al enviar con pasos pendientes y dependencias al día. |

**Sin verificar en pantalla** (la lógica está, pero los datos de prueba no permitían verlo sin alterarlos):
- QA-07: aviso "es el único perfil" al intentar eliminar al único hijo.
- QA-10: mensaje "¡Terminaste tus misiones de hoy!".
- QA-12: "Te faltan N min" en la ventana de apps (todos los niños de prueba tienen 30 min o más).
- QA-24: que iOS ya no ofrezca guardar la contraseña al salir del registro sin terminar.
