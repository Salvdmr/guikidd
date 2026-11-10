import { useFamilia } from '@/lib/familia';
import { borrarFoto } from '@/lib/fotoNino';
import { borrarPin } from '@/lib/pin';
import { borrarRecuperacion } from '@/lib/recuperacion';

/**
 * Volver a los datos de ejemplo: borra el progreso guardado en este teléfono, las fotos,
 * el PIN propio (vuelve a ser 1234) y los datos para recuperarlo.
 * Lo usan Ajustes y "¿Olvidaste tu PIN?" (siempre después de pedir confirmación).
 */
export function useRestablecerEjemplo() {
  const { tutor, ninos, enviar } = useFamilia();
  return () => {
    Object.values(ninos).forEach((n) => n.foto && borrarFoto(n.foto));
    if (tutor.foto) borrarFoto(tutor.foto);
    enviar({ tipo: 'restablecer' });
    borrarPin();
    borrarRecuperacion();
  };
}
