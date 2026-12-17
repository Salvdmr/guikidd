import { createContext, ReactNode, useContext, useEffect, useMemo, useReducer } from 'react';
import { AppState } from 'react-native';
import { AppOcio, Categoria, Evento, Evidencia, FotoNino, Frecuencia, MensajeAyuda, PropuestaMision, historialDeEjemplo, Mision, misionesDeEjemplo, Nino, NINOS, TipoEvento } from '@/lib/datos';
import { guardar, leerGuardado } from '@/lib/almacen';
import { limpiarEvidencias } from '@/lib/evidencia';
import { cargarVoces, elegirVoz } from '@/lib/audioguia';
import { diasDeFrecuencia, esDeHoy, renovarMisiones } from '@/lib/recurrencia';
import { claveDia } from '@/lib/tiempo';
import { pausar, restanteMs, seguir, sumar, TiempoLibre } from '@/lib/tiempoLibre';
import { ACTIVIDADES } from '@/lib/actividades';
import type { Actividad } from '@/lib/actividades';
import type { ActividadCodigo } from '@/lib/codigoWeb';

/**
 * Estado compartido de la familia: niños, misiones y quién está usando el modo niño.
 * Las dos caras de la app (niño y tutor) leen y cambian este mismo estado,
 * así lo que envía el niño aparece al tutor y lo que aprueba el tutor llega al niño.
 * Se guarda en el teléfono después de cada cambio y se recupera al abrir la app (ver almacen.ts).
 * Fase 3: este estado se sincronizará con Supabase.
 */

export type Tutor = {
  nombre: string;
  foto?: FotoNino;
  /** Minutos de premio con que parte una misión nueva en blanco (Ajustes). Si falta, 20. */
  premioPorDefecto?: number;
  /** Sonidos de logro del modo niño ("ding" al completar un paso). Si falta, encendidos. */
  sonidos?: boolean;
  /** Voz de la audioguía que eligió en Ajustes (id del teléfono). Si falta, la más natural. */
  voz?: string;
};

/** Premio con que parte una misión nueva si el tutor no eligió otro en Ajustes. */
export const PREMIO_POR_DEFECTO = 20;

/** Datos nuevos de un hijo o hija (registro y "Agregar hijo"). */
export type NinoNuevo = { nombre: string; edad: number; avatar: string; gustos?: string[] };

type Estado = {
  tutor: Tutor;
  ninos: Record<string, Nino>;
  misiones: Mision[];
  /** Bitácora de lo que pasó (envíos, aprobaciones, canjes…): de aquí salen las estadísticas. */
  eventos: Evento[];
  ninoActivoId: string;
  /** Tiempo libre corriendo o en pausa, por niño (ver tiempoLibre.ts). */
  tiempos: Record<string, TiempoLibre>;
  /** Actividades añadidas desde la web con "Añadir a la app" (la más nueva primero). */
  actividadesWeb: Actividad[];
  /** Conversaciones de ayuda de las misiones ("Pedir ayuda a Ana"). */
  ayudas: MensajeAyuda[];
  /** Misiones que propusieron los niños. */
  propuestas: PropuestaMision[];
  /** Códigos de la web ya canjeados ("GK-FRAS-K7MP5"): cada uno sirve una sola vez. */
  codigosCanjeados: string[];
  /** true mientras se usan los datos de ejemplo del prototipo (no una familia creada en el registro). */
  esEjemplo: boolean;
};

/** Misión que el tutor está configurando antes de asignarla (pantalla Configurar). */
export type Borrador = {
  titulo: string;
  categoria: Categoria;
  icono: string;
  asignadaA: string;
  /** Minutos que dura la actividad real. */
  duracion: number;
  /** Minutos de pantalla que gana. */
  recompensa: number;
  xp: number;
  frecuencia: Frecuencia;
  dias: string[];
  /** Descripción corta ("Leer 20 minutos continuos"). Opcional: si falta, se arma con la categoría. */
  subtitulo?: string;
  /** Pasos a seguir que escribió el tutor. Opcional: si faltan, se usan tres pasos generales. */
  pasos?: string[];
  /** "Antes de empezar": lo que el niño necesita tener a mano. Opcional. */
  preparar?: string[];
};

