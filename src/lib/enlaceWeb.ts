import { Categoria, Nino } from '@/lib/datos';
import type { Actividad } from '@/lib/actividades';

/**
 * Enlace con la web de Guikidd (banco de actividades). Detalle en docs/enlace-web.md.
 *
 * La app abre la web DENTRO de la app (WebView, pantalla /web-actividades) y escucha su botón
 * "Añadir a la app": la web guarda la actividad en su localStorage y avisa con el evento
 * "guikidd:cambio"; el script que inyectamos lee esa actividad (Guikidd.misiones()) y se la
 * manda a la app con postMessage. Así no hace falta ningún cambio en la web.
 *
 * También se acepta el enlace directo /nueva-mision?titulo=...&pasos=a|b (actividadDesdeWeb).
 */

/** Dirección de la web de Guikidd (sitio estático en Vercel, sin "/" al final). */
export const URL_WEB_GUIKIDD = 'https://guikidd-web.vercel.app';
/** Página del banco de actividades. Lleva ".html": la dirección sin extensión da 404. */
const PAGINA_ACTIVIDADES = 'actividades.html';

export const webDisponible = () => URL_WEB_GUIKIDD.length > 0;

/** Dirección del banco con la edad y los gustos del niño (la web puede usarlos para filtrar). */
export function urlBancoWeb(nino?: Pick<Nino, 'edad' | 'gustos'>) {
  const params = new URLSearchParams({ desde: 'app' });
  if (nino) params.set('edad', String(nino.edad));
  if (nino?.gustos?.length) params.set('gustos', nino.gustos.join(','));
  return `${URL_WEB_GUIKIDD}/${PAGINA_ACTIVIDADES}?${params.toString()}`;
}

/** Solo se navega dentro de la web de Guikidd; cualquier otro enlace se abre fuera de la app. */
export const esDeLaWeb = (url: string) => url === 'about:blank' || url.startsWith(`${URL_WEB_GUIKIDD}/`);

/**
 * Script que corre ANTES de cargar la web: si la web no tiene perfil familiar, le pasa el de la app
 * (nombre del tutor y de los hijos) para que no pida "Crea tu perfil familiar". Queda solo en el teléfono.
 */
export function scriptPerfil(tutor: string, ninos: Pick<Nino, 'nombre' | 'edad'>[]) {
  const perfil = {
    tutor,
    hijos: ninos
      .filter((n) => n.edad >= 6 && n.edad <= 12)
      .slice(0, 5)
      .map((n) => ({ nombre: n.nombre, edad: n.edad })),
    actualizado: new Date().toISOString(),
  };
  // Doble JSON.stringify: el perfil entra como texto literal seguro dentro del script.
  return `(function () {
  try {
    if (!localStorage.getItem('guikidd-perfil')) localStorage.setItem('guikidd-perfil', ${JSON.stringify(JSON.stringify(perfil))});
  } catch (e) {}
})();
true;`;
}

/**
 * Script que corre DESPUÉS de cargar cada página: manda a la app las actividades añadidas
 * con "Añadir a la app" (todas al cargar, y cada nueva en cuanto se toca el botón).
 */
export const SCRIPT_ESCUCHAR = `(function () {
  if (window.__guikiddApp) return;
  window.__guikiddApp = true;
  function datos(r) {
    var a = r.item;
    return {
      id: a.id, titulo: a.titulo, descripcion: a.descripcion, enfoque: a.enfoque,
      duracion: a.duracion, edad: a.edad,
      pasos: (a.pasos || []).map(function (p) { return p && p.titulo; })
    };
  }
  function enviar(nueva) {
    if (!window.Guikidd || !window.Guikidd.misiones || !window.ReactNativeWebView) return;
    window.ReactNativeWebView.postMessage(JSON.stringify({
      tipo: 'misiones', nueva: nueva || null, actividades: window.Guikidd.misiones().map(datos)
    }));
  }
  document.addEventListener('guikidd:cambio', function (e) {
    var d = e.detail || {};
    if (d.coleccion === 'misiones' && d.activo) enviar(d.id);
  });
  enviar(null);
})();
true;`;

