import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import { Campo, Card, Chip, ErrorState, ListaSkeleton, Recolhe, RotuloCampo, TextoDestacado, inputCls, PrimaryButton } from "../../components/ui";
import { GraficoBarras, numeroBr } from "../../components/Grafico";
import { useContabilidade } from "../../hooks/useData";
import { useAuth } from "../../hooks/useAuth";
import { GUIA, NOMES_CENARIO, COR_CENARIO } from "../../lib/contabilidadeGuia";
import { IconWallet, IconReport, IconShield, IconTrend, IconInfo, IconList } from "../../icons";

const ICONE = { pf: IconWallet, riscos: IconShield, tecnico: IconInfo, mei: IconInfo, simples: IconTrend, presumido: IconReport, reforma: IconTrend, dicas: IconList };
const COR_IMPOSTO = "rgb(var(--cor-erro))";
const COR_SOBRA = "rgb(var(--cor-marca))";
const COR_NEUTRA = "rgb(var(--cor-azul-texto))";

// Valores aproximados: arredondados de 10 em 10 reais (de 100 em 100 acima de R$ 10 mil). É uma estimativa para dar noção, não um cálculo de contador.
const reais = (v) => {
  const n = Number(v);
  const passo = Math.abs(n) >= 10000 ? 100 : 10;
  return (Math.round(n / passo) * passo).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
};
const minuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);
// Eixo curto: 4.200 vira "4,2k" (cabe no espaço do eixo do gráfico).
const eixo = (v) => (Math.abs(v) >= 1000 ? `${numeroBr(v / 1000, 1)}k` : numeroBr(v, 0));
const rotuloRenda = (v) => (v >= 1000 ? `${numeroBr(v / 1000, 1)}k` : String(v));
const pct = (v) => `${numeroBr(v, 1)}%`;

// Os números só aparecem aqui: as contas (imposto de renda, INSS, Simples, IBS e CBS) são do servidor (functions/lib/contabilidade.js).
function Pontos({ lista }) {
  return (
    <ul className="mt-3 space-y-2">
      {lista.map((p) => (
        <li key={p} className="flex gap-2 text-apoio leading-relaxed text-texto-2">
          <span className="w-1.5 h-1.5 rounded-full bg-marca flex-shrink-0 mt-[7px]" aria-hidden="true" />
          <span>{p}</span>
        </li>
      ))}
    </ul>
  );
}

function Quadro({ titulo, children }) {
  return (
    <div className="mt-4">
      <RotuloCampo>{titulo}</RotuloCampo>
      {children}
    </div>
  );
}

const nomeCenario = (c) => NOMES_CENARIO[c.id] || c.nome;

// O aviso mais importante da tela: nada aqui substitui um contador. Curto no simulador, completo no fim.
function Aviso({ className = "", completo = false }) {
  return (
    <div className={`flex gap-2 rounded-controle border px-3 py-2.5 text-legenda leading-relaxed ${className}`} style={{ borderColor: "rgb(var(--cor-atencao-texto) / 0.4)", background: "rgb(var(--cor-atencao-texto) / 0.12)" }} role="note" data-testid={completo ? "contab-aviso" : "contab-aviso-curto"}>
      <IconInfo className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "rgb(var(--cor-atencao-texto))" }} aria-hidden="true" />
      <span>
        {completo
          ? "Os valores desta tela são aproximados e servem só para dar uma noção. Nada aqui substitui a consulta a um contador: ele conhece o seu caso, a sua cidade e as regras em vigor. A reforma de 2027 ainda pode ser regulamentada e mudar."
          : "Valores aproximados, só para orientação. Nada aqui substitui a consulta a um contador."}
      </span>
    </div>
  );
}

// Para onde vai o dinheiro de uma forma de trabalhar: uma coluna por imposto, mais os honorários do contador.
function GraficoDivisao({ cenario, descricao }) {
  const colunas = [...cenario.itens.map((i) => ({ id: i.id, rotulo: i.rotulo.split(" (")[0].replace("Imposto de renda", "IR").replace("INSS do pró-labore", "INSS").replace("INSS do autônomo", "INSS"), rotuloLongo: i.rotulo, itens: [{ rotulo: i.rotulo, valor: i.valor, cor: COR_IMPOSTO }] })), ...(cenario.contador > 0 ? [{ id: "contador", rotulo: "Contador", rotuloLongo: "Honorários do contador", itens: [{ rotulo: "Honorários do contador", valor: cenario.contador, cor: COR_NEUTRA }] }] : [])];
  return <GraficoBarras colunas={colunas} formatar={reais} formatarEixo={eixo} altura={96} descricao={descricao} />;
}

