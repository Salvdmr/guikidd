import { Redirect } from 'expo-router';
import { DetalleMision } from '@/components/nino/DetalleMision';
import { useFamilia } from '@/lib/familia';

/** Pestaña "En curso": abre directo la misión que el niño está haciendo. */
export default function EnCurso() {
  const { ninoActivo, misionActivaDe } = useFamilia();
  const mision = misionActivaDe(ninoActivo.id);

  if (!mision) return <Redirect href="/nino" />;
  return <DetalleMision mision={mision} enPestana />;
}
