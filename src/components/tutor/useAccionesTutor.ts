import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { Mision } from '@/lib/datos';

/** Aprobar con un toque (o deslizando) y deshacer al instante, o reprogramar sin castigo. */
export function useAccionesTutor() {
  const aviso = useAviso();
  const { ninos, enviar } = useFamilia();

  return {
    aprobar: (m: Mision) => {
      enviar({ tipo: 'aprobarMision', misionId: m.id });
      const nino = ninos[m.ninoId];
      aviso('✅', `¡Aprobaste "${m.titulo}"! ${nino.nombre} sumó +${m.minutos} min y +${m.xp} XP.`, {
        texto: 'Deshacer',
        onPress: () => {
          enviar({ tipo: 'deshacerAprobacion', misionId: m.id });
          aviso('↩️', `Listo: "${m.titulo}" vuelve a esperar tu visto bueno.`);
        },
      });
    },
    reprogramar: (m: Mision) => {
      enviar({ tipo: 'reprogramarMision', misionId: m.id });
      aviso('🤝', `Pacto positivo: "${m.titulo}" quedó reprogramada para más tarde sin perder puntos.`);
    },
  };
}
