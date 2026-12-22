import { describe, it, expect } from 'vitest';
import { cameraT, cameraMapParams } from '../../src/lib/journey/cameraMap';

describe('cameraT', () => {
  const params = { crossAt: 0.1, toriiT: 0.2 };

  it('começo e fim do caminho não mudam', () => {
    expect(cameraT(0, params)).toBe(0);
    expect(cameraT(1, params)).toBe(1);
  });

  it('chega ao torii exatamente no momento da travessia', () => {
    expect(cameraT(0.1, params)).toBeCloseTo(0.2, 6);
    expect(cameraT(0.05, params)).toBeCloseTo(0.1, 6);
  });

  it('depois da travessia percorre o resto linearmente', () => {
    expect(cameraT(0.55, params)).toBeCloseTo(0.6, 6);
  });

  it('é monotônica e limita fora da faixa', () => {
    let last = -1;
    for (let p = 0; p <= 1.0001; p += 0.01) {
      const t = cameraT(p, params);
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
    expect(cameraT(-1, params)).toBe(0);
    expect(cameraT(2, params)).toBe(1);
  });
});

describe('cameraT com a clareira do Stack', () => {
  const params = { crossAt: 0.1, toriiT: 0.2, gardenAt: 0.5, gardenT: 0.3 };

  it('chega à clareira quando o Stack entra, sem mexer no torii nem no fim do caminho', () => {
    expect(cameraT(0.1, params)).toBeCloseTo(0.2, 6);
    expect(cameraT(0.3, params)).toBeCloseTo(0.25, 6);
    expect(cameraT(0.5, params)).toBeCloseTo(0.3, 6);
    expect(cameraT(0.75, params)).toBeCloseTo(0.65, 6);
    expect(cameraT(1, params)).toBeCloseTo(1, 6);
  });

  it('nunca anda para trás', () => {
    for (let p = 0.01; p <= 1; p += 0.01) expect(cameraT(p, params)).toBeGreaterThan(cameraT(p - 0.01, params));
  });
});

describe('cameraMapParams', () => {
  it('travessia dentro da faixa do "Sobre" e portão a uma distância fixa', () => {
    const p = cameraMapParams([0.1, 0.3], 120, { toriiDistance: 18, anchor: 0.35, gardenAt: 0.45, gardenDistance: 30 });
    expect(p.crossAt).toBeCloseTo(0.17, 6);
    expect(p.toriiT).toBeCloseTo(0.15, 6);
    expect(p.gardenAt).toBe(0.45);
    expect(p.gardenT).toBeCloseTo(0.25, 6);
  });
});
