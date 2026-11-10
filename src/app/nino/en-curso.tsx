import { useCallback, useEffect, useState } from 'react';
import { Redirect, useFocusEffect } from 'expo-router';
import { DetalleMision } from '@/components/nino/DetalleMision';
import { useFamilia } from '@/lib/familia';
import { Mision } from '@/lib/datos';

/**
 * Pestaña "En curso": abre directo la misión que el niño está haciendo.
 * La misión queda fija mientras el niño está en la pestaña: al enviarla deja de estar "en curso",
 * pero la pestaña sigue mostrándola (con su aviso "¡Listo!" y su "deshacer") en vez de saltar
 * a otra. Al volver a entrar a la pestaña se elige de nuevo la misión activa.
 */
export default function EnCurso() {
  const { ninoActivo, misionesDe, misionActivaDe } = useFamilia();
  const [fijada, setFijada] = useState<{ ninoId: string; misionId: Mision['id'] } | null>(null);

  // Cada vez que se entra a la pestaña, se suelta la misión fijada para elegir la activa.
  useFocusEffect(useCallback(() => setFijada(null), []));

  const deFijada = fijada?.ninoId === ninoActivo.id ? misionesDe(ninoActivo.id).find((m) => m.id === fijada.misionId) : undefined;
  const mision = deFijada ?? misionActivaDe(ninoActivo.id);

  useEffect(() => {
    if (mision && (fijada?.ninoId !== ninoActivo.id || fijada.misionId !== mision.id)) {
      setFijada({ ninoId: ninoActivo.id, misionId: mision.id });
    }
  }, [mision, fijada, ninoActivo.id]);

  if (!mision) return <Redirect href="/nino" />;
  return <DetalleMision mision={mision} enPestana />;
}
