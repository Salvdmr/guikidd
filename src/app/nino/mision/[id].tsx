import { Redirect, useLocalSearchParams } from 'expo-router';
import { DetalleMision } from '@/components/nino/DetalleMision';
import { useFamilia } from '@/lib/familia';

/** Detalle de una misión elegida desde la lista. */
export default function PantallaMision() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { misiones } = useFamilia();
  const mision = misiones.find((m) => String(m.id) === id);

  if (!mision) return <Redirect href="/nino" />;
  return <DetalleMision mision={mision} />;
}
