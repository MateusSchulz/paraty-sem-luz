import 'maplibre-gl/dist/maplibre-gl.css';
import * as maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { ROTULOS_BAIRROS } from '@/lib/geo';
import { CENTRO_PARATY, CONTORNO_MUNICIPIO, ESTILO_MAPA, ESTILO_RESERVA, LAYOUT_ROTULOS, PAINT_ROTULOS } from '@/lib/mapa';

import type { MapaParatyProps } from './mapa-paraty.types';

// O Metro não resolve o worker do MapLibre (import.meta.url). Servimos os
// arquivos copiados de node_modules em public/maplibre (scripts/copiar-maplibre.mjs).
maplibregl.setWorkerUrl(`${process.env.EXPO_BASE_URL ?? ''}/maplibre/maplibre-gl-worker.mjs`);

export function MapaParaty({ bairros, selecionado, onSelecionar }: MapaParatyProps) {
  const container = useRef<HTMLDivElement | null>(null);
  const mapa = useRef<maplibregl.Map | null>(null);
  const pronto = useRef(false);
  const aoSelecionar = useRef(onSelecionar);
  aoSelecionar.current = onSelecionar;
  const ultimos = useRef({ bairros, selecionado });
  ultimos.current = { bairros, selecionado };

  useEffect(() => {
    if (!container.current) return;
    const map = new maplibregl.Map({
      container: container.current,
      style: ESTILO_MAPA,
      center: CENTRO_PARATY,
      zoom: 9.6,
      attributionControl: { compact: true },
    });
    mapa.current = map;
    // Sem internet para os tiles (comum durante falta de luz), mostra só os bairros.
    let usandoReserva = false;
    map.on('error', (e) => {
      const msg = String(e.error?.message ?? "");
      if (!usandoReserva && !pronto.current && /style|Failed to fetch|NetworkError/i.test(msg)) {
        usandoReserva = true;
        map.setStyle(ESTILO_RESERVA);
      }
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.on('load', () => {
      map.addSource('bairros', { type: 'geojson', data: ultimos.current.bairros });
      map.addLayer({
        id: 'bairros-fill', type: 'fill', source: 'bairros',
        paint: { 'fill-color': ['get', 'cor'], 'fill-opacity': 0.45 },
      });
      map.addLayer({
        id: 'bairros-borda', type: 'line', source: 'bairros',
        paint: { 'line-color': '#ffffff', 'line-width': 1 },
      });
      map.addLayer({
        id: 'bairros-selecionado', type: 'line', source: 'bairros',
        filter: ['==', ['get', 'id'], ultimos.current.selecionado ?? -1],
        paint: { 'line-color': '#1F3A5F', 'line-width': 3 },
      });
      map.addSource('municipio', { type: 'geojson', data: CONTORNO_MUNICIPIO });
      map.addLayer({
        id: 'municipio-contorno', type: 'line', source: 'municipio',
        paint: { 'line-color': '#1F3A5F', 'line-width': 1.5 },
      });
      map.addSource('rotulos', { type: 'geojson', data: ROTULOS_BAIRROS });
      map.addLayer({
        id: 'bairros-nome', type: 'symbol', source: 'rotulos',
        layout: LAYOUT_ROTULOS as unknown as maplibregl.SymbolLayerSpecification['layout'],
        paint: PAINT_ROTULOS,
      });
      map.on('click', 'bairros-fill', (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === 'number') aoSelecionar.current(id);
      });
      map.on('mouseenter', 'bairros-fill', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'bairros-fill', () => (map.getCanvas().style.cursor = ''));
      pronto.current = true;
    });
    return () => {
      pronto.current = false;
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapa.current;
    if (!map || !pronto.current) return;
    (map.getSource('bairros') as maplibregl.GeoJSONSource | undefined)?.setData(bairros);
  }, [bairros]);

  useEffect(() => {
    const map = mapa.current;
    if (!map || !pronto.current) return;
    map.setFilter('bairros-selecionado', ['==', ['get', 'id'], selecionado ?? -1]);
  }, [selecionado]);

  return (
    <View style={{ flex: 1 }}>
      <div ref={container} style={{ position: 'absolute', inset: 0 }} />
    </View>
  );
}
