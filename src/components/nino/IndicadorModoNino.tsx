import { IndicadorModo } from '@/components/ui/IndicadorModo';
import { useFamilia } from '@/lib/familia';
import { useSelectorNinoAbierto } from '@/components/nino/SelectorNino';

/**
 * Indicador del Modo Niño: "Estás en el Modo Niño · ¡Hola, Mateo!" con el avatar del niño.
 * Se anima como notificación al entrar al modo y cada vez que se cambia de niño.
 * Mientras "¿Quién eres hoy?" está abierto no saluda: espera a saber quién es.
 */
export function IndicadorModoNino() {
  const { ninoActivo } = useFamilia();
  const eligiendo = useSelectorNinoAbierto();
  if (eligiendo) return null;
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