const CATEGORIAS: Categoria[] = ['Cognitiva', 'Física', 'Hogar', 'Creativa', 'Social'];
/** "Enfoque" de la web → tipo de misión de la app. */
export const CATEGORIA_ENFOQUE: Record<string, Categoria> = {
  movimiento: 'Física',
  creatividad: 'Creativa',
  emociones: 'Social',
  naturaleza: 'Cognitiva',
  lenguaje: 'Cognitiva',
};
export const ICONO_ENFOQUE: Record<string, string> = {
  movimiento: '🏃',
  creatividad: '🎨',
  emociones: '💛',
  naturaleza: '🌿',
  lenguaje: '📚',
};

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const limpio = (v: unknown, largo: number) => texto(v).replace(/\s+/g, ' ').trim().slice(0, largo);
const minutos = (v: unknown, porDefecto: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.max(5, Math.min(90, Math.round(n / 5) * 5)) : porDefecto;
};
/** Primera oración, corta como en las misiones de la app; si no cabe, se corta en una palabra entera con "…". */
function primeraOracion(v: unknown) {
  const oracion = limpio(texto(v).split('. ')[0].replace(/\.$/, ''), 400);
  if (oracion.length <= 60) return oracion;
  return `${oracion.slice(0, 59).replace(/\s+\S*$/, '')}…`;
}

/**
 * Convierte una actividad que mandó la web (postMessage) en una actividad de la app.
 * La web es externa: se valida y se acota todo, y si falta el título o el id se descarta.
 */
export function actividadDesdeDatosWeb(datos: unknown): Actividad | null {
  if (!datos || typeof datos !== 'object') return null;
  const d = datos as Record<string, unknown>;
  const titulo = limpio(d.titulo, 40);
  const id = limpio(d.id, 60);
  if (titulo.length < 3 || !id) return null;
  const enfoque = texto(d.enfoque);
  const duracion = minutos(d.duracion, 20);
  const edad = Array.isArray(d.edad) ? d.edad.map(Number) : [];
  return {
    id: `web-${id}`,
    titulo,
    descripcion: primeraOracion(d.descripcion),
    categoria: CATEGORIA_ENFOQUE[enfoque] ?? 'Cognitiva',
    icono: ICONO_ENFOQUE[enfoque] ?? '⭐',
    duracion,
    minutos: duracion,
    pasos: (Array.isArray(d.pasos) ? d.pasos : [])
      .map((p) => limpio(p, 60))
      .filter(Boolean)
      .slice(0, 6),
    edades: edad.length === 2 && edad.every(Number.isFinite) ? [edad[0], edad[1]] : [6, 12],
    gustos: [],
  };
}

/**
 * Convierte los parámetros del enlace directo (/nueva-mision?titulo=...&pasos=a|b) en una actividad.
 * Se mantiene por si la web prefiere volver por enlace en vez del botón "Añadir a la app".
 */
export function actividadDesdeWeb(p: Record<string, string | string[] | undefined>): Actividad | null {
  const leer = (k: string) => (Array.isArray(p[k]) ? p[k][0] : p[k]);
  const titulo = limpio(leer('titulo'), 40);
  if (titulo.length < 3) return null;
  const categoria = CATEGORIAS.find((c) => c === leer('categoria')) ?? 'Cognitiva';
  const pasos = texto(leer('pasos'))
    .split('|')
    .map((t) => limpio(t, 60))
    .filter(Boolean)
    .slice(0, 6);
  return {
    id: `web-${titulo}`,
    titulo,
    descripcion: limpio(leer('descripcion'), 60),
    categoria,
    icono: limpio(leer('icono'), 4) || '⭐',
    duracion: minutos(leer('duracion'), 20),
    minutos: minutos(leer('minutos'), 20),
    pasos,
    edades: [6, 12],
    gustos: [],
  };
}

/**
 * Última actividad añadida desde la web en esta visita: "Nueva misión" la carga sola al volver.
 * (Variable de módulo, igual que antes con la plantilla: no viaja por la ruta.)
 */
let pendiente: Actividad | null = null;
export const dejarPendiente = (a: Actividad) => {
  pendiente = a;
};
export function tomarPendiente(): Actividad | null {
  const a = pendiente;
  pendiente = null;
  return a;
}
