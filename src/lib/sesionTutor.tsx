import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Sesión del Modo Tutor: si el adulto ya escribió su PIN.
 * - No se guarda en el teléfono: al abrir la app siempre parte bloqueado.
 * - Se bloquea al pasar al Modo Niño, al volver al Inicio y cuando la app se va a segundo plano
 *   (así, si un niño toma el teléfono después, lo encuentra bloqueado).
 * - Entre pestañas del tutor NO se vuelve a pedir, para no molestar.
 */

type ValorSesion = { desbloqueado: boolean; desbloquear: () => void; bloquear: () => void };

const SesionContext = createContext<ValorSesion>({ desbloqueado: false, desbloquear: () => {}, bloquear: () => {} });

export function SesionTutorProvider({ children }: { children: ReactNode }) {
  const [desbloqueado, setDesbloqueado] = useState(false);
  const desbloquear = useCallback(() => setDesbloqueado(true), []);
  const bloquear = useCallback(() => setDesbloqueado(false), []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'background') setDesbloqueado(false);
    });
    return () => sub.remove();
  }, []);

  const valor = useMemo(() => ({ desbloqueado, desbloquear, bloquear }), [desbloqueado, desbloquear, bloquear]);
  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesionTutor() {
  return useContext(SesionContext);
}
