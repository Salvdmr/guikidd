import { Categoria } from '@/lib/datos';
import { CATEGORIA_ENFOQUE, ICONO_ENFOQUE } from '@/lib/enlaceWeb';

/**
 * Códigos de recompensa de la web de Guikidd.
 *
 * Cuando la familia termina una actividad en la web, la web entrega un código como
 * "GK-FRAS-K7MP5". El tutor lo canjea en la app y el niño recibe la XP.
 * Se valida aquí mismo, sin internet, con las mismas reglas de la web (app.js):
 *
 *   GK-AAAA-BBBBC
 *   AAAA: 4 letras del id de la actividad (sin «act-», sin O ni I, se rellena con X)
 *   BBBB: 4 caracteres al azar del ALFABETO
 *   C:    dígito de control
 *
 * El alfabeto no tiene caracteres que se confunden: ni 0/O ni 1/I.
 * Si la web cambia estas reglas, hay que cambiarlas aquí también (ver docs/enlace-web.md).
 */

export const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DIGITOS_CONTROL = '23456789';
const XP_POR_DEFECTO = 50;

/** Suma ponderada de los 8 caracteres; el resto de dividir por 8 elige el dígito (2 a 9). */
function digitoControl(ocho: string) {
  let suma = 0;
  for (let i = 0; i < ocho.length; i++) suma += ALFABETO.indexOf(ocho[i]) * (i + 1);
  return DIGITOS_CONTROL[suma % DIGITOS_CONTROL.length];
}

/** Actividades de la web (datos.js): las 4 letras del código dicen de cuál es. */
export type ActividadCodigo = {
  letras: string;
  id: string;
  titulo: string;
  xp: number;
  duracion: number;
  categoria: Categoria;
  icono: string;
  pasos: string[];
  /** Edad mínima y máxima que indica la web. */
  edades: [number, number];
  /** Resumen corto, en palabras simples. */
  descripcion: string;
};

const act = (letras: string, id: string, titulo: string, xp: number, enfoque: string, duracion: number, pasos: string[], edades: [number, number], descripcion: string): ActividadCodigo => ({
  letras,
  id,
  titulo,
  xp,
  duracion,
  categoria: CATEGORIA_ENFOQUE[enfoque] ?? 'Cognitiva',
  icono: ICONO_ENFOQUE[enfoque] ?? '⭐',
  pasos,
  edades,
  descripcion,
});

