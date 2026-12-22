// A abertura inteira cabe em 2,5 s. O ensō não espera a cena 3D: a íris abre sobre o pôster (o mesmo
// quadro da cena), a cena monta depois dela, sem travar a animação, e entra num fade por cima
export const LOADER_MIN_MS = 600;
// O JavaScript chegou depois disto (rede lenta): não há mais tempo para a abertura, a página só
// aparece. Sem JavaScript nenhum, o CSS tira o overlay sozinho (enso-failsafe, globals.css), pouco
// depois deste prazo
export const LOADER_LATE_START_MS = 1300;

// Abertura completa (a íris): desktop com mouse. No celular o ensō só se apaga
export const CINEMATIC_QUERY = '(pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)';

// Marca de quem já viu o ensō: na volta o loader não aparece (lido também pelo THEME_BOOT_SCRIPT)
export const VISITED_KEY = 'oku-visited';

// Progresso do traço do ensō (0 a 1). O tempo conta do começo do traço: a animação precisa dele
export function loaderProgress(elapsed, minMs = LOADER_MIN_MS) {
  return minMs === 0 ? 1 : Math.min(1, elapsed / minMs);
}

export function isReturningVisit() {
  return document.documentElement.hasAttribute('data-visited');
}

export function markVisited() {
  try {
    localStorage.setItem(VISITED_KEY, '1');
  } catch {
    // Storage bloqueado: o ensō só volta a aparecer na próxima visita
  }
}
