import React, { useRef, useState } from "react";

// Gráficos do app, todos com o mesmo jeito de ler: o rótulo fica DENTRO do gráfico (eixos, valores, nome de cada série) e a
// leitura do ponto tocado aparece numa etiqueta sobre ele ("o que é isso, quando, quanto"). Toque, arraste ou use as setas.
// Entram animados (a linha se desenha e as colunas crescem; sem animação para quem pede menos movimento).
// Quem usa passa os dados; nada aqui calcula regra: só desenha, formata e dá a leitura.

export const numeroBr = (n, casas = 1) => {
  const v = Math.round(Number(n) * 10 ** casas) / 10 ** casas;
  return Number.isFinite(v) ? String(v).replace(".", ",") : "—";
};
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

// Ponto ativo: por toque/arraste (posição horizontal dentro do gráfico) e pelas setas. `colunas` = true quando cada dado ocupa uma faixa.
function useAtivo(n, colunas, inicial = null) {
  const [escolhido, setEscolhido] = useState(null);
  const ref = useRef(null);
  const ativo = n ? limitar(escolhido ?? inicial ?? n - 1, 0, n - 1) : 0;
  const daPosicao = (e) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !r.width || !n) return;
    const f = limitar((e.clientX - r.left) / r.width, 0, 1);
    setEscolhido(colunas ? Math.min(n - 1, Math.floor(f * n)) : Math.round(f * (n - 1)));
  };
  const props = {
    ref,
    tabIndex: 0,
    onPointerDown: daPosicao,
    onPointerMove: (e) => (e.pointerType === "mouse" || e.buttons ? daPosicao(e) : null),
    onKeyDown: (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setEscolhido(limitar(ativo - 1, 0, n - 1)); }
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setEscolhido(limitar(ativo + 1, 0, n - 1)); }
      if (e.key === "Home") { e.preventDefault(); setEscolhido(0); }
      if (e.key === "End") { e.preventDefault(); setEscolhido(n - 1); }
    },
    style: { touchAction: "pan-y" },
  };
  return [ativo, props];
}

// Etiqueta da leitura: título (quando/o quê) e uma linha por série, cada uma com a cor e o nome da série. Segue o ponto.
function Etiqueta({ x, titulo, linhas, nota }) {
  const deslocar = x < 0.22 ? "0%" : x > 0.78 ? "-100%" : "-50%";
  return (
    <div className="absolute top-0 z-10 pointer-events-none" style={{ left: `${x * 100}%`, transform: `translateX(${deslocar})` }} data-testid="grafico-leitura">
      <div className="rounded-controle bg-superficie-2 border border-linha px-2.5 py-1.5 w-max min-w-[96px] max-w-[230px]">
        <div className="text-legenda font-extrabold leading-tight">{titulo}</div>
        {linhas.map((l, i) => (
          <div key={i} className="flex items-center gap-1.5 text-legenda leading-snug mt-0.5">
            {l.cor && <i className="w-2.5 h-2.5 rounded-segmento flex-shrink-0" style={{ background: l.cor }} aria-hidden="true" />}
            <span className="text-texto-2">{l.rotulo}</span>
            <b className="ml-auto pl-2 whitespace-nowrap">{l.valor}</b>
          </div>
        ))}
        {nota && <div className="text-legenda leading-snug mt-1 text-texto-2">{nota}</div>}
      </div>
    </div>
  );
}

// Leitura em faixa (colunas): título e uma pastilha por série, na largura toda, logo acima do gráfico. Não cobre nenhuma coluna.
function Leitura({ titulo, linhas, nota }) {
  return (
    <div className="rounded-controle bg-superficie-2 px-3 py-2 mb-2 min-h-[44px]" data-testid="grafico-leitura" aria-hidden="true">
      <div className="text-apoio font-extrabold leading-tight">{titulo}</div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
        {linhas.map((l, i) => (
          <span key={i} className="inline-flex items-center gap-1.5 text-legenda leading-snug">
            {l.cor && <i className="w-2.5 h-2.5 rounded-segmento flex-shrink-0" style={{ background: l.cor }} />}
            <span className="text-texto-2">{l.rotulo}</span>
            <b>{l.valor}</b>
          </span>
        ))}
      </div>
      {nota && <div className="text-legenda leading-snug mt-0.5 text-texto-2">{nota}</div>}
    </div>
  );
}

