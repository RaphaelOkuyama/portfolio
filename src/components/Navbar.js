'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useRef } from 'react';
import { gsap, useGSAP } from '../lib/gsapCore';
import { Sun, Moon, Globe, Menu, X, Github, Linkedin, Mail } from 'lucide-react'; // Importei os ícones sociais
import { useSettings } from '../context/SettingsContext';
import { useJourney } from '../store/journey';
import Kamon from './Kamon';
import Sensu, { sensuStep } from './Sensu';
import QualityPicker from './QualityPicker';
import SoundToggle from './SoundToggle';
import PlayMenu from './play/PlayMenu';
import SectionChip from './journey/SectionChip';
import { RESUME, SOCIAL } from '../lib/site';

export default function Navbar() {
  const pathname = usePathname();
  const { toggleTheme, toggleLanguage, theme, language, currentData } = useSettings();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const links = [
    { name: currentData.nav.home, path: '/' },
    { name: currentData.nav.projects, path: '/projects' },
    { name: currentData.nav.certificates, path: '/certificates' },
    { name: currentData.nav.contact, path: '/#contato' },
  ];

  // Na home a marca acompanha a rolagem: Início no topo, Contato no fim e nenhum dos dois no meio
  // (ali quem diz onde se está é o trilho de seções)
  const spot = useJourney((s) => ({ hero: '/', contato: '/#contato' })[s.section]);
  const isCurrent = (path) => path === (pathname === '/' ? spot : pathname);

  const resume = RESUME[language] ?? RESUME.pt;

  // Menu mobile: continua montado durante a animação de saída
  const [isMenuMounted, setIsMenuMounted] = useState(false);
  const menuRef = useRef(null);
  const navRef = useRef(null);

  // Tamanho da tela no momento de abrir: o leque é desenhado para ela
  const [fan, setFan] = useState({ width: 390, height: 844 });
  const toggleMenu = () => {
    if (!isMobileMenuOpen) {
      setFan({ width: window.innerWidth, height: window.innerHeight });
      setIsMenuMounted(true);
    }
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  // 扇子: o menu abre como um leque. As lâminas se desdobram a partir da borda direita até
  // cobrir a tela e só então os links aparecem; ao fechar, o leque se dobra de volta
  useGSAP(() => {
    if (!isMenuMounted || !menuRef.current) return;
    const blades = menuRef.current.querySelectorAll('.sensu-blade');
    const content = menuRef.current.querySelector('.mobile-menu-content');
    const folded = (i) => -i * sensuStep;
    const origin = `${fan.width} 0`;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isMobileMenuOpen) {
      if (reduced) return;
      gsap.timeline()
        .fromTo(blades, { rotation: folded, svgOrigin: origin }, { rotation: 0, svgOrigin: origin, duration: 0.6, ease: 'power3.out', stagger: 0.025 })
        .fromTo(content, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, '-=0.25');
    } else {
      const done = () => setIsMenuMounted(false);
      if (reduced) return done();
      gsap.timeline({ onComplete: done })
        .to(content, { opacity: 0, duration: 0.1, ease: 'none' })
        // 250 ms no total: fechar é mais rápido que abrir
        .to(blades, { rotation: folded, svgOrigin: origin, duration: 0.19, ease: 'power3.out', stagger: { amount: 0.06, from: 'end' } }, 0);
    }
    return undefined;
  }, { dependencies: [isMobileMenuOpen, isMenuMounted] });

  const themeLabel = language === 'pt' ? 'Alternar dia/noite' : 'Toggle day/night';
  const languageLabel = language === 'pt' ? 'Mudar idioma para inglês' : 'Switch language to Portuguese';

  // Ícone do toggle 昼/夜 gira e entra ao trocar de tema
  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      '.theme-icon',
      { rotate: -90, scale: 0.6, opacity: 0 },
      { rotate: 0, scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)' },
    );
  }, { scope: navRef, dependencies: [theme], revertOnUpdate: true });

  return (
    <div ref={navRef} style={{ display: 'contents' }}>
      <nav className="site-nav" style={{ position: 'fixed', top: 0, width: '100%', zIndex: 50, padding: '20px 0', backdropFilter: 'blur(10px)', borderBottom: '1px solid var(--border)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          
          <Link href="/" className="nav-brand" onClick={() => setIsMobileMenuOpen(false)} style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text-primary)', zIndex: 51 }}>
            <Kamon size={28} className="nav-kamon" />
            Raphael Okuyama
          </Link>

          {/* Home no tablet/celular: a seção atual ao lado do nome (o trilho lateral só no desktop) */}
          {pathname === '/' && <SectionChip />}

          {/* Onde os bichinhos andam no computador (ver play/Pets), no vão entre o nome e o menu */}
          <div className="nav-pets" data-pets-slot="" />

          {/* DESKTOP MENU */}
          <div className="desktop-menu" style={{ alignItems: 'center', gap: '30px' }}>
            <div style={{ display: 'flex', gap: '20px' }}>
              {links.map((link) => (
                <Link key={link.path} href={link.path} style={{ position: 'relative', color: isCurrent(link.path) ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                  {link.name}
                  {isCurrent(link.path) && (
                    <div className="nav-underline" style={{ position: 'absolute', bottom: '-5px', left: 0, width: '100%', height: '2px', background: 'var(--accent)' }} />
                  )}
                </Link>
              ))}
              <a href={resume.href} download={resume.filename} style={{ color: 'var(--text-secondary)' }}>{currentData.nav.resume}</a>
            </div>
            <div className="nav-tools">
              <button onClick={toggleLanguage} style={btnStyle} aria-label={languageLabel} title={languageLabel}><Globe size={20} /><span style={{fontSize: '0.8rem', fontWeight: 'bold'}}>{language.toUpperCase()}</span></button>
              {/* Só aparece com o som ligado: desligar fica a um clique (ligar é no painel de ajustes) */}
              <SoundToggle />
              <PlayMenu />
              <button onClick={toggleTheme} style={btnStyle} aria-label={themeLabel} title={themeLabel}><span className="theme-icon" style={{ display: 'inline-flex' }}>{theme === 'night' ? <Sun size={20} /> : <Moon size={20} />}</span></button>
            </div>
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            className="mobile-menu-btn"
            onClick={toggleMenu}
            aria-label={isMobileMenuOpen ? (language === 'pt' ? 'Fechar menu' : 'Close menu') : (language === 'pt' ? 'Abrir menu' : 'Open menu')}
            aria-expanded={isMobileMenuOpen}
            style={{ background: 'none', border: 'none', color: 'var(--text-primary)', zIndex: 51 }}
          >
            {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </nav>

      {/* MOBILE MENU OVERLAY */}
      {isMenuMounted && (
          <div ref={menuRef} className="mobile-menu" data-mobile-menu="">
            <Sensu width={fan.width} height={fan.height} />
            <div className="mobile-menu-content">
            {/* Links e botões em dois grupos: em pé, um embaixo do outro; deitado, lado a lado */}
            <div className="mobile-menu-links">
            {links.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                onClick={toggleMenu}
                className="mobile-menu-link"
                style={{ color: isCurrent(link.path) ? 'var(--accent)' : 'var(--text-primary)' }}
              >
                {link.name}
              </Link>
            ))}
            <a href={resume.href} download={resume.filename} onClick={toggleMenu} className="mobile-menu-link">{currentData.nav.resume}</a>
            </div>

            <div className="mobile-menu-extras">
            {/* Redes e ajustes numa linha só (o leque cabe na tela sem rolar) */}
            <div className="mobile-menu-quick">
            <div className="mobile-menu-socials">
              <a href={SOCIAL.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="mobile-menu-social" style={{ color: 'var(--text-secondary)' }}>
                <Github size={24} aria-hidden="true" />
              </a>
              <a href={SOCIAL.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="mobile-menu-social" style={{ color: 'var(--text-secondary)' }}>
                <Linkedin size={24} aria-hidden="true" />
              </a>
              <a href={`mailto:${SOCIAL.email}`} aria-label="Email" className="mobile-menu-social" style={{ color: 'var(--text-secondary)' }}>
                <Mail size={24} aria-hidden="true" />
              </a>
            </div>

            <div className="mobile-menu-settings">
              <button onClick={toggleLanguage} style={btnStyle} aria-label={languageLabel}><Globe size={22} /> {language.toUpperCase()}</button>
              <button onClick={toggleTheme} style={btnStyle} aria-label={themeLabel}><span className="theme-icon" style={{ display: 'inline-flex' }}>{theme === 'night' ? <Sun size={22} /> : <Moon size={22} />}</span></button>
              <SoundToggle inline />
            </div>
            </div>
            {/* Gráficos, Famicom, foto e Pokémon: recolhidos, para o menu ser só o menu */}
            <details className="mobile-menu-more">
              <summary><span className="font-jp" lang="ja" aria-hidden="true">遊</span> {currentData.nav.extras}</summary>
              <QualityPicker />
              <PlayMenu inline onAction={toggleMenu} />
            </details>
            </div>
            </div>
          </div>
      )}
    </div>
  );
}

const btnStyle = { background: 'transparent', border: 'none', color: 'var(--text-primary)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' };

