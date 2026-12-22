// Lista da página /projects: o destaque (featured) separado e os demais na ordem dos dados,
// com os projetos de um mesmo produto (campo group, ex.: app + API) juntos num cartão só.
// `index` é o número do projeto (project.number, a partir de 0; ver data/resume.js): o mesmo
// numeral (一, 二…) na home, na lista e nas páginas de projeto.

export const TYPE_ORDER = ['fullstack', 'front', 'back', 'desktop'];

// Os projetos do emakimono da home (o resto fica na página /projects): o rolo com todos
// passava de 5.600 px de rolagem no desktop
export const HOME_PROJECTS = ['imacardios', 'predictiq', 'dungeon-exe', 'saeko-artes', 'fit-ai-frontend', 'portfolio-okuyama'];

// Quantos projetos existem (app + API do mesmo produto contam um)
export const projectCount = (projects) => new Set(projects.map((p) => p.number)).size;

// Projetos da home com o número da lista completa
export function homeProjects(projects, slugs = HOME_PROJECTS) {
  return projects
    .map((project) => ({ project, index: project.number }))
    .filter(({ project }) => slugs.includes(project.slug));
}

export function buildProjectList(projects) {
  const featured = projects.find((p) => p.featured);
  const cards = [];
  const groups = new Map();
  projects.forEach((project) => {
    if (project === featured) return;
    const entry = { project, index: project.number };
    const study = Boolean(project.study);
    if (!project.group) {
      cards.push({ kind: 'single', key: project.slug, types: [project.type], study, ...entry });
      return;
    }
    if (!groups.has(project.group)) {
      const card = { kind: 'group', key: project.group, types: [], study, parts: [] };
      groups.set(project.group, card);
      cards.push(card);
    }
    const card = groups.get(project.group);
    card.parts.push(entry);
    if (!card.types.includes(project.type)) card.types.push(project.type);
  });
  return { featured: featured ? { project: featured, index: featured.number } : null, cards };
}

// Quantos cartões (destaque incluído) entram em cada filtro de tipo
export function typeCounts(list) {
  const all = [...(list.featured ? [{ types: [list.featured.project.type] }] : []), ...list.cards];
  return Object.fromEntries(TYPE_ORDER.map((t) => [t, all.filter((c) => c.types.includes(t)).length]));
}
