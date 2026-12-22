'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ArrowDown, Github, Globe, Play } from 'lucide-react';
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { useSettings } from '../../context/SettingsContext';
import { kanjiNumber } from '../../lib/kanji';
import { EcgDiagram } from './Ecg';
import ProjectImageCarousel from '../ProjectImageCarousel';
import KeepHyphenated from '../KeepHyphenated';
import { takeMorph, landMorph, returnMorph } from '../../lib/panelMorph';
import { useEdgePiece } from '../../lib/edgeGuard';
import { hasInternalHistory } from '../../lib/navigation';
import { formatSpan } from '../../lib/experience';
import ProjectCover, { hasCover } from './ProjectCover';
import { groupStack } from '../../lib/stackGroups';
import { projectCount } from '../../lib/projects';

const pad = (n) => String(n).padStart(2, '0');

// Botões magnéticos: puxados alguns pixels na direção do cursor, voltam com mola ao sair
function magnetize(scope) {
  if (!window.matchMedia('(pointer: fine)').matches) return () => {};
  const cleanups = gsap.utils.toArray('.magnetic', scope).map((el) => {
    const toX = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
    const toY = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
    const move = (e) => {
      const r = el.getBoundingClientRect();
      toX((e.clientX - (r.left + r.width / 2)) * 0.3);
      toY((e.clientY - (r.top + r.height / 2)) * 0.4);
    };
    const leave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  });
  return () => cleanups.forEach((fn) => fn());
}

