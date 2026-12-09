'use client';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { journeyStore, useJourney } from '../../store/journey';
import { QUALITY_SETTINGS } from '../../lib/journey/quality';
import { CAMERA_PATH } from './config';
import World from './World';
import { HalfRateFrames, useSceneIdle } from './idleFrames';
import { setOffscreenWarmup } from './warmup';
import { setLiteNoise } from './glsl';
import LiteTuner, { LiteLoop, LITE_DPR } from './LiteTuner';
// Pós-processamento só é baixado quando a qualidade pede (médio: gradação; alto: + bloom e raios)
const Effects = lazy(() => import('./Effects'));
import { trackPointer } from '../../lib/pointer';
import { retroDpr } from '../../lib/retro';
import PhotoShot from './PhotoShot';

// FPS abaixo de 45 durante a amostra (~2,5s) rebaixa a qualidade; perto da taxa da tela, sobe a
// resolução de volta (só usada no mínimo, ver gpuScale)
const FPS_BOUNDS = (refresh) => [45, Math.max(50, refresh - 4)];
// GPU fraca já no mínimo e ainda abaixo de 45 fps: a resolução desce em degraus até este piso
const GPU_SCALE = { min: 0.7, step: 0.1 };
// Só mede depois que a cena assentou: no começo a compilação de shaders e o download
// dos chunks derrubam o FPS e rebaixariam a qualidade (sumindo o bloom) sem motivo
const MONITOR_WARMUP_MS = 4000;

export default function Canvas3D() {
  const quality = useJourney((s) => s.quality);
  const route = useJourney((s) => s.route);
  const loaderDone = useJourney((s) => s.loaderDone);
  // Uma camada cobre a tela inteira (o domínio do 無量空処): a cena para de desenhar
  const covered = useJourney((s) => s.covered);
  // Sem GPU (WebGL na CPU): cena leve. Só o cenário, sem nada se mexendo sozinho, desenhado quando a
  // câmera anda, com shaders mais baratos e a resolução medida (ver LiteTuner)
  const lite = useJourney((s) => s.lite);
  setLiteNoise(lite);
  // ファミコン: a cena desenhada com poucos pixels (o CSS amplia sem suavizar). 写真: no modo
  // foto a cena desenha sempre, para a câmera livre responder na hora
  const retro = useJourney((s) => s.retro);
  const photo = useJourney((s) => s.photo);
  // 花火: durante o festival a cena desenha sempre (os fogos não podem engasgar)
  const festival = useJourney((s) => s.festival);
  const [liteDpr, setLiteDpr] = useState(LITE_DPR.start);
  const [gpuScale, setGpuScale] = useState(1);
  const onDecline = useCallback(() => {
    if (journeyStore.getState().quality !== 'low') journeyStore.getState().downgradeQuality();
    else setGpuScale((s) => Math.max(GPU_SCALE.min, +(s - GPU_SCALE.step).toFixed(2)));
  }, []);
  const onIncline = useCallback(() => setGpuScale((s) => Math.min(1, +(s + GPU_SCALE.step).toFixed(2))), []);
  const [hidden, setHidden] = useState(false);
  const [warmedUp, setWarmedUp] = useState(false);

  useEffect(() => {
    if (!loaderDone) return undefined;
    const id = setTimeout(() => setWarmedUp(true), MONITOR_WARMUP_MS);
    return () => clearTimeout(id);
  }, [loaderDone]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => trackPointer(), []);
  // Placa fraca (nível mínimo): a página também alivia a GPU (sem desfoque de fundo, ver globals.css)
  useEffect(() => {
    document.documentElement.classList.toggle('q-low', quality === 'low');
    return () => document.documentElement.classList.remove('q-low');
  }, [quality]);
  // O código da cena chegou e ela começou a montar (o ensō decide por isto se ainda espera)
  useEffect(() => { journeyStore.setState({ sceneMounted: true }); }, []);

  const settings = lite ? { dpr: liteDpr, antialias: false, postprocessing: false } : QUALITY_SETTINGS[quality];
  // O aquecimento dos shaders compila também a variação usada pelo pós-processamento (ver warmup)
  setOffscreenWarmup(Boolean(settings.grade || settings.postprocessing));
  // Antialias só existe na criação do contexto: trocar de nível com ele recria o canvas
  const contextKey = settings.antialias ? 'aa' : 'plain';

  // Nenhum quadro antes da cena montar e os shaders compilarem (ver World e ShaderWarmup); um contexto novo recompila
  const [compiledKey, setCompiledKey] = useState(null);
  const onCompiled = useCallback(() => {
    performance.mark('scene-ready');
    setCompiledKey(contextKey);
    journeyStore.getState().setSceneReady();
  }, [contextKey]);

  // Parada (sem interação há 2s): "demand" a 30 fps em vez de 60 (ver idleFrames)
  const idle = useSceneIdle();
  const halfRate = idle && route !== 'frozen';
  // Cena leve: frameloop "never", quem desenha é o LiteLoop
  const frameloop = lite || hidden || covered || compiledKey !== contextKey ? 'never' : photo || festival ? 'always' : route === 'frozen' || halfRate ? 'demand' : 'always';

  return (
    <Canvas
      key={contextKey}
      flat
      onCreated={(state) => {
        // Em produção o three não confere o log de cada shader: essa conferência obriga a esperar a
        // compilação na hora (e era parte da travada ao rolar rápido)
        state.gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production';
        // ?perf na URL: expõe o renderer para medir programas, draw calls e triângulos
        if (new URLSearchParams(window.location.search).has('perf')) window.__r3f = state;
      }}
      dpr={retro ? retroDpr(window.innerWidth) : quality === 'low' && !lite ? settings.dpr * gpuScale : settings.dpr}
      // Mede o tamanho pelo layout (offsetWidth/Height), não pelo retângulo visual: uma
      // transformação no contêiner (a lente do domínio puxando a cena) não redimensiona o
      // renderizador e o bloom a cada quadro
      resize={{ offsetSize: true }}
      frameloop={frameloop}
      camera={{ fov: 50, near: 0.1, far: 300, position: CAMERA_PATH[0] }}
      gl={{ antialias: settings.antialias, powerPreference: 'high-performance' }}
    >
      {/* Fora do frameloop "always" os frames chegam em rajadas e o FPS medido não vale */}
      {frameloop === 'always' && warmedUp && !lite ? (
        <PerformanceMonitor bounds={FPS_BOUNDS} onDecline={onDecline} onIncline={onIncline} />
      ) : null}
      <World onReady={onCompiled} />
      <PhotoShot />
      {halfRate && frameloop === 'demand' && !lite ? <HalfRateFrames /> : null}
      {lite && compiledKey === contextKey ? <LiteTuner onDpr={setLiteDpr} /> : null}
      {lite && compiledKey === contextKey && !hidden && !covered ? <LiteLoop onDpr={setLiteDpr} /> : null}
      {settings.grade || settings.postprocessing ? (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      ) : null}
    </Canvas>
  );
}
