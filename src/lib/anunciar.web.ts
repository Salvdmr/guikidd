/**
 * App web: los anuncios van a una zona "aria-live" invisible, que leen VoiceOver, TalkBack y NVDA
 * en el navegador (en la web, AccessibilityInfo.announceForAccessibility no hace nada).
 */
let zona: HTMLElement | null = null;

function obtenerZona() {
  if (zona && document.body.contains(zona)) return zona;
  zona = document.createElement('div');
  zona.setAttribute('aria-live', 'polite');
  zona.setAttribute('role', 'status');
  Object.assign(zona.style, {
    position: 'absolute', width: '1px', height: '1px', margin: '-1px',
    overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap',
  });
  document.body.appendChild(zona);
  return zona;
}

export function anunciar(texto: string) {
  if (typeof document === 'undefined') return;
  const z = obtenerZona();
  // Se vacía primero: así el mismo mensaje dos veces seguidas también se lee.
  z.textContent = '';
  setTimeout(() => (z.textContent = texto), 60);
}
