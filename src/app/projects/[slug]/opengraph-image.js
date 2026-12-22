import { resumeData } from '../../../data/resume';
import { kanjiNumber } from '../../../lib/kanji';
import { projectCount } from '../../../lib/projects';
import { ogCard, OG_SIZE } from '../../../lib/ogCard';

const projects = resumeData.pt.projects;

export const alt = 'Projeto de Raphael Okuyama';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

const pad = (n) => String(n).padStart(2, '0');

// Card de compartilhamento do projeto: o numeral em kanji dele, o título e a descrição curta
export default async function Image({ params }) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug) ?? projects[0];
  return ogCard({
    eyebrow: `PROJETO ${pad(project.number + 1)} / ${pad(projectCount(projects))}`,
    title: project.title,
    subtitle: project.shortDesc,
    kanji: kanjiNumber(project.number),
  });
}
