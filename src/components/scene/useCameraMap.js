'use client';
import { useMemo } from 'react';
import { journeyStore, useJourney } from '../../store/journey';
import { cameraMapParams, cameraT } from '../../lib/journey/cameraMap';
import { createCameraCurve } from './cameraCurve';
import { GARDEN, TORII } from './config';

// Curva compartilhada (mesmo comprimento para todos)
const curve = createCameraCurve();
const curveLength = curve.getLength();

export function getCameraCurve() {
  return curve;
}

const paramsFor = (about = TORII.fallbackRange, stack = GARDEN.fallbackRange) => (
  cameraMapParams(about, curveLength, { ...TORII, gardenAt: stack[0], gardenDistance: GARDEN.distance })
);

// Parâmetros do mapa para o estado atual (uso em useFrame, sem re-render)
export function currentCameraMap({ sectionRanges } = journeyStore.getState()) {
  return paramsFor(sectionRanges.about, sectionRanges.stack);
}

// Hook para posicionar objetos: converte progresso em ponto da curva
export function useCameraMap() {
  const about = useJourney((s) => s.sectionRanges.about);
  const stack = useJourney((s) => s.sectionRanges.stack);
  return useMemo(() => {
    const params = paramsFor(about, stack);
    return { params, toCurve: (progress) => cameraT(progress, params) };
  }, [about, stack]);
}