function Premissas({ ajustes, aplicar }) {
  const { isDemo } = useAuth();
  const [campos, setCampos] = useState({ despesasPct: String(ajustes.despesasPct), iss: String(ajustes.iss), contador: String(ajustes.contador), inss: ajustes.inss });
  const mudar = (k) => (e) => setCampos((c) => ({ ...c, [k]: e.target.value }));
  return (
    <Recolhe titulo="Ajustar premissas" resumo="Despesas, ISS, contador e plano do INSS" data-testid="contab-premissas">
      <div className="space-y-3 pt-1">
        <Campo rotulo="Despesas da atividade (% da renda)" dica="Aluguel de espaço, material, deslocamento: reduzem o imposto de renda da pessoa física.">
          <input className={inputCls} inputMode="decimal" value={campos.despesasPct} onChange={mudar("despesasPct")} data-testid="contab-despesas" />
        </Campo>
        <Campo rotulo="ISS do seu município (%)" dica="Entre 2% e 5% para a empresa. Pergunte ao contador ou à prefeitura.">
          <input className={inputCls} inputMode="decimal" value={campos.iss} onChange={mudar("iss")} />
        </Campo>
        <Campo rotulo="Contador por mês (R$)" dica="Só conta para quem abre empresa. O valor varia: peça um orçamento.">
          <input className={inputCls} inputMode="decimal" value={campos.contador} onChange={mudar("contador")} />
        </Campo>
        <div>
          <RotuloCampo>INSS como autônomo</RotuloCampo>
          <div className="flex gap-2">
            <Chip ativo={campos.inss === "normal"} onClick={() => setCampos((c) => ({ ...c, inss: "normal" }))}>Normal (20%)</Chip>
            <Chip ativo={campos.inss === "simplificado"} onClick={() => setCampos((c) => ({ ...c, inss: "simplificado" }))}>Simplificado (11%)</Chip>
          </div>
          <div className="text-selo text-texto-2 mt-1.5 leading-relaxed">O simplificado dá direito só à aposentadoria por idade.</div>
        </div>
        {isDemo && <div className="text-legenda text-texto-2 leading-relaxed">No modo demonstração as contas usam os valores padrão.</div>}
        <PrimaryButton onClick={() => aplicar({ ...campos })} data-testid="contab-aplicar">Recalcular</PrimaryButton>
      </div>
    </Recolhe>
  );
}

