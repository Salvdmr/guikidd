import { useAviso } from '@/components/ui/Aviso';
import { useFamilia } from '@/lib/familia';
import { Mision } from '@/lib/datos';

/** Aprobar con un toque o reprogramar sin castigo, con su aviso al tutor. */
export function useAccionesTutor() {
  const aviso = useAviso();
  const { ninos, enviar } = useFamilia();

  return {
    aprobar: (m: Mision) => {
      enviar({ tipo: 'aprobarMision', misionId: m.id });
      const nino = ninos[m.ninoId];
      aviso('✅', `¡Aprobaste "${m.titulo}"! ${nino.nombre} sumó +${m.minutos} min y +${m.xp} XP.`);
    },
    reprogramar: (m: Mision) => {
      enviar({ tipo: 'reprogramarMision', misionId: m.id });
      aviso('🤝', `Pacto positivo: "${m.titulo}" quedó reprogramada para más tarde sin perder puntos.`);
    },
  };
}
