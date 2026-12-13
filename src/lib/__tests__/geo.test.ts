import { BAIRROS_LOCAIS } from '../bairros';
import { bairroNoPonto, ROTULOS_BAIRROS } from '../geo';

describe('bairros no mapa', () => {
  it('tem 39 bairros com slug único', () => {
    expect(BAIRROS_LOCAIS).toHaveLength(39);
    expect(new Set(BAIRROS_LOCAIS.map((b) => b.slug)).size).toBe(39);
  });

  it('acha o bairro pelo ponto (praia de Trindade)', () => {
    const id = bairroNoPonto(-44.7257, -23.3507);
    expect(BAIRROS_LOCAIS.find((b) => b.id === id)?.slug).toBe('trindade');
  });

  it('fora de Paraty não acha bairro', () => {
    expect(bairroNoPonto(-43.2, -22.9)).toBeNull(); // Rio de Janeiro
  });

  it('o nome de cada bairro fica dentro do próprio bairro', () => {
    for (const f of ROTULOS_BAIRROS.features) {
      const [lon, lat] = (f.geometry as GeoJSON.Point).coordinates;
      expect({ nome: f.properties?.nome, id: bairroNoPonto(lon, lat) }).toEqual({ nome: f.properties?.nome, id: f.properties?.id });
    }
  });
});
