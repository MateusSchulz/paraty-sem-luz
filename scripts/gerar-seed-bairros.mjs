// Gera a migration que carrega/atualiza os bairros no banco a partir de data/bairros.geojson.json.
// id = posição no arquivo (igual a src/lib/bairros.ts). Idempotente: rodar de novo atualiza nome, zona e limites.
// Uso: node scripts/gerar-seed-bairros.mjs > supabase/migrations/<timestamp>_bairros.sql
import { readFileSync } from 'node:fs';

const geo = JSON.parse(readFileSync(new URL('../data/bairros.geojson.json', import.meta.url), 'utf8'));
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;

const linhas = geo.features.map((f, i) => {
  const { slug, nome, zona } = f.properties;
  return `  (${i + 1}, ${q(slug)}, ${q(nome)}, ${q(zona)}, ` +
    `st_multi(st_setsrid(st_geomfromgeojson(${q(JSON.stringify(f.geometry))}), 4326)))`;
});

console.log(`-- Gerado por scripts/gerar-seed-bairros.mjs. Não editar à mão.
set search_path = paraty, public, extensions;
insert into paraty.bairros (id, slug, nome, zona, geom) values
${linhas.join(',\n')}
on conflict (id) do update
  set slug = excluded.slug, nome = excluded.nome, zona = excluded.zona, geom = excluded.geom;

select setval(pg_get_serial_sequence('paraty.bairros', 'id'), (select max(id) from paraty.bairros));`);
