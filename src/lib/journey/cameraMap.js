// Mapa progresso do scroll → posição na curva da câmera (fração de comprimento, 0–1).
// Linear por partes: até o momento em que a câmera atravessa o torii (`crossAt`, no começo
// do "Sobre"), ela percorre só o trecho até o portão (`toriiT`); depois, o resto do caminho.
// Assim o torii fica à mesma distância no hero em qualquer tela e é cruzado quando o "Sobre" entra.
// Com `gardenAt`, um segundo encontro marcado: a câmera chega à entrada da clareira de Tanabata
// (`gardenT`) quando o Stack entra na tela, e anda devagar pelo trecho dos Projetos, antes dela
export function cameraT(progress, { crossAt, toriiT, gardenAt, gardenT }) {
  const p = Math.min(1, Math.max(0, progress));
  if (crossAt <= 0 || crossAt >= 1) return p;
  if (p <= crossAt) return (p / crossAt) * toriiT;
  const garden = gardenAt > crossAt && gardenAt < 1;
  if (garden && p <= gardenAt) return toriiT + ((p - crossAt) / (gardenAt - crossAt)) * (gardenT - toriiT);
  const [from, start] = garden ? [gardenAt, gardenT] : [crossAt, toriiT];
  return start + ((p - from) / (1 - from)) * (1 - start);
}

// Parâmetros do mapa a partir da faixa do "Sobre", do começo do Stack e do comprimento da curva
export function cameraMapParams(aboutRange, curveLength, { toriiDistance, anchor, gardenAt, gardenDistance }) {
  const [start, end] = aboutRange;
  return {
    crossAt: start + (end - start) * anchor,
    toriiT: Math.min(0.9, toriiDistance / curveLength),
    gardenAt,
    gardenT: gardenDistance / curveLength,
  };
}
