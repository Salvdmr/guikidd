import { Redirect } from 'expo-router';

/** La pestaña Perfil abre la ventana "¿Quién eres hoy?"; si alguien llega aquí, vuelve a Misiones. */
export default function Perfil() {
  return <Redirect href="/nino" />;
}