// 作 Estudo de caso do projeto: título e capa lado a lado sobre a cena, faixa de stack em marquee,
// seções numeradas e o próximo projeto em destaque no fim do rolo
export default function ProjectCase({ slug }) {
  const router = useRouter();
  const { currentData, language } = useSettings();
  const rootRef = useRef(null);
  // A linha de leitura fica fixa na borda: some quando o rodapé (fim da leitura) chega
  const progressRef = useRef(null);
  useEdgePiece(progressRef);

  const projects = currentData?.projects ?? [];
  const labels = currentData?.projectsPage ?? {};
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  const prev = index > 0 ? projects[index - 1] : null;
  // O último projeto fecha o ciclo voltando ao primeiro
  const next = index >= 0 ? projects[(index + 1) % projects.length] : null;

  // Servidor gratuito que dorme (FIT.AI, no Render): abrir a página do projeto já o acorda, e a
  // espera corre enquanto a pessoa lê. A resposta não interessa, só o pedido
  const wake = project?.coldStart ? project.deployLink : null;
  useEffect(() => {
    if (wake) fetch(wake, { mode: 'no-cors' }).catch(() => {});
  }, [wake]);

  useGSAP(() => {
    if (!project) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups = [magnetize(rootRef.current)];

    // Linha de leitura: tinta descendo pela lateral conforme o scroll
    gsap.fromTo('.case-progress span', { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: rootRef.current, start: 'top top', end: 'bottom bottom', scrub: 0.3 },
    });

    // Stack em marquee: anda sozinha e acelera com a velocidade do scroll
    const track = rootRef.current.querySelector('.case-marquee-track');
    if (track && !reduced) {
      const loop = gsap.to(track, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      const boost = gsap.quickTo(loop, 'timeScale', { duration: 0.6, ease: 'power2.out' });
      ScrollTrigger.create({
        trigger: '.case-marquee',
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          const v = self.getVelocity() / 300;
          boost(gsap.utils.clamp(-4, 4, v === 0 ? 1 : 1 + Math.abs(v)) * (v < 0 ? -1 : 1));
        },
      });
      cleanups.push(() => loop.kill());
    }

    // Movimento reduzido: o vídeo da capa fica parado no primeiro quadro (o pôster)
    if (reduced) rootRef.current.querySelectorAll('video').forEach((video) => video.pause());

    if (reduced) return () => cleanups.forEach((fn) => fn());

    // Vindo de um painel do emakimono: numeral e título chegam voando do painel (lib/panelMorph)
    const morph = takeMorph(slug);
    const kanjiEl = rootRef.current.querySelector('.case-kanji');
    const titleEl = rootRef.current.querySelector('.case-title');
    let landing = 0;
    if (morph) {
      gsap.set([kanjiEl, titleEl], { opacity: 0 });
      // Dois frames: a rota já subiu a página ao topo e o hero tem a posição final
      landing = requestAnimationFrame(() => {
        landing = requestAnimationFrame(() => landMorph(morph, { kanji: kanjiEl, title: titleEl }));
      });
    }

    // Entrada do hero: tudo assenta junto, em no máximo 600 ms
    const intro = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.45 } });
    if (!morph) {
      intro
        .from('.case-kanji', { opacity: 0, duration: 0.6 }, 0)
        .from('.case-title', { opacity: 0, y: 20 }, 0);
    }
    intro
      .from('.case-eyebrow, .case-back', { opacity: 0 }, 0)
      .from('.case-lead, .case-origin', { opacity: 0, y: 16 }, 0.05)
      .from('.case-cover', { opacity: 0, y: 24, duration: 0.5 }, 0.05)
      .from('.case-links > *, .case-cold', { opacity: 0, y: 12 }, 0.1)
      .from('.case-meta > div', { opacity: 0, y: 12 }, 0.15)
      .from('.case-meta', { '--rule': 0 }, 0.15);

    // Numeral em parallax: desce mais devagar que a página
    gsap.to('.case-kanji', {
      yPercent: 35, ease: 'none',
      scrollTrigger: { trigger: '.case-hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    // Cada seção: título e linha entram ao aparecer
    gsap.utils.toArray('.case-section').forEach((section) => {
      gsap.from(section.querySelectorAll('.case-section-head > *, .case-reveal'), {
        opacity: 0, y: 36, duration: 0.9, stagger: 0.08, ease: 'power3.out',
        scrollTrigger: { trigger: section, start: 'top 78%' },
      });
    });
    gsap.from('.case-feature', {
      opacity: 0, y: 28, duration: 0.7, stagger: 0.06, ease: 'power3.out',
      scrollTrigger: { trigger: '.case-features', start: 'top 80%' },
    });

    // Sem SplitText aqui: o preenchimento usa background-clip: text, que não atravessa os
    // pedaços transformados; o título sobe inteiro, recortado de baixo para cima
    // Termina com folga negativa e tira o recorte: inset(0) cortaria as pernas das letras
    gsap.fromTo('.case-next-title', { clipPath: 'inset(100% -5% -30% -5%)', y: 60 }, {
      clipPath: 'inset(-30% -5% -30% -5%)', y: 0, duration: 1.1, ease: 'power4.out', clearProps: 'clipPath',
      scrollTrigger: { trigger: '.case-next', start: 'top 85%' },
    });

    return () => {
      cancelAnimationFrame(landing);
      if (morph) returnMorph(morph);
      cleanups.forEach((fn) => fn());
    };
  }, { scope: rootRef, dependencies: [slug, Boolean(project)], revertOnUpdate: true });

  if (!project) {
    return (
      <div className="project-loading">
        <p>{labels.loadingText || 'Carregando...'}</p>
      </div>
    );
  }

  const position = `${pad(project.number + 1)} / ${pad(projectCount(projects))}`;
  const [lead, ...paragraphs] = project.longDesc.split('\n').filter(Boolean);
  // Uma imagem só já é a capa
  const hasGallery = project.images?.length > 1;
  const status = project.deployLink ? labels.statusLive : labels.statusCode;
  // Duas cópias da stack para o marquee dar a volta sem emenda
  const marquee = [...project.stack, ...project.stack];
  // Seções numeradas na ordem em que aparecem (o caso e a galeria só existem em alguns projetos)
  const order = ['overview', project.caseStudy && 'case', hasGallery && 'gallery', project.features?.length > 0 && 'features'].filter(Boolean);
  const num = (id) => pad(order.indexOf(id) + 1);

  return (
    <article ref={rootRef} className="case">
      <div ref={progressRef} className="case-progress" aria-hidden="true"><span /></div>

      <header className="case-hero">
        <span className="case-kanji font-jp" aria-hidden="true">{kanjiNumber(project.number)}</span>
        <div className="case-wrap case-hero-inner">
          <div className="case-topline">
            {/* Voltar pelo histórico só se a página anterior for do site; quem chegou direto vai à lista */}
            <button
              type="button"
              className="case-back hover-back"
              onClick={() => (hasInternalHistory() ? router.back() : router.push('/projects'))}
            >
              <ArrowLeft size={18} aria-hidden="true" /> {labels.btnBack || 'Voltar'}
            </button>
            <p className="case-eyebrow project-eyebrow">
              <span className="font-jp" aria-hidden="true">作</span> {labels.projectLabel} {position}
            </p>
          </div>

          <div className="case-hero-grid">
            <div className="case-hero-text">
              <h1 className="case-title"><KeepHyphenated>{project.title}</KeepHyphenated></h1>
              <p className="case-lead">{project.shortDesc}</p>
              {project.origin === 'bootcamp' ? <p className="case-origin">{labels.bootcampLabel} · Full Stack Club</p> : null}
            </div>

            {hasCover(project) ? <ProjectCover project={project} labels={labels} /> : null}

            {(project.deployLink || project.repoLink) && (
              <div className="case-hero-links">
                <div className="case-links">
                  {project.deployLink && (
                    <a href={project.deployLink} target="_blank" rel="noopener noreferrer" className="case-link is-primary magnetic">
                      <Globe size={18} aria-hidden="true" /> {labels.btnDeploy}
                    </a>
                  )}
                  {project.demoLink && (
                    <a href={project.demoLink} target="_blank" rel="noopener noreferrer" className="case-link is-primary magnetic">
                      <Play size={18} aria-hidden="true" /> {labels.btnDemo}
                    </a>
                  )}
                  {project.repoLink && (
                    <a href={project.repoLink} target="_blank" rel="noopener noreferrer" className="case-link magnetic">
                      <Github size={18} aria-hidden="true" /> {labels.btnCode}
                    </a>
                  )}
                  {project.slug === 'portfolio-okuyama' && (
                    <Link href="/bastidores" className="case-link magnetic">{labels.btnMaking}</Link>
                  )}
                </div>
                {project.coldStart ? <p className="case-cold">{labels.coldStart}</p> : null}
              </div>
            )}
          </div>

          {/* Ficha: o que fiz, em que contexto e quando (o que o recrutador procura primeiro) */}
          <dl className="case-meta">
            {project.role ? (
              <div>
                <dt>{labels.role}</dt>
                <dd>{project.role}</dd>
              </div>
            ) : null}
            {project.context ? (
              <div>
                <dt>{labels.context}</dt>
                <dd>{project.context}</dd>
              </div>
            ) : null}
            {project.period ? (
              <div>
                <dt>{labels.period}</dt>
                <dd>{formatSpan(project.period.start, project.period.end, language, labels.periodNow)}</dd>
              </div>
            ) : null}
            <div>
              <dt>{labels.status}</dt>
              <dd>{status}</dd>
            </div>
            <div className="case-cue">
              <dt className="sr-only">{labels.scrollCue}</dt>
              <dd aria-hidden="true">{labels.scrollCue} <ArrowDown size={16} /></dd>
            </div>
          </dl>
        </div>
      </header>

      {/* Stack: lista acessível + faixa em movimento só visual */}
      <section className="case-marquee" aria-hidden="true">
        <div className="case-marquee-track" aria-hidden="true">
          {marquee.map((tech, i) => (
            <span key={`${tech}-${i}`} className={i % 2 ? 'is-outline' : undefined}>
              {tech}<i className="font-jp">・</i>
            </span>
          ))}
        </div>
      </section>

      <div className="case-paper">
        <section className="case-section case-wrap">
          <div className="case-section-head">
            <span className="case-num">{num('overview')}</span>
            <h2>{labels.overview}</h2>
          </div>
          <div className="case-section-body">
            <p className="case-reveal case-intro">{lead}</p>
            {paragraphs.map((text) => (
              <p key={text.slice(0, 32)} className="case-reveal">{text}</p>
            ))}
            {/* A stack parada e legível, em camadas (a faixa acima é só o movimento) */}
            <dl className="case-stack case-reveal" aria-label={labels.techs}>
              {groupStack(project.stack, project.type).map(({ layer, items }) => (
                <div key={layer}>
                  <dt>{labels.stackLayers?.[layer] ?? layer}</dt>
                  <dd>
                    <ul>{items.map((tech) => <li key={tech}>{tech}</li>)}</ul>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {project.caseStudy && (
          <section className="case-section case-wrap case-study">
            <div className="case-section-head">
              <span className="case-num">{num('case')}</span>
              <h2>{labels.caseTitle}</h2>
            </div>
            <div className="case-section-body">
              {project.caseStudy.diagram ? <EcgDiagram labels={project.caseStudy.diagram} /> : null}
              <h3 className="case-study-label">{labels.caseChallenge}</h3>
              <p className="case-reveal">{project.caseStudy.challenge}</p>
              <h3 className="case-study-label">{labels.caseDecisions}</h3>
              <ul className="case-study-list">
                {project.caseStudy.decisions.map((d) => <li key={d.slice(0, 24)} className="case-reveal">{d}</li>)}
              </ul>
              <h3 className="case-study-label">{labels.caseResult}</h3>
              <p className="case-reveal case-study-result">{project.caseStudy.result}</p>
            </div>
          </section>
        )}

        {hasGallery && (
          <section className="case-section case-wrap project-gallery" aria-label={labels.gallery}>
            <div className="case-section-head">
              <span className="case-num">{num('gallery')}</span>
              <h2>{labels.gallery}</h2>
            </div>
            <div className="case-section-body case-reveal">
              <ProjectImageCarousel
                images={project.images}
                isMobile={project.imageMobile}
                labels={{
                  prev: labels.galleryPrev, next: labels.galleryNext, goTo: labels.galleryGoTo,
                  open: labels.galleryOpen, close: labels.galleryClose, zoom: labels.galleryZoom,
                }}
              />
            </div>
          </section>
        )}

        {project.features?.length > 0 && (
          <section className="case-section case-wrap">
            <div className="case-section-head">
              <span className="case-num">{num('features')}</span>
              <h2>{labels.features}</h2>
            </div>
            <ol className="case-features case-section-body">
              {project.features.map((feature, i) => (
                <li key={feature} className="case-feature">
                  <span className="case-feature-num font-jp" aria-hidden="true">{kanjiNumber(i)}</span>
                  <span className="case-feature-text">{feature}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Fim do rolo: o próximo projeto em destaque; o anterior discreto ao lado */}
        <nav className="case-nav case-wrap" aria-label={labels.projectLabel}>
          {next && (
            <Link href={`/projects/${next.slug}`} className="case-next">
              <span className="case-next-label">
                {labels.nextProject} <ArrowRight size={18} aria-hidden="true" />
              </span>
              <span className="case-next-title"><KeepHyphenated>{next.title}</KeepHyphenated></span>
              <span className="case-next-kanji font-jp" aria-hidden="true">{kanjiNumber(next.number)}</span>
            </Link>
          )}
          {prev && (
            <Link href={`/projects/${prev.slug}`} className="case-prev hover-back">
              <ArrowLeft size={16} aria-hidden="true" /> {labels.prevProject}: {prev.title}
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}