type Accion =
  | { tipo: 'elegirNino'; ninoId: string }
  | { tipo: 'alternarPaso'; misionId: number; pasoId: string }
  /** Suma o resta uno en un paso con cantidad ("5 pistas"); al llegar al total, el paso queda hecho. */
  | { tipo: 'contarPaso'; misionId: number; pasoId: string; total: number; cambio: 1 | -1 }
  | { tipo: 'marcarPreparado'; misionId: number; indice: number }
  | { tipo: 'empezarMision'; misionId: number }
  | { tipo: 'enviarMision'; misionId: number; evidencia?: Evidencia }
  | { tipo: 'deshacerEnvio'; misionId: number }
  | { tipo: 'aprobarMision'; misionId: number }
  | { tipo: 'deshacerAprobacion'; misionId: number }
  | { tipo: 'reprogramarMision'; misionId: number }
  /** "Le falta": vuelve al niño con solo estos pasos marcados como hechos (sin perder nada). */
  | { tipo: 'pedirCompletar'; misionId: number; pasosHechos: string[] }
  /** El niño abrió su premio (la celebración ya se mostró). */
  | { tipo: 'verPremio'; misionId: number }
  | { tipo: 'cambiarGustos'; ninoId: string; gustos: string[] }
  | { tipo: 'cambiarAppsCandado'; ninoId: string; apps: AppOcio[] }
  | { tipo: 'cambiarImagenNino'; ninoId: string; avatar: string; foto?: FotoNino }
  | { tipo: 'cambiarFotoTutor'; foto?: FotoNino }
  | { tipo: 'cambiarNombreTutor'; nombre: string }
  | { tipo: 'cambiarPremioPorDefecto'; minutos: number }
  | { tipo: 'cambiarSonidos'; activos: boolean }
  | { tipo: 'cambiarVoz'; voz?: string }
  | { tipo: 'proponerMision'; ninoId: string; titulo: string; categoria: Categoria; icono: string; actividadId?: string }
  /** Aceptar con un toque: se crea la misión con valores simples (o los de la idea elegida). */
  | { tipo: 'aceptarPropuesta'; propuestaId: string }
  /** Aceptada desde "Nueva misión" o guardada para otro día: solo cambia su estado. */
  | { tipo: 'responderPropuesta'; propuestaId: string; estado: 'aceptada' | 'guardada' }
  | { tipo: 'verPropuestas'; ninoId: string }
  | { tipo: 'enviarAyuda'; misionId: number; de: 'nino' | 'tutor'; texto: string; paso?: string }
  /** Marca como leídos los mensajes de una misión que escribió el otro. */
  | { tipo: 'leerAyuda'; misionId: number; lector: 'nino' | 'tutor' }
  | { tipo: 'canjearMinutos'; ninoId: string; minutos: number; app: { nombre: string; icono: string } }
  /** id opcional: quien asigna lo elige para poder deshacerla después. */
  | { tipo: 'asignarMision'; borrador: Borrador; id?: number }
  /** El tutor se arrepiente justo después de asignar: la misión se quita y su registro también. */
  | { tipo: 'deshacerAsignacion'; misionId: number; propuestaId?: string }
  | { tipo: 'restablecer' }
  | { tipo: 'crearFamilia'; tutorNombre: string; nino: NinoNuevo }
  | { tipo: 'agregarNino'; nino: NinoNuevo }
  | { tipo: 'editarNino'; ninoId: string; datos: NinoNuevo }
  | { tipo: 'eliminarNino'; ninoId: string }
  | { tipo: 'renovarDia' }
  | { tipo: 'reprogramarPendiente'; misionId: number }
  | { tipo: 'conversarPendiente'; misionId: number }
  | { tipo: 'editarMision'; misionId: number; borrador: Borrador }
  | { tipo: 'eliminarMision'; misionId: number }
  | { tipo: 'pausarTiempo'; ninoId: string }
  | { tipo: 'seguirTiempo'; ninoId: string }
  | { tipo: 'marcarAvisoTiempo'; ninoId: string }
  /** devolver: "Terminé antes" guarda en el banco los minutos que no usó. */
  | { tipo: 'terminarTiempo'; ninoId: string; devolver: boolean }
  /** Lo que la web tiene añadido a la app (lista completa, ya validada). */
  | { tipo: 'recibirActividadesWeb'; actividades: Actividad[] }
  | { tipo: 'canjearCodigoWeb'; codigo: string; actividad: ActividadCodigo; ninoIds: string[] };

/** Datos de ejemplo del prototipo: con ellos parte la app si no hay nada guardado. */
function estadoDeEjemplo(): Estado {
  const ahora = new Date();
  const misiones = misionesDeEjemplo(ahora);
  // Las misiones de ejemplo que ya están enviadas también dejan su registro de hoy.
  const enviadasHoy = misiones.filter((m) => m.estado === 'enviada').map((m) => eventoDe('enviada', m, m.actualizadaEn));
  return {
    tutor: { nombre: 'Ana' },
    ninos: NINOS,
    misiones,
    eventos: [...historialDeEjemplo(ahora), ...enviadasHoy],
    ninoActivoId: 'mateo',
    tiempos: {},
    actividadesWeb: [],
    ayudas: [],
    propuestas: [],
    codigosCanjeados: [],
    esEjemplo: true,
  };
}

