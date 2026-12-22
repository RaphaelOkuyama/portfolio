'use client';
import { useJourney } from '../../store/journey';
import { groundHeight } from '../../lib/journey/ground';
import { GARDEN, GROUND } from './config';

// Jardim zen fixo no chão do vale, no meio da clareira (mesmo lugar em qualquer tela).
// Compartilhado pelo chão (que pinta a areia) e pelas pedras
const CENTER = [0, groundHeight(0, GARDEN.z, GROUND), GARDEN.z];

export function useGardenPlacement() {
  // Só para os vaga-lumes: do rolo dos Projetos (a clareira já aparece ao fundo, no auge do verão)
  // até o fim do Stack
  const start = useJourney((s) => s.sectionRanges.projects?.[0]) ?? GARDEN.fallbackRange[0];
  const end = useJourney((s) => s.sectionRanges.stack?.[1]) ?? GARDEN.fallbackRange[1];
  return { center: CENTER, range: [start, end] };
}
