import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { anunciar } from '@/lib/anunciar';
import { AVISO_MS, enPalabras, restanteMs, useAhora } from '@/lib/tiempoLibre';

/** Minutos que se suman con "5 min más". */
export const EXTRA_MINUTOS = 5;

/**
 * Estado y acciones del tiempo libre del niño activo: pausar o seguir, sumar del banco y terminar antes.
 * Las usa el menú desplegable de la tarjeta de tiempo libre (Misiones y Mis premios).
 */
export function useControlesTiempo() {
  const aviso = useAviso();
  const { ninoActivo: nino, tiempos, enviar } = useFamilia();
  const t = tiempos[nino.id];
  const ahora = useAhora(!!t?.terminaEn);
  const queda = t ? restanteMs(t, ahora) : 0;
  const enPausa = !!t && !t.terminaEn;
  const puedeSumar = nino.minutos >= EXTRA_MINUTOS;

  const alternarPausa = () => {
    if (!t) return;
    enviar({ tipo: enPausa ? 'seguirTiempo' : 'pausarTiempo', ninoId: nino.id });
    anunciar(enPausa ? `Sigue tu tiempo. Quedan ${enPalabras(queda)}.` : `Tiempo en pausa. Quedan ${enPalabras(queda)}.`);
  };

  const sumarTiempo = () => {
    if (!t || !puedeSumar) return;
    enviar({ tipo: 'canjearMinutos', ninoId: nino.id, minutos: EXTRA_MINUTOS, app: t.app });
    aviso('➕', `Sumaste ${EXTRA_MINUTOS} minutos. Te quedan ${nino.minutos - EXTRA_MINUTOS} min en tu banco.`);
  };

  // Lo que no usó vuelve al banco: terminar antes nunca hace perder minutos.
  const terminarAntes = () => {
    if (!t) return;
    const devueltos = Math.floor(queda / 60_000);
    enviar({ tipo: 'terminarTiempo', ninoId: nino.id, devolver: true });
    aviso('💾', devueltos > 0 ? `Guardamos ${devueltos} min en tu banco para otro momento.` : '¡Listo! Terminaste tu tiempo.');
  };

  return {
    tiempo: t,
    queda,
    enPausa,
    casiTermina: !!t && queda <= AVISO_MS,
    banco: nino.minutos,
    puedeSumar,
    alternarPausa,
    sumarTiempo,
    terminarAntes,
  };
}
