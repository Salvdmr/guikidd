import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Categoria } from '@/lib/datos';
import type { Actividad } from '@/lib/actividades';

/**
 * Enlace con la web de Guikidd (banco de actividades). El contrato completo está en docs/enlace-web.md.
 *
 * Ida: la app abre  {URL_WEB_GUIKIDD}/actividades.html?desde=app&edad=9&gustos=Deportes,Ciencia&volver=<url>
 * Vuelta: al elegir "Usar en Guikidd", la web abre  <volver>?titulo=...&descripcion=...&pasos=a|b|c...
 * y la app carga esa actividad en "Nueva misión".
 */

/** Dirección de la web de Guikidd (sitio estático en Vercel, sin "/" al final). */
export const URL_WEB_GUIKIDD = 'https://guikidd-web.vercel.app';
/** Página del banco de actividades. Lleva ".html": la dirección sin extensión da 404. */
const PAGINA_ACTIVIDADES = 'actividades.html';

export const webDisponible = () => URL_WEB_GUIKIDD.length > 0;

/** true mientras el Safari integrado con la web está abierto (para cerrarlo al volver). */
let navegadorAbierto = false;

/** Abre el banco de actividades de la web dentro de la app (Safari integrado). */
export async function abrirBancoWeb(nino?: { edad: number; gustos?: string[] }) {
  if (!webDisponible()) return false;
  const volver = Linking.createURL('/nueva-mision');
  const params = new URLSearchParams({ desde: 'app', volver });
  if (nino) params.set('edad', String(nino.edad));
  if (nino?.gustos?.length) params.set('gustos', nino.gustos.join(','));
  navegadorAbierto = true;
  try {
    await WebBrowser.openBrowserAsync(`${URL_WEB_GUIKIDD}/${PAGINA_ACTIVIDADES}?${params.toString()}`);
  } finally {
    // La promesa termina cuando el tutor cierra el navegador (o lo cerramos al volver).
    navegadorAbierto = false;
  }
  return true;
}

/** Cierra el Safari integrado al volver con una actividad (no hace nada si no estaba abierto). */
export function cerrarBancoWeb() {
  if (!navegadorAbierto) return;
  // dismissBrowser devuelve una promesa que falla si ya estaba cerrado: se ignora ese caso.
  Promise.resolve()
    .then(() => WebBrowser.dismissBrowser())
    .catch(() => {});
}

const CATEGORIAS: Categoria[] = ['Cognitiva', 'Física', 'Hogar', 'Creativa', 'Social'];
const numero = (texto: string | undefined, porDefecto: number, min: number, max: number) => {
  const n = Number(texto);
  return Number.isFinite(n) && n > 0 ? Math.max(min, Math.min(max, Math.round(n / 5) * 5)) : porDefecto;
};
const limpio = (texto: string | undefined, largo: number) => (texto ?? '').replace(/\s+/g, ' ').trim().slice(0, largo);

/**
 * Convierte los parámetros que manda la web en una actividad. Devuelve null si no traen un título.
 * Todo se valida y se acota: la web es externa y la app no confía ciegamente en lo que llega.
 */
export function actividadDesdeWeb(p: Record<string, string | string[] | undefined>): Actividad | null {
  const leer = (k: string) => (Array.isArray(p[k]) ? p[k][0] : p[k]);
  const titulo = limpio(leer('titulo'), 40);
  if (titulo.length < 3) return null;
  const categoria = CATEGORIAS.find((c) => c === leer('categoria')) ?? 'Cognitiva';
  const pasos = (leer('pasos') ?? '')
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
    duracion: numero(leer('duracion'), 20, 5, 90),
    minutos: numero(leer('minutos'), 20, 5, 90),
    pasos,
    edades: [6, 12],
    gustos: [],
  };
}