export default function Contabilidade() {
  const navigate = useNavigate();
  const [ajustes, setAjustes] = useState({});
  const { data: d, loading, error, refetch } = useContabilidade(ajustes);
  const [escolha, setEscolha] = useState(null);

  const pontos = d?.pontos || [];
  const idxReal = useMemo(() => {
    const m = d?.rendaReal?.mediaMensal;
    if (!(m > 0) || !pontos.length) return -1;
    return pontos.reduce((melhor, p, i) => (Math.abs(p.receita - m) < Math.abs(pontos[melhor].receita - m) ? i : melhor), 0);
  }, [d, pontos]);
  const padrao = idxReal >= 0 ? idxReal : Math.max(0, pontos.findIndex((p) => p.receita >= 5000));
  const idx = Math.min(escolha ?? padrao, Math.max(0, pontos.length - 1));
  const ponto = pontos[idx];

  const cabecalho = (
    <>
      <BotaoVoltar onClick={() => navigate("/treinador/perfil")}>Perfil</BotaoVoltar>
      <Titulo>Contabilidade</Titulo>
    </>
  );

  if (loading && !d) return <div className="px-[18px] pt-6 pb-6 page-enter">{cabecalho}<ListaSkeleton /></div>;
  if (error && !d) return <div className="px-[18px] pt-6 pb-6 page-enter">{cabecalho}<ErrorState message={error} onRetry={refetch} /></div>;
  if (!d || !ponto) return null;

  const ref = d.referencias;
  const disponiveis = ponto.cenarios.filter((c) => c.disponivel);
  const pf = ponto.cenarios.find((c) => c.id === "pf");
  const simples = ponto.cenarios.find((c) => c.id === "simples");
  const presumido = ponto.cenarios.find((c) => c.id === "presumido");
  const { melhor } = ponto;
  const virada = d.pontoDeVirada;

  const frases = [
    melhor.ganhoMensal > 0
      ? `Com ${reais(ponto.receita)} por mês, a opção que mais deixa no bolso deve ser a ${minuscula(melhor.nome)}.`
      : `Com ${reais(ponto.receita)} por mês, continuar como pessoa física ainda deve ser o que mais deixa no bolso.`,
    melhor.ganhoMensal > 0 ? `Ela deixa cerca de ${reais(melhor.ganhoMensal)} a mais por mês do que a pessoa física, perto de ${reais(melhor.ganhoMensal * 12)} por ano.` : `Sobram cerca de ${reais(pf.liquido)} por mês, depois de impostos.`,
    virada ? `A empresa passa a compensar a partir de cerca de ${reais(virada)} por mês.` : "Na faixa simulada, a empresa não chega a compensar.",
  ].join(" ");

  const colunasSobra = disponiveis.map((c) => ({
    id: c.id,
    rotulo: NOMES_CENARIO[c.id] === "Pessoa física" ? "Pessoa física" : nomeCenario(c),
    rotuloLongo: c.nome,
    destaque: c.id === melhor.id && melhor.ganhoMensal > 0,
    itens: [
      { rotulo: "Imposto e encargos", valor: c.total, cor: COR_IMPOSTO },
      { rotulo: "Sobra no bolso", valor: c.liquido, cor: COR_SOBRA },
    ],
    nota: c.id === "simples" ? `Anexo ${c.anexo} com pró-labore de ${reais(c.proLabore)}.` : null,
  }));

  const vitrineRendas = pontos.filter((p) => [2000, 3000, 4000, 5000, 6000, 8000, 10000, 15000, 20000, 30000].includes(p.receita) || p.receita === ponto.receita);
  const colunasCarga = vitrineRendas.map((p) => ({
    id: String(p.receita),
    rotulo: rotuloRenda(p.receita),
    rotuloLongo: `Renda de ${reais(p.receita)} por mês`,
    destaque: p.receita === ponto.receita,
    itens: p.cenarios.filter((c) => c.disponivel).map((c) => ({ rotulo: NOMES_CENARIO[c.id] || c.nome, valor: c.cargaPct, cor: COR_CENARIO[c.id] })),
  }));

  const maiorCarga = Math.max(...colunasCarga.flatMap((c) => c.itens.map((i) => i.valor)));

  const graficoGuia = {
    pf: <GraficoDivisao cenario={pf} descricao={`Pessoa física com ${reais(ponto.receita)} por mês: ${pf.itens.map((i) => `${i.rotulo} ${reais(i.valor)}`).join(", ")}.`} />,
    riscos: (
      <GraficoBarras
        formatar={reais}
        formatarEixo={eixo}
        colunas={[
          { id: "imposto", rotulo: "Imposto do ano", rotuloLongo: "Imposto devido em um ano", itens: [{ rotulo: "Imposto do ano", valor: ponto.risco.impostoAno, cor: COR_SOBRA }] },
          { id: "m75", rotulo: "Com multa 75%", rotuloLongo: "Imposto mais multa de ofício de 75%", itens: [{ rotulo: "Imposto mais multa de 75%", valor: ponto.risco.impostoAno + ponto.risco.multa75, cor: COR_IMPOSTO }] },
          { id: "m150", rotulo: "Fraude 150%", rotuloLongo: "Imposto mais multa de 150% (fraude)", itens: [{ rotulo: "Imposto mais multa de 150%", valor: ponto.risco.impostoAno + ponto.risco.multa150, cor: COR_IMPOSTO }] },
        ]}
        descricao={`Imposto de um ano da pessoa física com ${reais(ponto.receita)} por mês: ${reais(ponto.risco.impostoAno)}; com multa de 75%, ${reais(ponto.risco.impostoAno + ponto.risco.multa75)}; com multa de 150%, ${reais(ponto.risco.impostoAno + ponto.risco.multa150)}, sem os juros.`}
      />
    ),
    tecnico: (
      <GraficoBarras
        unidade="%"
        casas={2}
        colunas={[
          { id: "pf", rotulo: "Pessoa física", rotuloLongo: "IBS e CBS da pessoa física (com 30% de desconto)", itens: [{ rotulo: "IBS e CBS", valor: ref.cargaIbsCbsPf, cor: COR_SOBRA }] },
          { id: "emp", rotulo: "Empresa", rotuloLongo: "IBS e CBS da empresa (sem desconto)", itens: [{ rotulo: "IBS e CBS", valor: ref.cargaIbsCbsEmpresa, cor: COR_IMPOSTO }] },
        ]}
        descricao={`IBS e CBS em 2027 sobre a receita: pessoa física de educação física ${numeroBr(ref.cargaIbsCbsPf, 2)}%, empresa ${numeroBr(ref.cargaIbsCbsEmpresa, 2)}%.`}
      />
    ),
    mei: (
      <GraficoBarras
        formatar={reais}
        formatarEixo={eixo}
        colunas={[
          { id: "renda", rotulo: "Sua renda", rotuloLongo: "Sua renda em um ano", itens: [{ rotulo: "Sua renda em um ano", valor: ponto.receita * 12, cor: COR_SOBRA }] },
          { id: "mei", rotulo: "MEI 2027", rotuloLongo: "Limite anual do MEI em 2027", itens: [{ rotulo: "Limite do MEI em 2027", valor: ref.limiteMei2027, cor: COR_NEUTRA }] },
          { id: "nano", rotulo: "Nano 2027", rotuloLongo: "Limite anual do nanoempreendedor em 2027", itens: [{ rotulo: "Limite do nanoempreendedor", valor: ref.nanoempreendedor, cor: COR_NEUTRA }] },
        ]}
        descricao={`Sua renda de ${reais(ponto.receita * 12)} por ano contra o limite do MEI em 2027 de ${reais(ref.limiteMei2027)} e o do nanoempreendedor de ${reais(ref.nanoempreendedor)}.`}
      />
    ),
    simples: (
      <>
        <Quadro titulo="Quanto o Simples cobra de cada R$ 100">
          <GraficoBarras
            unidade="%"
            casas={1}
            colunas={d.curvaSimples.filter((x) => [2000, 3000, 5000, 8000, 12000, 20000, 30000].includes(x.receita)).map((x) => ({
              id: String(x.receita),
              rotulo: rotuloRenda(x.receita),
              rotuloLongo: `Renda de ${reais(x.receita)} por mês`,
              itens: [{ rotulo: "Anexo III (folha de 28% ou mais)", valor: x.anexoIII, cor: COR_SOBRA }, { rotulo: "Anexo V (folha abaixo de 28%)", valor: x.anexoV, cor: COR_IMPOSTO }],
            }))}
            descricao="Alíquota efetiva do Simples Nacional em cada renda mensal: o Anexo V cobra mais do que o Anexo III."
          />
        </Quadro>
        {simples.disponivel && (
          <Quadro titulo={`Para onde vai o dinheiro com ${reais(ponto.receita)} por mês`}>
            <GraficoDivisao cenario={simples} descricao={`Simples com ${reais(ponto.receita)} por mês: ${simples.itens.map((i) => `${i.rotulo} ${reais(i.valor)}`).join(", ")}, contador ${reais(simples.contador)}.`} />
          </Quadro>
        )}
      </>
    ),
    presumido: (
      <GraficoDivisao cenario={presumido} descricao={`Lucro Presumido com ${reais(ponto.receita)} por mês: ${presumido.itens.map((i) => `${i.rotulo} ${reais(i.valor)}`).join(", ")}, contador ${reais(presumido.contador)}.`} />
    ),
  };

  return (
    <div className="px-[18px] pt-6 pb-6 page-enter" data-testid="contabilidade">
      {cabecalho}

      <Card featured className="mt-4" data-testid="contab-simulador">
        <RotuloCampo>Quanto sobra da sua renda</RotuloCampo>
        <TextoDestacado texto={frases} />
        <Aviso className="mt-3" />
        <div className="flex items-end justify-between gap-3 mt-3">
          <div>
            <div className="text-legenda text-texto-2">Renda por mês na simulação</div>
            <div className="font-num text-numero-grande leading-none text-marca-texto mt-1" data-testid="contab-renda">{reais(ponto.receita)}</div>
          </div>
          {idxReal >= 0 && (
            <Chip ativo={idx === idxReal} onClick={() => setEscolha(idxReal)} data-testid="contab-minha-renda">Minha renda no app</Chip>
          )}
        </div>
        <input
          type="range"
          min={0}
          max={pontos.length - 1}
          step={1}
          value={idx}
          onChange={(e) => setEscolha(Number(e.target.value))}
          className="w-full h-11 accent-[rgb(var(--cor-marca))] mt-1"
          aria-label={`Renda mensal simulada: ${reais(ponto.receita)}`}
          aria-valuetext={reais(ponto.receita)}
          data-testid="contab-slider"
        />
        <GraficoBarras
          colunas={colunasSobra}
          formatar={reais}
          formatarEixo={eixo}
          mostrarValores={false}
          inicial={Math.max(0, colunasSobra.findIndex((c) => c.destaque))}
          descricao={`Com ${reais(ponto.receita)} por mês: ${disponiveis.map((c) => `${nomeCenario(c)}, imposto e encargos ${reais(c.total)} e sobra ${reais(c.liquido)}`).join("; ")}.`}
        />
        {d.rendaReal?.mesesComRenda > 0 ? (
          <div className="text-legenda text-texto-2 mt-3 leading-relaxed">
            Sua média no app: {reais(d.rendaReal.mediaMensal)} por mês, em {d.rendaReal.mesesComRenda} {d.rendaReal.mesesComRenda === 1 ? "mês" : "meses"} com mensalidade paga.
          </div>
        ) : (
          <div className="text-legenda text-texto-2 mt-3 leading-relaxed">Quando houver mensalidades pagas no Financeiro, a sua renda do app aparece aqui.</div>
        )}
      </Card>

      <Card className="mt-3" data-testid="contab-carga">
        <RotuloCampo>Quanto do que você recebe vai embora</RotuloCampo>
        <div className="text-legenda text-texto-2 mb-2 leading-relaxed">Imposto e encargos em % da renda, em cada forma de trabalhar. Toque numa coluna para ver os números.</div>
        <GraficoBarras
          colunas={colunasCarga}
          unidade="%"
          casas={1}
          ticks={[25, 50].filter((t) => t <= maiorCarga)}
          formatarEixo={(v) => `${v}%`}
          inicial={Math.max(0, colunasCarga.findIndex((c) => c.destaque))}
          mostrarValores={false}
          tituloLeitura={(c) => c.rotuloLongo}
          descricao={`Imposto e encargos em porcentagem da renda: ${colunasCarga.map((c) => `${c.rotuloLongo}: ${c.itens.map((i) => `${i.rotulo} ${numeroBr(i.valor, 1)}%`).join(", ")}`).join("; ")}.`}
        />
      </Card>

      <div className="mt-1">
        <Premissas key={JSON.stringify(d.ajustes)} ajustes={d.ajustes} aplicar={setAjustes} />
      </div>

      {GUIA.map((g) => (
        <Recolhe key={g.id} titulo={g.titulo} resumo={g.resumo} icon={ICONE[g.id]} data-testid={`contab-${g.id}`}>
          <TextoDestacado texto={g.texto} />
          {graficoGuia[g.id] && <Quadro titulo={g.id === "riscos" ? `Imposto do ano e multa, com ${reais(ponto.receita)} por mês` : g.id === "tecnico" ? "IBS e CBS em 2027 sobre a receita" : g.id === "mei" ? "Sua renda no ano contra os limites" : g.id === "pf" || g.id === "presumido" ? `Para onde vai o dinheiro com ${reais(ponto.receita)} por mês` : "Alíquota efetiva"}>{graficoGuia[g.id]}</Quadro>}
          <Pontos lista={g.pontos} />
        </Recolhe>
      ))}

      <Recolhe titulo="Para saber mais" resumo={`Fontes oficiais, vistas em ${new Date(`${ref.atualizadoEm}T12:00:00`).toLocaleDateString("pt-BR")}`} icon={IconList} data-testid="contab-fontes">
        <ul className="space-y-1">
          {ref.fontes.map((f) => (
            <li key={f.id} className="text-apoio leading-relaxed">
              <a href={f.url} target="_blank" rel="noreferrer" className="block min-h-[44px] py-2 font-bold text-marca-texto underline underline-offset-2">{f.titulo}</a>
            </li>
          ))}
        </ul>
      </Recolhe>

      <Aviso className="mt-4" completo />
    </div>
  );
}