/** Registro de la bitácora para una acción sobre una misión. */
function eventoDe(tipo: TipoEvento, m: Mision, fecha = new Date().toISOString()): Evento {
  return {
    id: `${tipo}-${m.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    tipo,
    ninoId: m.ninoId,
    fecha,
    misionId: m.id,
    titulo: m.titulo,
    icono: m.icono,
    categoria: m.categoria,
    xp: m.xp,
    minutos: m.minutos,
    duracion: m.duracion,
  };
}

const ahoraIso = () => new Date().toISOString();

/** Crea el perfil de un niño o niña que recién parte: sin XP, sin minutos y sin racha. */
function crearNino(n: NinoNuevo): Nino {
  return {
    id: `n${Date.now()}${Math.floor(Math.random() * 1000)}`,
    nombre: n.nombre.trim(),
    edad: n.edad,
    avatar: n.avatar,
    xp: 0,
    minutos: 0,
    gustos: n.gustos ?? [],
  };
}

/** Revisa que lo leído del teléfono tenga la forma correcta antes de usarlo. */
function esEstadoValido(datos: unknown): datos is Estado {
  if (!datos || typeof datos !== 'object') return false;
  const d = datos as Partial<Estado>;
  return (
    !!d.tutor &&
    typeof d.tutor.nombre === 'string' &&
    typeof d.esEjemplo === 'boolean' &&
    !!d.ninos &&
    typeof d.ninos === 'object' &&
    Array.isArray(d.misiones) &&
    Array.isArray(d.eventos) &&
    typeof d.ninoActivoId === 'string' &&
    d.ninoActivoId in d.ninos
  );
}

/** Los niños de ejemplo guardados antes de existir las apps por ganar reciben las suyas. */
function conAppsDeEjemplo(ninos: Estado['ninos']): Estado['ninos'] {
  const salida = { ...ninos };
  for (const n of Object.values(ninos)) {
    if (!n.appsCandado && NINOS[n.id]?.appsCandado) salida[n.id] = { ...n, appsCandado: NINOS[n.id].appsCandado };
  }
  return salida;
}

/** Estado al abrir la app: lo guardado en el teléfono o, si no hay, los datos de ejemplo. */
function estadoInicial(): Estado {
  const estado = leerGuardado(esEstadoValido) ?? estadoDeEjemplo();
  // Al abrir, las misiones se ponen al día (renovar las diarias, marcar pendientes).
  // "tiempos" llegó después: lo guardado antes no lo trae y parte vacío.
  return { ...estado, tiempos: estado.tiempos ?? {}, actividadesWeb: estado.actividadesWeb ?? [], ayudas: estado.ayudas ?? [], propuestas: estado.propuestas ?? [], codigosCanjeados: estado.codigosCanjeados ?? [], misiones: renovarMisiones(estado.misiones, new Date()), ninos: conAppsDeEjemplo(estado.ninos) };
}

/** Tres pasos generales para una misión nueva: el tutor los puede cambiar en "Nueva misión". */
export function pasosSugeridos(titulo: string, duracion: number): string[] {
  const que = titulo.trim();
  return [
    que ? `Prepara lo que necesitas para "${que}"` : 'Prepara lo que necesitas',
    `Hazlo durante ${duracion} minutos`,
    PASO_AVISAR,
  ];
}

/** Último paso de toda misión: avisar al tutor. Los pasos nuevos se agregan antes de él. */
export const PASO_AVISAR = 'Avísale a tu tutor con un toque';

/** Datos de una misión que salen del formulario de Configurar (al asignar o al editar). */
function camposDeBorrador(b: Borrador) {
  const titulo = b.titulo.trim() || 'Nueva misión';
  return {
    titulo,
    subtitulo: b.subtitulo?.trim() || `${b.categoria} · ${b.duracion} min`,
    categoria: b.categoria,
    icono: b.icono,
    xp: b.xp,
    minutos: b.recompensa,
    duracion: b.duracion,
    ...(b.preparar ? { preparar: b.preparar.map((t) => t.trim()).filter(Boolean) } : {}),
    frecuencia: b.frecuencia,
    dias: diasDeFrecuencia(b.frecuencia, b.dias),
  };
}

/** Pasos nuevos a partir de los textos editados: un paso con el mismo texto conserva su "hecho". */
function pasosEditados(antes: Mision['pasos'], textos: string[]): Mision['pasos'] {
  const marca = Date.now();
  return textos
    .map((t) => t.trim())
    .filter(Boolean)
    .map((texto, i) => antes.find((p) => p.texto === texto) ?? { id: `s${marca}-${i}`, texto, hecho: false });
}

function cambiarMision(misiones: Mision[], id: number, cambio: (m: Mision) => Mision) {
  return misiones.map((m) => (m.id === id ? cambio(m) : m));
}

/** Resta minutos a los canjes más recientes del niño (al devolver tiempo que no usó). */
function descontarCanjes(eventos: Evento[], ninoId: string, minutos: number): Evento[] {
  let falta = minutos;
  const copia = [...eventos];
  for (let i = copia.length - 1; i >= 0 && falta > 0; i--) {
    const e = copia[i];
    if (e.tipo !== 'canje' || e.ninoId !== ninoId) continue;
    const resta = Math.min(falta, e.minutos);
    copia[i] = { ...e, minutos: e.minutos - resta };
    falta -= resta;
  }
  return copia;
}

function reducir(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case 'restablecer':
      // Vuelve a los datos de ejemplo (útil antes de una presentación). Lo guardado se reemplaza.
      return estadoDeEjemplo();

    case 'crearFamilia': {
      // El registro reemplaza los datos de ejemplo por la familia real: tutor y primer hijo, sin misiones.
      const nino = crearNino(accion.nino);
      return {
        tutor: { nombre: accion.tutorNombre.trim() },
        ninos: { [nino.id]: nino },
        misiones: [],
        eventos: [],
        ninoActivoId: nino.id,
        tiempos: {},
        actividadesWeb: [],
        ayudas: [],
        propuestas: [],
        codigosCanjeados: [],
        esEjemplo: false,
      };
    }

    case 'renovarDia': {
      const misiones = renovarMisiones(estado.misiones, new Date());
      return misiones === estado.misiones ? estado : { ...estado, misiones };
    }

    case 'reprogramarPendiente': {
      // Pendiente de ayer → empieza de nuevo hoy, con los pasos en cero. Sin castigo.
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      if (!mision) return estado;
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, mision.id, (m) => ({
          ...m,
          estado: 'disponible',
          pasos: m.pasos.map((p) => ({ ...p, hecho: false, contados: undefined })),
          preparados: undefined,
          dia: claveDia(new Date()),
          pendienteDesde: undefined,
          actualizadaEn: ahoraIso(),
        })),
        eventos: [...estado.eventos, eventoDe('reprogramada', mision)],
      };
    }

    case 'conversarPendiente':
      // Lo conversaron en familia: se quita la marca y la misión sigue tal como estaba.
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => ({ ...m, pendienteDesde: undefined })),
      };

    case 'editarMision': {
      const b = accion.borrador;
      if (!estado.ninos[b.asignadaA]) return estado;
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => {
          const cambiaDeNino = m.ninoId !== b.asignadaA;
          return {
            ...m,
            ...camposDeBorrador(b),
            // Si se editaron los pasos, los que siguen iguales conservan si ya estaban hechos.
            ...(b.pasos ? { pasos: pasosEditados(m.pasos, b.pasos) } : {}),
            ninoId: b.asignadaA,
            // Si pasa a otro niño, empieza de cero para él.
            ...(cambiaDeNino
              ? {
                  estado: 'disponible' as const,
                  // Sobre los pasos ya editados (si se editaron), todos sin hacer.
                  pasos: (b.pasos ? pasosEditados(m.pasos, b.pasos) : m.pasos).map((p) => ({ ...p, hecho: false, contados: undefined })),
                  preparados: undefined,
                  pendienteDesde: undefined,
                  evidencia: undefined,
                  leFalta: undefined,
                }
              : {}),
            actualizadaEn: ahoraIso(),
          };
        }),
      };
    }

    case 'eliminarMision':
      // Sale de las listas, pero su historial queda en la bitácora (racha, insignias y gráfico no bajan).
      return { ...estado, misiones: estado.misiones.filter((m) => m.id !== accion.misionId) };

    case 'agregarNino': {
      const nino = crearNino(accion.nino);
      return { ...estado, ninos: { ...estado.ninos, [nino.id]: nino } };
    }

    case 'editarNino': {
      // Cambia sus datos de perfil; su progreso (XP, minutos, foto) se mantiene.
      const nino = estado.ninos[accion.ninoId];
      if (!nino) return estado;
      const d = accion.datos;
      const editado = { ...nino, nombre: d.nombre.trim(), edad: d.edad, avatar: d.avatar, gustos: d.gustos ?? [] };
      return { ...estado, ninos: { ...estado.ninos, [nino.id]: editado } };
    }

    case 'eliminarNino': {
      // Borra el perfil y todo lo suyo en este teléfono. El último perfil no se puede borrar.
      const id = accion.ninoId;
      if (!estado.ninos[id] || Object.keys(estado.ninos).length <= 1) return estado;
      const { [id]: _borrado, ...ninos } = estado.ninos;
      const { [id]: _tiempo, ...tiempos } = estado.tiempos;
      return {
        ...estado,
        ninos,
        tiempos,
        misiones: estado.misiones.filter((m) => m.ninoId !== id),
        eventos: estado.eventos.filter((e) => e.ninoId !== id),
        ayudas: estado.ayudas.filter((a) => a.ninoId !== id),
        propuestas: estado.propuestas.filter((p) => p.ninoId !== id),
        ninoActivoId: estado.ninoActivoId === id ? Object.keys(ninos)[0] : estado.ninoActivoId,
      };
    }

    case 'elegirNino':
      return { ...estado, ninoActivoId: accion.ninoId };

    case 'alternarPaso':
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => {
          // Una misión enviada o aprobada ya no se puede modificar.
          if (m.estado === 'enviada' || m.estado === 'aprobada') return m;
          const pasos = m.pasos.map((p) => (p.id === accion.pasoId ? { ...p, hecho: !p.hecho, contados: p.hecho ? undefined : p.contados } : p));
          const algunoHecho = pasos.some((p) => p.hecho);
          return {
            ...m,
            pasos,
            estado: algunoHecho && m.estado === 'disponible' ? 'en_curso' : m.estado,
            actualizadaEn: ahoraIso(),
          };
        }),
      };

    case 'contarPaso':
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => {
          if (m.estado === 'enviada' || m.estado === 'aprobada') return m;
          const pasos = m.pasos.map((p) => {
            if (p.id !== accion.pasoId) return p;
            const llevaba = p.hecho ? accion.total : (p.contados ?? 0);
            const contados = Math.max(0, Math.min(accion.total, llevaba + accion.cambio));
            return { ...p, contados, hecho: contados >= accion.total };
          });
          return {
            ...m,
            pasos,
            estado: m.estado === 'disponible' ? 'en_curso' : m.estado,
            actualizadaEn: ahoraIso(),
          };
        }),
      };

    case 'marcarPreparado':
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => {
          if (m.estado === 'enviada' || m.estado === 'aprobada') return m;
          const listos = new Set(m.preparados ?? []);
          if (listos.has(accion.indice)) listos.delete(accion.indice);
          else listos.add(accion.indice);
          return { ...m, preparados: [...listos] };
        }),
      };

    case 'empezarMision':
      // El niño toca "¡Empezar misión!": pasa a "en curso" aunque todavía no marque ningún paso.
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) =>
          m.estado === 'disponible' ? { ...m, estado: 'en_curso', actualizadaEn: ahoraIso() } : m,
        ),
      };

    case 'enviarMision': {
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      if (!mision || mision.estado === 'enviada' || mision.estado === 'aprobada') return estado;
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => ({
          ...m,
          pasos: m.pasos.map((p) => ({ ...p, hecho: true })),
          estado: 'enviada',
          leFalta: undefined,
          evidencia: accion.evidencia,
          actualizadaEn: ahoraIso(),
        })),
        eventos: [...estado.eventos, eventoDe('enviada', mision)],
      };
    }

    case 'deshacerEnvio':
      // El niño se arrepiente antes de que el tutor la revise: vuelve a "en curso" sin perder nada.
      // Solo funciona mientras sigue enviada (si ya fue aprobada, no se puede deshacer).
      {
        const mision = estado.misiones.find((m) => m.id === accion.misionId);
        if (!mision || mision.estado !== 'enviada') return estado;
        // También se borra su registro de envío: deshacer es como si no se hubiera enviado.
        const ultimo = [...estado.eventos].reverse().find((e) => e.tipo === 'enviada' && e.misionId === mision.id);
        return {
          ...estado,
          misiones: cambiarMision(estado.misiones, accion.misionId, (m) => ({
            ...m,
            estado: 'en_curso',
            evidencia: undefined,
            actualizadaEn: ahoraIso(),
          })),
          eventos: ultimo ? estado.eventos.filter((e) => e.id !== ultimo.id) : estado.eventos,
        };
      }

    case 'aprobarMision': {
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      if (!mision || mision.estado === 'aprobada') return estado;
      const nino = estado.ninos[mision.ninoId];
      return {
        ...estado,
        ninos: {
          ...estado.ninos,
          [nino.id]: { ...nino, minutos: nino.minutos + mision.minutos, xp: nino.xp + mision.xp },
        },
        misiones: cambiarMision(estado.misiones, mision.id, (m) => ({
          ...m,
          estado: 'aprobada',
          leFalta: undefined,
          // Los minutos y la XP ya entran al banco; el niño los "abre" en su celebración.
          premioPorVer: true,
          actualizadaEn: ahoraIso(),
        })),
        eventos: [...estado.eventos, eventoDe('aprobada', mision)],
      };
    }

    case 'deshacerAprobacion': {
      // El tutor se arrepiente justo después de aprobar: vuelve a "enviada" y se quitan XP, minutos y el evento.
      // Solo mientras el niño no haya abierto su premio (si ya lo vio, no se le quita).
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      if (!mision || mision.estado !== 'aprobada' || mision.premioPorVer !== true) return estado;
      const nino = estado.ninos[mision.ninoId];
      const ultimo = estado.eventos.map((e) => e.tipo === 'aprobada' && e.misionId === mision.id).lastIndexOf(true);
      return {
        ...estado,
        ninos: {
          ...estado.ninos,
          [nino.id]: { ...nino, minutos: Math.max(0, nino.minutos - mision.minutos), xp: Math.max(0, nino.xp - mision.xp) },
        },
        // Vuelve a mostrar cuándo la envió el niño (no "recién"), según el historial.
        misiones: cambiarMision(estado.misiones, mision.id, (m) => ({
          ...m,
          estado: 'enviada',
          premioPorVer: undefined,
          actualizadaEn: [...estado.eventos].reverse().find((e) => e.tipo === 'enviada' && e.misionId === mision.id)?.fecha ?? ahoraIso(),
        })),
        eventos: ultimo < 0 ? estado.eventos : estado.eventos.filter((_, i) => i !== ultimo),
      };
    }

    case 'reprogramarMision': {
      // Pacto no punitivo: vuelve a estar disponible y no se pierde nada.
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      if (!mision) return estado;
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => ({
          ...m,
          estado: 'disponible',
          // Se hará en otro momento: los pasos parten sin marcar (igual que "Pendiente de ayer").
          pasos: m.pasos.map((p) => ({ ...p, hecho: false, contados: undefined })),
          preparados: undefined,
          leFalta: undefined,
          pendienteDesde: undefined,
          evidencia: undefined,
          actualizadaEn: ahoraIso(),
        })),
        eventos: [...estado.eventos, eventoDe('reprogramada', mision)],
      };
    }

    case 'cambiarAppsCandado': {
      const nino = estado.ninos[accion.ninoId];
      if (!nino) return estado;
      return { ...estado, ninos: { ...estado.ninos, [nino.id]: { ...nino, appsCandado: accion.apps } } };
    }

    case 'cambiarGustos': {
      const nino = estado.ninos[accion.ninoId];
      if (!nino) return estado;
      return { ...estado, ninos: { ...estado.ninos, [nino.id]: { ...nino, gustos: accion.gustos } } };
    }

    case 'cambiarImagenNino': {
      const nino = estado.ninos[accion.ninoId];
      if (!nino) return estado;
      return { ...estado, ninos: { ...estado.ninos, [nino.id]: { ...nino, avatar: accion.avatar, foto: accion.foto } } };
    }

    case 'cambiarNombreTutor': {
      const nombre = accion.nombre.trim();
      if (!nombre) return estado;
      return { ...estado, tutor: { ...estado.tutor, nombre } };
    }

    case 'cambiarPremioPorDefecto':
      return { ...estado, tutor: { ...estado.tutor, premioPorDefecto: accion.minutos } };

    case 'cambiarVoz':
      return { ...estado, tutor: { ...estado.tutor, voz: accion.voz } };

    case 'cambiarSonidos':
      return { ...estado, tutor: { ...estado.tutor, sonidos: accion.activos } };

    case 'cambiarFotoTutor':
      return { ...estado, tutor: { ...estado.tutor, foto: accion.foto } };

    case 'proponerMision': {
      const titulo = accion.titulo.replace(/\s+/g, ' ').trim().slice(0, 40);
      if (titulo.length < 3 || !estado.ninos[accion.ninoId]) return estado;
      const nueva: PropuestaMision = {
        id: `idea-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ninoId: accion.ninoId,
        titulo,
        categoria: accion.categoria,
        icono: accion.icono,
        actividadId: accion.actividadId,
        estado: 'esperando',
        fecha: ahoraIso(),
        vista: false,
      };
      return { ...estado, propuestas: [nueva, ...estado.propuestas].slice(0, 50) };
    }

    case 'aceptarPropuesta': {
      const p = estado.propuestas.find((x) => x.id === accion.propuestaId);
      if (!p || p.estado !== 'esperando') return estado;
      // La idea puede venir de las actividades de la app o de la web de Guikidd.
      const a = [...ACTIVIDADES, ...estado.actividadesWeb].find((x) => x.id === p.actividadId);
      const recompensa = a?.minutos ?? 15;
      const conMision = reducir(estado, {
        tipo: 'asignarMision',
        borrador: {
          titulo: p.titulo,
          subtitulo: a?.descripcion ?? 'Tu idea',
          categoria: p.categoria,
          icono: p.icono,
          asignadaA: p.ninoId,
          duracion: a?.duracion ?? 20,
          recompensa,
          xp: recompensa * 2 + 10,
          frecuencia: 'Una vez',
          dias: [],
          pasos: a ? [...a.pasos, PASO_AVISAR] : undefined,
        },
      });
      return reducir(conMision, { tipo: 'responderPropuesta', propuestaId: p.id, estado: 'aceptada' });
    }

    case 'responderPropuesta': {
      const p = estado.propuestas.find((x) => x.id === accion.propuestaId);
      if (!p || p.estado !== 'esperando') return estado;
      // Una idea aceptada queda en la bitácora: de ahí sale la insignia "Creador de misiones".
      const idea: Evento = {
        id: `idea-${p.id}-${Date.now()}`,
        tipo: 'idea',
        ninoId: p.ninoId,
        fecha: ahoraIso(),
        titulo: p.titulo,
        icono: p.icono,
        categoria: p.categoria,
        xp: 0,
        minutos: 0,
        duracion: 0,
      };
      return {
        ...estado,
        propuestas: estado.propuestas.map((x) => (x.id === p.id ? { ...x, estado: accion.estado, vista: false } : x)),
        eventos: accion.estado === 'aceptada' ? [...estado.eventos, idea] : estado.eventos,
      };
    }

    case 'verPropuestas': {
      const hayNuevas = estado.propuestas.some((p) => p.ninoId === accion.ninoId && p.estado !== 'esperando' && !p.vista);
      if (!hayNuevas) return estado;
      return {
        ...estado,
        propuestas: estado.propuestas.map((p) =>
          p.ninoId === accion.ninoId && p.estado !== 'esperando' ? { ...p, vista: true } : p,
        ),
      };
    }

    case 'enviarAyuda': {
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      const texto = accion.texto.trim().slice(0, 140);
      if (!mision || !texto) return estado;
      const nuevo: MensajeAyuda = {
        id: `ayuda-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        misionId: mision.id,
        ninoId: mision.ninoId,
        de: accion.de,
        texto,
        paso: accion.paso,
        fecha: ahoraIso(),
        leido: false,
      };
      // Se guardan los últimos 200 mensajes de la familia.
      return { ...estado, ayudas: [...estado.ayudas, nuevo].slice(-200) };
    }

    case 'leerAyuda': {
      const delOtro = accion.lector === 'nino' ? 'tutor' : 'nino';
      if (!estado.ayudas.some((a) => a.misionId === accion.misionId && a.de === delOtro && !a.leido)) return estado;
      return {
        ...estado,
        ayudas: estado.ayudas.map((a) => (a.misionId === accion.misionId && a.de === delOtro ? { ...a, leido: true } : a)),
      };
    }

    case 'verPremio':
      return {
        ...estado,
        // Ya no se puede deshacer la aprobación: la foto de evidencia deja de hacer falta.
        misiones: cambiarMision(estado.misiones, accion.misionId, (m) => ({ ...m, premioPorVer: false, evidencia: undefined })),
      };

    case 'pedirCompletar': {
      // No punitivo: no se quitan puntos ni se reinicia; solo vuelven a quedar los pasos que faltan.
      const mision = estado.misiones.find((m) => m.id === accion.misionId);
      if (!mision || mision.estado === 'aprobada') return estado;
      const hechos = new Set(accion.pasosHechos);
      return {
        ...estado,
        misiones: cambiarMision(estado.misiones, mision.id, (m) => ({
          ...m,
          pasos: m.pasos.map((p) => ({ ...p, hecho: hechos.has(p.id), contados: hechos.has(p.id) ? p.contados : undefined })),
          estado: hechos.size > 0 ? 'en_curso' : 'disponible',
          leFalta: true,
          evidencia: undefined,
          pendienteDesde: undefined,
          actualizadaEn: ahoraIso(),
        })),
        eventos: [...estado.eventos, eventoDe('devuelta', mision)],
      };
    }

    case 'canjearMinutos': {
      const nino = estado.ninos[accion.ninoId];
      if (!nino || nino.minutos < accion.minutos) return estado;
      // Parte el temporizador o, si ya hay tiempo corriendo, le suma los minutos.
      const actual = estado.tiempos[nino.id];
      const tiempo: TiempoLibre = actual
        ? sumar(actual, accion.minutos)
        : {
            app: accion.app,
            minutos: accion.minutos,
            terminaEn: new Date(Date.now() + accion.minutos * 60_000).toISOString(),
            restantePausa: 0,
            avisado: false,
          };
      return {
        ...estado,
        ninos: { ...estado.ninos, [nino.id]: { ...nino, minutos: nino.minutos - accion.minutos } },
        tiempos: { ...estado.tiempos, [nino.id]: tiempo },
        eventos: [
          ...estado.eventos,
          {
            id: `canje-${Date.now()}`,
            tipo: 'canje',
            ninoId: nino.id,
            fecha: ahoraIso(),
            titulo: accion.app.nombre,
            icono: accion.app.icono,
            xp: 0,
            minutos: accion.minutos,
            duracion: 0,
          },
        ],
      };
    }

    case 'pausarTiempo':
    case 'seguirTiempo':
    case 'marcarAvisoTiempo': {
      const t = estado.tiempos[accion.ninoId];
      if (!t) return estado;
      const nuevo =
        accion.tipo === 'pausarTiempo' ? pausar(t) : accion.tipo === 'seguirTiempo' ? seguir(t) : { ...t, avisado: true };
      return { ...estado, tiempos: { ...estado.tiempos, [accion.ninoId]: nuevo } };
    }

    case 'terminarTiempo': {
      const t = estado.tiempos[accion.ninoId];
      if (!t) return estado;
      const { [accion.ninoId]: _terminado, ...tiempos } = estado.tiempos;
      // Solo se devuelven minutos completos que no usó.
      const devueltos = accion.devolver ? Math.floor(restanteMs(t) / 60_000) : 0;
      const nino = estado.ninos[accion.ninoId];
      if (devueltos === 0 || !nino) return { ...estado, tiempos };
      return {
        ...estado,
        tiempos,
        ninos: { ...estado.ninos, [nino.id]: { ...nino, minutos: nino.minutos + devueltos } },
        // Las estadísticas cuentan solo el tiempo que de verdad usó: se descuenta de sus últimos canjes.
        eventos: descontarCanjes(estado.eventos, nino.id, devueltos),
      };
    }

    case 'recibirActividadesWeb': {
      // La web manda su lista completa: las nuevas van primero y se guardan hasta 30.
      const ids = new Set(accion.actividades.map((a) => a.id));
      const resto = estado.actividadesWeb.filter((a) => !ids.has(a.id));
      return { ...estado, actividadesWeb: [...accion.actividades, ...resto].slice(0, 30) };
    }

    case 'deshacerAsignacion': {
      // Como si no se hubiera asignado: sale de la lista del niño y de la bitácora.
      // Si venía de una idea del niño, la idea vuelve a quedar esperando respuesta.
      const existe = estado.misiones.some((m) => m.id === accion.misionId);
      if (!existe) return estado;
      return {
        ...estado,
        misiones: estado.misiones.filter((m) => m.id !== accion.misionId),
        eventos: estado.eventos.filter(
          (e) =>
            !(e.tipo === 'asignada' && e.misionId === accion.misionId) &&
            // La idea deja de contar como aceptada (insignia "Creador de misiones").
            !(accion.propuestaId && e.tipo === 'idea' && e.id.startsWith(`idea-${accion.propuestaId}-`)),
        ),
        propuestas: accion.propuestaId
          ? estado.propuestas.map((x) => (x.id === accion.propuestaId ? { ...x, estado: 'esperando' as const, vista: false } : x))
          : estado.propuestas,
      };
    }

    case 'canjearCodigoWeb': {
      // Actividad hecha en la web: por cada niño queda una misión ya aprobada (con sus pasos
      // marcados) y su XP entra al banco. El niño la "abre" en su celebración, como cualquier
      // misión aprobada. Cada código sirve una sola vez.
      const { codigo, actividad: a } = accion;
      const ninos = accion.ninoIds.map((id) => estado.ninos[id]).filter(Boolean);
      if (estado.codigosCanjeados.includes(codigo) || ninos.length === 0) return estado;
      const base = Date.now();
      const nuevas: Mision[] = ninos.map((nino, i) => ({
        id: base + i,
        ninoId: nino.id,
        titulo: a.titulo,
        subtitulo: 'Actividad de la web de Guikidd',
        categoria: a.categoria,
        icono: a.icono,
        xp: a.xp,
        minutos: 0,
        duracion: a.duracion,
        frecuencia: 'Una vez',
        dias: [],
        estado: 'aprobada',
        premioPorVer: true,
        dia: claveDia(new Date()),
        validacion: 'Código de la web',
        audio: `¡${nino.nombre}, lo lograron! Terminaron ${a.titulo} y ganaste ${a.xp} XP.`,
        dato: 'La hicieron en familia con la web de Guikidd.',
        actualizadaEn: ahoraIso(),
        pasos: a.pasos.map((texto, j) => ({ id: `s${j + 1}`, texto, hecho: true })),
      }));
      const ninosActualizados = { ...estado.ninos };
      for (const n of ninos) ninosActualizados[n.id] = { ...n, xp: n.xp + a.xp };
      return {
        ...estado,
        ninos: ninosActualizados,
        misiones: [...nuevas, ...estado.misiones],
        eventos: [...estado.eventos, ...nuevas.map((m) => eventoDe('aprobada', m))],
        codigosCanjeados: [...estado.codigosCanjeados, codigo],
      };
    }

    case 'asignarMision': {
      const b = accion.borrador;
      const nino = estado.ninos[b.asignadaA];
      if (!nino) return estado;
      const nueva: Mision = {
        id: accion.id ?? Date.now(),
        ninoId: nino.id,
        ...camposDeBorrador(b),
        estado: 'disponible',
        dia: claveDia(new Date()),
        validacion: 'Tutor (1 toque)',
        audio: `¡Hola ${nino.nombre}! Tienes una nueva misión: ${b.titulo} durante ${b.duracion} minutos para ganar ${b.recompensa} minutos de tiempo libre.`,
        dato: 'Completa cada paso a tu ritmo y avísale a tu tutor al terminar.',
        actualizadaEn: ahoraIso(),
        pasos: (b.pasos?.map((t) => t.trim()).filter(Boolean).length
          ? b.pasos.map((t) => t.trim()).filter(Boolean)
          : pasosSugeridos(b.titulo, b.duracion)
        ).map((texto, i) => ({ id: `s${i + 1}`, texto, hecho: false })),
      };
      return { ...estado, misiones: [nueva, ...estado.misiones], eventos: [...estado.eventos, eventoDe('asignada', nueva)] };
    }
  }
}

type ValorFamilia = Estado & {
  ninoActivo: Nino;
  misionesDe: (ninoId: string) => Mision[];
  /** Lo que el niño ve hoy: lo que le toca, lo enviado y lo pendiente. */
  misionesDeHoy: (ninoId: string) => Mision[];
  /** Misión que el niño está haciendo ahora (o la primera de su lista). */
  misionActivaDe: (ninoId: string) => Mision | undefined;
  enviar: (a: Accion) => void;
};

const FamiliaContext = createContext<ValorFamilia | null>(null);

export function FamiliaProvider({ children }: { children: ReactNode }) {
  // Parte con lo guardado en el teléfono (o los datos de ejemplo si es la primera vez).
  const [estado, enviar] = useReducer(reducir, undefined, estadoInicial);

  // Guarda en segundo plano cada vez que cambia algo: un paso, un envío, una aprobación…
  useEffect(() => {
    guardar(estado);
  }, [estado]);

  // Audioguía: deja listas las voces del teléfono y usa la que eligió el tutor (o la más natural).
  useEffect(() => {
    elegirVoz(estado.tutor.voz);
    void cargarVoces();
  }, [estado.tutor.voz]);

  // Borra las fotos de evidencia que ya ninguna misión necesita (por ejemplo, al aprobarse o devolverse).
  useEffect(() => {
    const enUso = new Set<string>();
    for (const m of estado.misiones) if (m.evidencia?.tipo === 'foto') enUso.add(m.evidencia.archivo);
    limpiarEvidencias(enUso);
  }, [estado.misiones]);

  // Al volver a la app (por ejemplo, al día siguiente), las misiones se ponen al día.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (e) => {
      if (e === 'active') enviar({ tipo: 'renovarDia' });
    });
    return () => sub.remove();
  }, []);

  const valor = useMemo<ValorFamilia>(() => {
    const misionesDe = (ninoId: string) => estado.misiones.filter((m) => m.ninoId === ninoId);
    return {
      ...estado,
      ninoActivo: estado.ninos[estado.ninoActivoId] ?? Object.values(estado.ninos)[0],
      misionesDe,
      misionesDeHoy: (ninoId) => misionesDe(ninoId).filter((m) => esDeHoy(m, new Date())),
      misionActivaDe: (ninoId) => {
        const lista = misionesDe(ninoId).filter((m) => esDeHoy(m, new Date()));
        return lista.find((m) => m.estado === 'en_curso') ?? lista[0];
      },
      enviar,
    };
  }, [estado]);

  return <FamiliaContext.Provider value={valor}>{children}</FamiliaContext.Provider>;
}

export function useFamilia(): ValorFamilia {
  const valor = useContext(FamiliaContext);
  if (!valor) throw new Error('useFamilia debe usarse dentro de <FamiliaProvider>.');
  return valor;
}

/** Avance de una misión según sus pasos marcados. */
export function avanceMision(m: Mision) {
  const hechos = m.pasos.filter((p) => p.hecho).length;
  const total = m.pasos.length;
  const progreso = total ? hechos / total : 0;
  const texto =
    m.estado === 'enviada' && hechos === total
      ? 'Enviada a tu tutor'
      : hechos === 0
        ? m.estado === 'en_curso'
          ? 'En marcha'
          : 'Lista para empezar'
        : `${hechos} de ${total} pasos`;
  return { hechos, total, progreso, porcentaje: Math.round(progreso * 100), texto };
}
