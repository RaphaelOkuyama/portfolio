// 丁石 (chōishi): nos caminhos de peregrinação do Japão, marcos de pedra contam quantos chō (~109 m)
// faltam até o santuário. Aqui cada seção da home é um marco a caminho do 奥の院 (oku-no-in, o
// santuário mais ao fundo), que é o Contato: o fim da caminhada montanha adentro (奥山)
export const STATIONS = [
  { id: 'hero', kanji: '山', pt: 'Início', en: 'Top' },
  { id: 'about', kanji: '人', pt: 'Sobre', en: 'About', marker: '四丁' },
  { id: 'stack', kanji: '技', pt: 'Stack', en: 'Stack', marker: '三丁' },
  { id: 'projects', kanji: '作', pt: 'Projetos', en: 'Projects', marker: '二丁' },
  { id: 'experience', kanji: '歩', pt: 'Experiência', en: 'Experience', marker: '一丁' },
  { id: 'contato', kanji: '縁', pt: 'Contato', en: 'Contact', marker: '奥の院' },
];

// O marco de uma seção (null fora da caminhada)
export function stationFor(id) {
  return STATIONS.find((s) => s.id === id && s.marker) ?? null;
}