export const ACTIVIDADES_CODIGO: ActividadCodigo[] = [
  act('TESR', 'act-tesoro', 'Búsqueda del tesoro en casa', 60, 'creatividad', 30, ['Preparar el terreno', 'Entregar el mapa', 'La búsqueda', 'Clasificación'], [7, 10], 'Un mapa de pistas para buscar juntos'),
  act('CRCU', 'act-circuito', 'Circuito de obstáculos sensorial', 50, 'movimiento', 25, ['Despejar el espacio', 'Armar estaciones', 'Recorrerlo con calma', 'Inventar variaciones'], [6, 9], 'Muévete y descarga energía en casa'),
  act('FRAS', 'act-frasco', 'Frasco de la calma y las emociones', 50, 'emociones', 20, ['Llenar el frasco', 'Agregar la escarcha', 'Agitar y observar', 'Ponerle nombre'], [6, 12], 'Agua y escarcha para observar en calma'),
  act('SMBR', 'act-sombras', 'Teatro de sombras chinescas', 70, 'lenguaje', 40, ['Diseñar personajes', 'Montar el escenario', 'Inventar la historia', 'Presentar la función'], [7, 12], 'Personajes de cartulina y una linterna'),
  act('JARD', 'act-jardineria', 'Jardinería consciente en maceteros', 70, 'naturaleza', 45, ['Preparar el macetero', 'Sembrar', 'Regar con atención', 'Crear un diario'], [8, 12], 'Sembrar y cuidar una planta'),
  act('CUEN', 'act-cuentacuentos', 'Cuentacuentos con tarjetas', 50, 'lenguaje', 35, ['Preparar las tarjetas', 'Sacar el inicio', 'Contar por turnos', 'Cerrar la historia'], [6, 11], 'Armar historias por turnos con tarjetas'),
  act('CAMN', 'act-caminata', 'Caminata sensorial 5-4-3-2-1', 40, 'emociones', 15, ['Cinco cosas que ves', 'Cuatro cosas que tocas', 'Tres cosas que escuchas', 'Dos olores y un sabor'], [7, 11], 'Atención plena al aire libre'),
  act('HSTR', 'act-historias', 'Historias cooperativas con cartas', 50, 'lenguaje', 30, ['Elegir un personaje', 'Plantear un problema', 'Resolver en equipo', 'Conversar el final'], [6, 12], 'Historias improvisadas en familia'),
  act('PLAS', 'act-plasticina', 'Taller de plasticina emocional', 70, 'emociones', 40, ['Calentar las manos', 'Modelar una emoción', 'Presentar la figura', 'Transformarla'], [8, 12], 'Modelar cómo se sienten y conversar'),
  act('CARR', 'act-carrera', 'Carrera de obstáculos en el patio', 70, 'movimiento', 45, ['Diseñar el recorrido', 'Armarlo en el patio', 'Correr por turnos', 'Celebrar los logros'], [7, 12], 'Desafíos simples para moverse por turnos'),
  act('RGAM', 'act-origami', 'Caja de respiración con origami', 70, 'emociones', 45, ['Respirar antes de empezar', 'Plegar la caja', 'Decorarla', 'Llenarla de ideas'], [7, 12], 'Plegar papel con calma'),
];

/** Los 9 caracteres que el tutor escribe después de "GK-" (sin guiones). */
export const LARGO_CODIGO = 9;

/**
 * Limpia lo que escribe el tutor: mayúsculas, quita "GK", guiones y espacios, y descarta
 * lo que no está en el alfabeto (0, O, 1, I y signos). Devuelve hasta 9 caracteres.
 */
export function limpiarCodigo(texto: string) {
  let t = texto.toUpperCase().replace(/[\s-]/g, '');
  if (t.startsWith('GK')) t = t.slice(2);
  return [...t].filter((c) => ALFABETO.includes(c)).join('').slice(0, LARGO_CODIGO);
}

/** "FRASK7MP5" → "FRAS-K7MP5" (para mostrar mientras escribe). */
export function formatearCodigo(limpio: string) {
  return limpio.length > 4 ? `${limpio.slice(0, 4)}-${limpio.slice(4)}` : limpio;
}

export type ResultadoCodigo =
  | { estado: 'incompleto' }
  | { estado: 'invalido' }
  | { estado: 'valido'; codigo: string; actividad: ActividadCodigo };

/** Revisa el código completo: dígito de control y actividad conocida. */
export function revisarCodigo(limpio: string): ResultadoCodigo {
  if (limpio.length < LARGO_CODIGO) return { estado: 'incompleto' };
  const letras = limpio.slice(0, 4);
  const azar = limpio.slice(4, 8);
  const control = limpio[8];
  if (!/^[2-9]$/.test(control) || digitoControl(letras + azar) !== control) return { estado: 'invalido' };
  const actividad = ACTIVIDADES_CODIGO.find((a) => a.letras === letras);
  // Una actividad nueva de la web que la app aún no conoce: se acepta con la XP por defecto.
  const conocida: ActividadCodigo = actividad ?? {
    letras,
    id: `act-${letras.toLowerCase()}`,
    titulo: 'Actividad de la web',
    xp: XP_POR_DEFECTO,
    duracion: 20,
    categoria: 'Cognitiva',
    icono: '⭐',
    pasos: [],
    edades: [6, 12],
    descripcion: '',
  };
  return { estado: 'valido', codigo: `GK-${letras}-${azar}${control}`, actividad: conocida };
}
