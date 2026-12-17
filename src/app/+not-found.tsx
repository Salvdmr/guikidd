import { Redirect } from 'expo-router';

/** Dirección que no existe (mal escrita o antigua): se vuelve al inicio en vez de mostrar un error en inglés. */
export default function NoEncontrada() {
  return <Redirect href="/" />;
}
