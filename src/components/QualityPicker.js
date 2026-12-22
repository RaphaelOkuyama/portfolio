'use client';
import { useId } from 'react';
import { journeyStore, useJourney } from '../store/journey';
import { useSettings } from '../context/SettingsContext';
import { QUALITY_LEVELS, saveQuality } from '../lib/journey/quality';

const TEXT = {
  pt: {
    title: 'Gráficos',
    auto: 'Escolhido automaticamente para o seu aparelho. Mude se quiser: a escolha fica salva.',
    levels: {
      low: ['Mínimo', 'Leve, roda em qualquer aparelho'],
      medium: ['Médio', 'Mais árvores, partículas e nitidez'],
      high: ['Alto', 'Brilho das luzes e resolução máxima'],
    },
    locked: 'Sem aceleração de hardware, só o mínimo. Ative-a nas configurações do navegador para liberar o médio e o alto.',
  },
  en: {
    title: 'Graphics',
    auto: 'Picked automatically for your device. Change it if you like: your choice is saved.',
    levels: {
      low: ['Minimum', 'Light, runs on any device'],
      medium: ['Medium', 'More trees, particles and sharpness'],
      high: ['High', 'Glowing lights and full resolution'],
    },
    locked: 'No hardware acceleration, so minimum only. Turn it on in your browser settings to unlock medium and high.',
  },
};

// `locked`: sem GPU (cena leve) só o mínimo; médio e alto aparecem desabilitados, com o porquê
function Options({ t, quality, onPick, labelledBy, locked, auto }) {
  return (
    <>
      <div role="radiogroup" aria-labelledby={labelledBy} className="quality-options">
        {QUALITY_LEVELS.map((level) => {
          const [name, hint] = t.levels[level];
          const disabled = locked && level !== 'low';
          return (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={quality === level}
              className="quality-option"
              disabled={disabled}
              onClick={() => onPick(level)}
            >
              <span className="quality-option-name">{name}</span>
              <span className="quality-option-hint">{hint}</span>
            </button>
          );
        })}
      </div>
      {locked ? <p className="quality-locked">{t.locked}</p> : auto ? <p className="quality-auto">{t.auto}</p> : null}
    </>
  );
}

// 画質: a qualidade gráfica da cena. Começa no nível da placa de vídeo; a escolha fica salva no navegador.
// Fica dentro do menu do celular e do painel de ajustes da barra (ver play/PlayMenu)
export default function QualityPicker() {
  const { language } = useSettings();
  const t = TEXT[language] ?? TEXT.pt;
  // Sem GPU a cena é sempre a leve: o seletor mostra o mínimo e trava os outros
  const lite = useJourney((s) => s.lite);
  const stored = useJourney((s) => s.quality) ?? 'low';
  const quality = lite ? 'low' : stored;
  const auto = useJourney((s) => s.qualityAuto) && !lite;
  const id = useId();

  const pick = (level) => {
    journeyStore.getState().setQuality(level);
    saveQuality(window.localStorage, level);
  };

  return (
    <div className="quality is-inline">
      <p id={id} className="quality-title"><span className="font-jp" aria-hidden="true">画質</span> {t.title}</p>
      <Options t={t} quality={quality} onPick={pick} labelledBy={id} locked={lite} auto={auto} />
    </div>
  );
}
