import Image from 'next/image';
import { Lock } from 'lucide-react';

const host = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
};

// Barra de janela do navegador (com o endereço do site no ar, quando há um)
function BrowserBar({ address }) {
  return (
    <div className="case-cover-bar" aria-hidden="true">
      <span className="case-cover-dots"><i /><i /><i /></span>
      {address ? <span className="case-cover-address">{address}</span> : null}
    </div>
  );
}

export function hasCover(project) {
  return project.endpoints?.length > 0 || project.images?.length > 0;
}

// Capa do estudo de caso, no topo ao lado do título: o produto aparece na primeira tela. Print ou
// vídeo numa janela de navegador, telas de celular lado a lado ou, nas APIs sem tela, as rotas
export default function ProjectCover({ project, labels }) {
  if (project.endpoints?.length) {
    return (
      <figure className="case-cover is-api">
        <div className="case-cover-window">
          <BrowserBar address={labels.apiTitle} />
          <ul className="case-cover-routes">
            {project.endpoints.map(({ method, path, auth }) => (
              <li key={`${method} ${path}`}>
                <span className={`case-cover-method is-${method.toLowerCase()}`}>{method}</span>
                <code>{path}</code>
                {auth ? (
                  <span className="case-cover-auth" title={labels.apiAuth}>
                    <Lock size={13} aria-hidden="true" />
                    <span className="sr-only">{labels.apiAuth}</span>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </figure>
    );
  }

  if (!project.images?.length) return null;

  if (project.imageMobile) {
    return (
      <figure className="case-cover is-phones">
        {project.images.slice(0, 3).map((img, i) => (
          <span key={img.src} className="case-cover-phone">
            <Image src={img.src} alt={img.alt} fill sizes="(max-width: 768px) 30vw, 260px" priority={i === 0} />
          </span>
        ))}
      </figure>
    );
  }

  const cover = project.images[0];
  return (
    <figure className="case-cover is-site">
      <div className="case-cover-window">
        <BrowserBar address={host(project.deployLink)} />
        <div className="case-cover-shot">
          {project.video ? (
            <video
              className="case-cover-video"
              src={project.video.src}
              poster={cover.src}
              muted
              loop
              playsInline
              autoPlay
              preload="metadata"
              aria-label={cover.alt}
            />
          ) : (
            <Image src={cover.src} alt={cover.alt} fill sizes="(max-width: 1100px) 92vw, 640px" priority />
          )}
        </div>
      </div>
    </figure>
  );
}
