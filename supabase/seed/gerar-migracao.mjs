// Gera supabase/migrations/0013_conteudo_programas.sql a partir do catálogo e de videos.json.
//   node supabase/seed/gerar-migracao.mjs
// Idempotente: pode rodar a migração de novo sem duplicar nada.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existentes, novos, programas } from './catalogo.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const videos = JSON.parse(readFileSync(join(dir, 'videos.json'), 'utf8'));

// Todo exercício usado num programa precisa existir no catálogo, e todo exercício precisa de vídeo.
const nomes = new Set([...existentes.map((e) => e[0]), ...novos.map((e) => e[0])]);
const erros = [];
for (const p of programas) for (const [dia, linhas] of p.dias) for (const [nome] of linhas) if (!nomes.has(nome)) erros.push(`${p.nome} / ${dia}: "${nome}" não existe no catálogo`);
for (const n of nomes) if (!videos[n]) erros.push(`sem vídeo: ${n}`);
if (erros.length) {
  console.error(erros.join('\n'));
  process.exit(1);
}

const mapaVideos = Object.fromEntries([...nomes].map((n) => [n, videos[n].id]));
const jsonNovos = novos.map(([nome, cat, grupo, dica]) => [nome, cat, grupo, dica]);
const jsonProgramas = programas.map((p) => ({
  m: p.modalidade,
  n: p.nome,
  v: p.nivel,
  s: p.semanas || '',
  d: p.descricao || '',
  dias: p.dias.map(([nome, linhas]) => [nome, linhas.map(([ex, n, reps]) => [ex, n, reps])]),
}));

const sql = `-- Conteúdo ampliado: mais exercícios, vídeos de execução (YouTube) e programas
-- com vários dias (A/B/C...). Idempotente. Gerado por supabase/seed/gerar-migracao.mjs.

-- 1) Exercícios novos (compartilhados com todos os treinadores)
insert into exercicios (treinador_id, compartilhado, nome, categoria, grupo_muscular, explicacao)
select null, true, x->>0, x->>1, x->>2, x->>3
from jsonb_array_elements($j$${JSON.stringify(jsonNovos)}$j$::jsonb) x
where not exists (select 1 from exercicios e where e.compartilhado and e.nome = x->>0);

-- 2) Vídeo de execução de cada exercício compartilhado (só onde ainda não há link)
update exercicios e
set video_url = 'https://www.youtube.com/watch?v=' || v.value
from jsonb_each_text($j$${JSON.stringify(mapaVideos)}$j$::jsonb) v
where e.compartilhado and e.nome = v.key and e.video_url is null;

-- 3) Programas e treinos prontos
with src as (
  select p from jsonb_array_elements($j$${JSON.stringify(jsonProgramas)}$j$::jsonb) p
), linhas as (
  select src.p, di.ord as dord, di.dia, ex.o as eord, ex.e,
    to_jsonb(array_fill(jsonb_build_object('reps', (ex.e->>2)::int, 'carga', null, 'feita', false), array[(ex.e->>1)::int])) as series
  from src, jsonb_array_elements(src.p->'dias') with ordinality di(dia, ord), jsonb_array_elements(di.dia->1) with ordinality ex(e, o)
), por_dia as (
  select p, dord, dia->>0 as dnome, jsonb_agg(jsonb_build_object('nome', e->>0, 'series', series) order by eord) as exs
  from linhas group by p, dord, dia->>0
), montado as (
  select p, jsonb_agg(jsonb_build_object('id', 'd' || (dord - 1), 'nome', dnome, 'exercicios', exs) order by dord) as dias
  from por_dia group by p
)
insert into treinos_templates (treinador_id, compartilhado, modalidade, nome, nivel, semanas, descricao, dias, exercicios)
select null, true, p->>'m', p->>'n', p->>'v', nullif(p->>'s', '')::smallint, nullif(p->>'d', ''), dias, dias->0->'exercicios'
from montado
where not exists (select 1 from treinos_templates t where t.compartilhado and t.nome = p->>'n');
`;

writeFileSync(join(dir, '..', 'migrations', '0013_conteudo_programas.sql'), sql);
console.log(`ok: ${novos.length} exercícios novos, ${Object.keys(mapaVideos).length} vídeos, ${programas.length} programas/treinos, ${(sql.length / 1024).toFixed(1)} KB`);
