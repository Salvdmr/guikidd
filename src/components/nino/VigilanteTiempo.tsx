import { useEffect, useRef } from 'react';
import { useAviso } from '@/components/ui/Aviso';
import { leerEnVoz } from '@/lib/audioguia';
import { useFamilia } from '@/lib/familia';
import { AVISO_MS, restanteMs, useAhora } from '@/lib/tiempoLibre';

/**
 * Vigila el tiempo libre de todos los niños mientras se usa el Modo Niño (no dibuja nada).
 * - Quedan 2 minutos: aviso suave con voz, texto y VoiceOver (una sola vez).
 * - Se acabó: cierra la sesión y lo celebra, sin rojo ni castigo.
 * Vive en el layout del Modo Niño para avisar en cualquier pantalla, no solo en la del reloj.
 */
export function VigilanteTiempo() {
  const { tiempos, ninos, ninoActivoId, enviar } = useFamilia();
  const aviso = useAviso();
  const hayTiempo = Object.values(tiempos).some((t) => t.terminaEn);
  const ahora = useAhora(hayTiempo);
  // Evita repetir la misma acción mientras el estado se actualiza.
  const hecho = useRef(new Set<string>());

  useEffect(() => {
    for (const [ninoId, t] of Object.entries(tiempos)) {
      if (!t.terminaEn) continue;
      const queda = restanteMs(t, ahora);
      const nombre = ninos[ninoId]?.nombre ?? '';
      const esActivo = ninoId === ninoActivoId;
      const clave = `${ninoId}-${t.terminaEn}`;

      if (queda <= 0 && !hecho.current.has(`fin-${clave}`)) {
        hecho.current.add(`fin-${clave}`);
        enviar({ tipo: 'terminarTiempo', ninoId, devolver: false });
        if (esActivo) {
          const texto = `Se terminó tu tiempo de ${t.app.nombre}. ¡Bien hecho, ${nombre}!`;
          aviso('🌟', texto);
          leerEnVoz(texto);
        }
      } else if (queda > 0 && queda <= AVISO_MS && !t.avisado && !hecho.current.has(`aviso-${clave}`)) {
        hecho.current.add(`aviso-${clave}`);
        enviar({ tipo: 'marcarAvisoTiempo', ninoId });
        if (esActivo) {
          const texto = `Quedan 2 minutos de ${t.app.nombre}. Ve cerrando con calma.`;
          aviso('⏳', texto);
          leerEnVoz(texto);
        }
      }
    }
  }, [ahora, tiempos, ninos, ninoActivoId, enviar, aviso]);

  return null;
}