const ALTURA_ETIQUETA = 68;

// Linha ao longo do tempo. `pontos`: [{ x: "17/12", y: 66.8, t?: milissegundos, projetado?: true }] do mais antigo ao mais novo.
// Com `t` em todos, o espaço entre os pontos acompanha o tempo. `meta`: { valor, rotulo } desenha a linha da meta.
// `melhorQuando` ("baixo" | "alto") dá a cor da variação; `serie` é o nome da série ("Peso"); `unidade` vai junto do valor.
// `formatar` (opcional) troca o texto de todo valor do gráfico (ex.: segundos por km viram "5:30"); sem ele, número + unidade.
export function GraficoLinha({ pontos, serie, unidade = "", melhorQuando = "baixo", meta = null, altura = 110, casas = 1, descricao, formatar = null }) {
  const fmt = (v) => (formatar ? formatar(v) : `${numeroBr(v, casas)}${unidade}`);
  const todos = (pontos || []).filter((p) => Number.isFinite(Number(p.y)));
  const reais = todos.filter((p) => !p.projetado);
  const [ativo, props] = useAtivo(todos.length, false, Math.max(0, reais.length - 1)); // abre no último registro de verdade, não na previsão
  if (reais.length < 2) return null;
  const W = 300;
  const GUTTER = 34;
  const TOPO = 8;
  const BASE = altura - 20;
  const comTempo = todos.every((p) => Number.isFinite(p.t));
  const t0 = comTempo ? todos[0].t : 0;
  const tN = comTempo ? Math.max(todos[todos.length - 1].t - t0, 1) : 1;
  const X = (p, i) => GUTTER + ((comTempo ? (p.t - t0) / tN : i / (todos.length - 1)) * (W - GUTTER - 8));
  const ys = [...todos.map((p) => Number(p.y)), ...(meta ? [Number(meta.valor)] : [])];
  const mn = Math.min(...ys);
  const mx = Math.max(...ys);
  const folga = (mx - mn || 1) * 0.1;
  const Y = (v) => BASE - ((Number(v) - (mn - folga)) / (mx - mn + 2 * folga)) * (BASE - TOPO);
  const caminho = (lista) => lista.map((p, i) => `${i ? "L" : "M"}${X(p, todos.indexOf(p)).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(" ");
  const real = caminho(reais);
  const proj = todos.filter((p, i) => p.projetado || i === reais.length - 1);
  const primeiro = reais[0];
  const ultimo = reais[reais.length - 1];
  const delta = Number(ultimo.y) - Number(primeiro.y);
  const melhorou = delta === 0 ? null : melhorQuando === "baixo" ? delta < 0 : delta > 0;
  const cor = melhorou === false ? "rgb(var(--cor-erro))" : "rgb(var(--cor-marca))";
  const sel = todos[ativo];
  const anterior = ativo > 0 ? todos[ativo - 1] : null;
  const dif = anterior ? Number(sel.y) - Number(anterior.y) : null;
  const xSel = X(sel, ativo);
  const linhas = [{ cor, rotulo: serie || "Valor", valor: fmt(sel.y) }];
  if (dif != null && Math.abs(dif) >= 10 ** -casas / 2) linhas.push({ rotulo: "Variação", valor: `${dif > 0 ? "+" : "−"}${fmt(Math.abs(dif))}` });
  const ticks = meta ? [mx] : [mn, mx]; // no máximo 2 linhas-guia (a meta conta como uma)
  const rotulo = descricao || `${serie || "Gráfico"}: de ${fmt(primeiro.y)} para ${fmt(ultimo.y)}, em ${reais.length} registros. Toque ou use as setas para ver cada ponto.`;
  return (
    <div className="relative select-none" {...props} role="group" aria-label={rotulo} data-testid="grafico-linha">
      <div style={{ height: ALTURA_ETIQUETA }} aria-hidden="true" />
      <Etiqueta x={limitar((xSel / W), 0, 1)} titulo={sel.projetado ? `${sel.x} · previsão` : sel.x} linhas={linhas} />
      <svg viewBox={`0 0 ${W} ${altura}`} className="w-full block overflow-visible" role="img" aria-label={rotulo}>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={GUTTER} x2={W - 8} y1={Y(v)} y2={Y(v)} stroke="rgb(var(--cor-linha))" strokeWidth="1" />
            <text x={GUTTER - 4} y={Y(v) + 4} textAnchor="end" fontSize="11" fill="rgb(var(--cor-texto-2))">{formatar ? formatar(v) : numeroBr(v, casas)}</text>
          </g>
        ))}
        {meta && Number.isFinite(Number(meta.valor)) && (
          <g>
            <line x1={GUTTER} x2={W - 8} y1={Y(meta.valor)} y2={Y(meta.valor)} stroke="rgb(var(--cor-sucesso-texto))" strokeDasharray="3 4" strokeWidth="1.5" />
            <text x={W - 8} y={Y(meta.valor) - 4} textAnchor="end" fontSize="11" fontWeight="700" fill="rgb(var(--cor-sucesso-texto))">{meta.rotulo || `Meta ${numeroBr(meta.valor, casas)}${unidade}`}</text>
          </g>
        )}
        <line x1={xSel} x2={xSel} y1={TOPO} y2={BASE} stroke="rgb(var(--cor-texto-2))" strokeWidth="1" strokeDasharray="2 3" />
        <path d={real} pathLength="1" className="graf-linha" fill="none" stroke={cor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {proj.length > 1 && todos.some((p) => p.projetado) && <path d={caminho(proj)} fill="none" stroke={cor} strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" opacity="0.85" />}
        {todos.map((p, i) => (todos.length <= 16 || i === ativo ? <circle key={i} className="graf-ponto" cx={X(p, i)} cy={Y(p.y)} r={i === ativo ? 5 : 2.5} fill={i === ativo ? cor : "rgb(var(--cor-fundo))"} stroke={cor} strokeWidth="2" /> : null))}
        <text x={GUTTER} y={altura - 4} fontSize="11" fill="rgb(var(--cor-texto-2))">{todos[0].x}</text>
        <text x={W - 8} y={altura - 4} textAnchor="end" fontSize="11" fill="rgb(var(--cor-texto-2))">{todos[todos.length - 1].x}</text>
      </svg>
      <span className="sr-only" aria-live="polite">{`${sel.x}: ${fmt(sel.y)}`}</span>
    </div>
  );
}

// Colunas (ou grupos de colunas). `colunas`: [{ id, rotulo, itens: [{ rotulo, valor, cor }], destaque?, nota? }].
// `max`: valor do topo (por padrão o maior dado); `ticks`: valores das linhas de grade; `unidade` e `casas` formatam o número.
// Com uma coluna por dado, o valor aparece em cima de cada barra; a coluna tocada ganha a etiqueta com o nome de cada série.
export function GraficoBarras({ colunas, max, ticks, unidade = "", casas = 0, altura = 96, descricao, tituloLeitura = (c) => c.rotuloLongo || c.rotulo, mostrarValores, inicial = null, legenda = true, formatar = null, formatarEixo = null }) {
  const cols = colunas || [];
  const fmt = (v) => (formatar ? formatar(v) : `${numeroBr(v, casas)}${unidade}`);
  const [ativo, props] = useAtivo(cols.length, true, inicial);
  const maior = max ?? Math.max(0, ...cols.flatMap((c) => c.itens.map((i) => Number(i.valor) || 0)));
  if (!cols.length || !(maior > 0)) return null;
  const linhasGrade = (ticks || [maior]).slice(-2); // no máximo 2 linhas-guia
  const unico = cols.every((c) => c.itens.length === 1);
  const comValores = mostrarValores ?? (unico && cols.length <= 14);
  const sel = cols[ativo];
  const rotulo = descricao || `Gráfico de colunas. ${cols.map((c) => `${c.rotuloLongo || c.rotulo}: ${c.itens.map((i) => `${i.rotulo} ${fmt(i.valor)}`).join(", ")}`).join("; ")}. Toque ou use as setas para ver cada coluna.`;
  return (
    <div className="relative select-none" {...props} role="group" aria-label={rotulo} data-testid="grafico-barras">
      <Leitura
        titulo={tituloLeitura(sel)}
        linhas={sel.itens.map((i) => ({ cor: sel.itens.length > 1 || i.cor ? i.cor : null, rotulo: i.rotulo, valor: i.valor == null ? "—" : `${fmt(i.valor)}` }))}
        nota={sel.nota}
      />
      <div className="relative flex" style={{ height: altura + 18, paddingLeft: 30 }}>
        <div className="absolute inset-y-0 left-0 right-0" style={{ bottom: 18 }} aria-hidden="true">
          {linhasGrade.map((v) => (
            <div key={v} className="absolute left-0 right-0 border-t border-linha" style={{ bottom: `${(v / maior) * 100}%` }}>
              <span className="absolute left-0 -translate-y-1/2 text-selo leading-none text-texto-2 bg-fundo pr-1">{(formatarEixo || formatar) ? (formatarEixo || formatar)(v) : numeroBr(v, casas)}</span>
            </div>
          ))}
        </div>
        {cols.map((c, ci) => (
          <div key={c.id ?? ci} className="relative flex-1 flex flex-col justify-end" aria-hidden="true">
            <div className={`absolute inset-x-0.5 rounded-selo transition-colors ${ci === ativo ? "bg-texto/[0.07]" : ""}`} style={{ top: 0, bottom: 0 }} />
            <div className="relative flex items-end justify-center gap-[3px]" style={{ height: altura }}>
              {c.itens.map((i, ii) => {
                const v = Number(i.valor) || 0;
                return (
                  <div key={ii} className="flex-1 max-w-[22px] flex flex-col items-center justify-end h-full">
                    {comValores && v > 0 && <span className="text-selo font-bold leading-none mb-0.5 text-texto">{formatar ? formatar(v) : numeroBr(v, casas)}</span>}
                    <i className="graf-barra block w-full rounded-t-segmento" style={{ height: `${v > 0 ? Math.max(4, (v / maior) * 100) : 0}%`, background: i.cor || "rgb(var(--cor-marca))", "--i": ci }} />
                  </div>
                );
              })}
            </div>
            <div className={`text-center text-selo font-extrabold leading-none pt-1.5 ${c.destaque ? "text-marca-texto" : "text-texto-2"}`} style={{ height: 18 }}>{c.rotulo}{c.marca && <i className="inline-block w-1.5 h-1.5 rounded-full bg-erro-fill ml-0.5 align-middle" />}</div>
          </div>
        ))}
      </div>
      {!unico && legenda && (
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1" aria-hidden="true" data-testid="grafico-legenda">
          {cols[0].itens.map((i) => (
            <span key={i.rotulo} className="inline-flex items-center gap-1.5 text-legenda text-texto-2">
              <i className="w-2.5 h-2.5 rounded-segmento" style={{ background: i.cor || "rgb(var(--cor-marca))" }} />{i.rotulo}
            </span>
          ))}
        </div>
      )}
      <span className="sr-only" aria-live="polite">{`${tituloLeitura(sel)}: ${sel.itens.map((i) => `${i.rotulo} ${fmt(i.valor)}`).join(", ")}`}</span>
    </div>
  );
}
