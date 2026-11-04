import { IndicadorModo } from '@/components/ui/IndicadorModo';
import { useFamilia } from '@/lib/familia';

/**
 * Indicador del Modo Niño: "Estás en el Modo Niño · ¡Hola, Mateo!" con el avatar del niño.
 * Se anima como notificación al entrar al modo y cada vez que se cambia de niño.
 */
export function IndicadorModoNino() {
  const { ninoActivo } = useFamilia();
  return (
    <IndicadorModo
      modo="nino"
      titulo="Modo Niño"
      detalle={`¡Hola, ${ninoActivo.nombre}!`}
      perfil={ninoActivo.id}
      avatar={ninoActivo.foto ? undefined : ninoActivo.avatar}
    />
  );
}
