import React, { useMemo, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import Interruptor from "../../components/Interruptor";
import { FormAvaliacao } from "../../components/AvaliacoesFisicas";
import { Badge, Campo, Card, OutlineButton, PrimaryButton, Recolhe, RotuloCampo, Sheet, Spinner, inputCls } from "../../components/ui";
import { useAvaliacoesAvulsas, useAvaliacoesAvulsasAcoes, useAvaliados, useAvaliadosAcoes } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { MODELOS, linhasResultado } from "../../lib/avaliacoes";
import { GRUPOS, TESTES, fmt, num, textoResultado } from "../../lib/testes";
import { formatBRL, formatDateBR, reaisParaCentavos } from "../../lib/format";
import { entregarArquivo } from "../../lib/entregarArquivo";

const idadeDe = (nascimento) => {
  if (!nascimento) return undefined;
  const n = new Date(`${nascimento}T12:00:00`);
  const h = new Date();
  const anos = h.getFullYear() - n.getFullYear() - (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate()) ? 1 : 0);
  return anos >= 0 && anos < 121 ? anos : undefined;
};

// O que o personal digitou de um teste vira o texto que vai ao relatório ("80 kg × 5", "32 reps", "2.650 m"). null = falta preencher.
function textoDoTeste(def, v) {
  if (def.medida === "carga") {
    const carga = num(v?.carga);
    const reps = num(v?.reps);
    return carga > 0 && reps >= 1 ? `${fmt(carga, 2)} kg × ${fmt(reps, 0)}` : null;
  }
  const valor = num(v?.valor);
  return valor > 0 ? textoResultado(def, valor) : null;
}

// Gera o PDF só quando o personal pede (a biblioteca de PDF é baixada nesta hora) e abre o compartilhar do aparelho.
function useRelatorioPdf() {
  const toast = useToast();
  const { treinador } = useOutletContext();
  const [gerando, setGerando] = useState(null);
  const gerar = async (avaliacao) => {
    setGerando(avaliacao.id);
    try {
      const { gerarPdfAvaliacao, nomeDoArquivoPdf } = await import("../../lib/pdfAvaliacao");
      const blob = await gerarPdfAvaliacao(avaliacao, { nome: treinador?.nome, marca: treinador?.marca });
      const r = await entregarArquivo(blob, nomeDoArquivoPdf(avaliacao), `Avaliação física de ${avaliacao.avaliado.nome}`);
      if (r === "baixado") toast("Relatório em PDF baixado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível gerar o PDF.");
    } finally {
      setGerando(null);
    }
  };
  return { gerar, gerando };
}

function Testes({ escolhidos, valores, onValor, onTirar, onAbrir }) {
  if (!escolhidos.length)
    return (
      <Card className="mt-3 flex items-center justify-between gap-3" data-testid="avulsa-testes">
        <div className="min-w-0">
          <div className="text-[0.75rem] font-extrabold tracking-wide uppercase text-muted">Testes físicos</div>
          <div className="text-[0.75rem] text-muted mt-0.5">Opcional: força, cardio, agilidade...</div>
        </div>
        <button onClick={onAbrir} className="f-btn-sm f-btn-s btn-3d justify-center flex-shrink-0" data-testid="avulsa-escolher-testes">Escolher testes</button>
      </Card>
    );
  return (
    <Card className="mt-3" data-testid="avulsa-testes">
      <RotuloCampo>Testes físicos</RotuloCampo>
      <div className="grid gap-2.5">
        {escolhidos.map((def) => (
          <div key={def.nome} className="rounded-[14px] bg-surface2 px-3.5 py-3" data-testid="avulsa-teste">
            <div className="flex items-start justify-between gap-3">
              <div className="font-bold text-[0.875rem] break-words min-w-0">{def.nome}</div>
              <button onClick={() => onTirar(def.nome)} className="f-btn-sm f-btn-s btn-3d justify-center flex-shrink-0" aria-label={`Tirar o teste ${def.nome}`}>Tirar</button>
            </div>
            {def.medida === "carga" ? (
              <div className="grid grid-cols-2 gap-2 mt-2">
                <input className={inputCls} inputMode="decimal" placeholder="Carga (kg)" aria-label={`Carga de ${def.nome} em kg`} value={valores[def.nome]?.carga || ""} onChange={(e) => onValor(def.nome, { ...valores[def.nome], carga: e.target.value })} />
                <input className={inputCls} inputMode="numeric" placeholder="Repetições" aria-label={`Repetições de ${def.nome}`} value={valores[def.nome]?.reps || ""} onChange={(e) => onValor(def.nome, { ...valores[def.nome], reps: e.target.value })} />
              </div>
            ) : (
              <input className={`${inputCls} mt-2`} inputMode="decimal" placeholder={`Resultado (${def.unidade || "reps"})`} aria-label={`Resultado de ${def.nome}`} value={valores[def.nome]?.valor || ""} onChange={(e) => onValor(def.nome, { valor: e.target.value })} />
            )}
          </div>
        ))}
      </div>
      <OutlineButton onClick={onAbrir} className="!mt-3" data-testid="avulsa-escolher-testes">Mudar testes</OutlineButton>
    </Card>
  );
}

function EscolherTestes({ escolhidos, onAlternar, onClose }) {
  return (
    <Sheet title="Escolher testes" onClose={onClose}>
      <div className="grid gap-1" data-testid="avulsa-lista-testes">
        {GRUPOS.map((g) => (
          <React.Fragment key={g.id}>
            <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted pt-3">{g.nome}</div>
            {TESTES.filter((t) => t.grupo === g.id).map((t) => {
              const marcado = escolhidos.includes(t.nome);
              return (
                <button key={t.nome} role="checkbox" aria-checked={marcado} onClick={() => onAlternar(t.nome)} className="toque min-h-[48px] w-full rounded-[12px] px-3 text-left flex items-center gap-3 bg-surface2">
                  <span className={`w-5 h-5 rounded-md border-2 flex-shrink-0 flex items-center justify-center text-[0.75rem] font-extrabold ${marcado ? "bg-green border-green text-onGreen" : "border-line"}`}>{marcado ? "✓" : ""}</span>
                  <span className="text-[0.875rem] font-bold break-words min-w-0">{t.nome}</span>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <PrimaryButton onClick={onClose}>Pronto</PrimaryButton>
    </Sheet>
  );
}

// Avaliações já feitas, cada uma com o relatório em PDF e a opção de apagar.
function Historico({ onPdf, gerando }) {
  const { data, refetch } = useAvaliacoesAvulsas();
  const { excluir } = useAvaliacoesAvulsasAcoes();
  const toast = useToast();
  const [apagando, setApagando] = useState(null);
  const lista = data?.avaliacoes || [];
  const apagar = async (a) => {
    if (apagando !== a.id) return setApagando(a.id);
    try {
      await excluir(a.id);
      toast("Avaliação apagada.", "ok");
      refetch();
    } catch (err) {
      toast(err.message || "Não foi possível apagar.");
    }
    setApagando(null);
  };
  return (
    <Recolhe titulo="Avaliações já feitas" resumo={lista.length ? `${lista.length} ${lista.length === 1 ? "avaliação" : "avaliações"}` : "Nenhuma ainda"} data-testid="avulsa-historico">
      {lista.length === 0 && <div className="text-[0.8125rem] text-muted leading-relaxed">Cada avaliação que você finalizar fica aqui, com o relatório em PDF para entregar de novo.</div>}
      <div className="grid gap-2">
        {lista.map((a) => (
          <div key={a.id} className="rounded-[14px] bg-surface2 px-3.5 py-3" data-testid="avulsa-historico-linha">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-[0.9375rem] break-words">{a.avaliado.nome}</div>
                <div className="text-[0.75rem] text-muted mt-0.5">{formatDateBR(a.data)} · {a.avaliacoes.length} {a.avaliacoes.length === 1 ? "avaliação" : "avaliações"}{a.testes.length ? ` · ${a.testes.length} ${a.testes.length === 1 ? "teste" : "testes"}` : ""}</div>
              </div>
              {a.status && <Badge color={a.status === "pago" ? "rgb(var(--c-sucesso-texto))" : "rgb(var(--c-atencao-texto))"} bg={a.status === "pago" ? "rgb(var(--c-marca) / 0.14)" : "rgb(var(--c-atencao-texto) / 0.14)"}>{formatBRL(a.valor)} · {a.status === "pago" ? "Recebido" : "A receber"}</Badge>}
            </div>
            <div className="flex gap-2 mt-2">
              <button onClick={() => onPdf(a)} disabled={gerando === a.id} className="f-btn-sm f-btn-s btn-3d justify-center" aria-label={`Gerar o PDF da avaliação de ${a.avaliado.nome}`}>{gerando === a.id ? "Gerando…" : "Relatório em PDF"}</button>
              <button onClick={() => apagar(a)} className="f-btn-sm f-btn-s btn-3d justify-center" aria-label={`Apagar a avaliação de ${a.avaliado.nome}`}>{apagando === a.id ? "Toque de novo" : "Apagar"}</button>
            </div>
          </div>
        ))}
      </div>
    </Recolhe>
  );
}

// Avaliação física para quem ainda não é aluno: dados da pessoa, avaliações, testes, valor cobrado e o relatório em PDF no final.
export default function AvaliacaoAvulsa() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: avaliadosData, refetch: refetchAvaliados } = useAvaliados();
  const { salvar: salvarAvaliado } = useAvaliadosAcoes();
  const { criar } = useAvaliacoesAvulsasAcoes();
  const { refetch: refetchLista } = useAvaliacoesAvulsas();
  const { gerar, gerando } = useRelatorioPdf();

  const avaliados = avaliadosData?.avaliados || [];
  const [params] = useSearchParams();
  const [pessoa, setPessoa] = useState(params.get("avaliado") || "novo");
  const [novo, setNovo] = useState({ nome: "", telefone: "", nascimento: "", genero: "" });
  const [autorizou, setAutorizou] = useState(false);
  const [feitas, setFeitas] = useState({}); // tipo -> { tipo, medidas, observacoes }
  const [formAberto, setFormAberto] = useState(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const [nomesTestes, setNomesTestes] = useState([]);
  const [valoresTestes, setValoresTestes] = useState({});
  const [valor, setValor] = useState("");
  const [pago, setPago] = useState(false);
  const [obs, setObs] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [pronta, setPronta] = useState(null); // a avaliação registrada (do servidor)

  const existente = pessoa === "novo" ? null : avaliados.find((a) => a.id === pessoa);
  const ficha = existente || { nome: novo.nome.trim(), genero: novo.genero || null, nascimento: novo.nascimento || null };
  const precisaAutorizar = !existente || !existente.consentimento;
  const testes = useMemo(() => nomesTestes.map((n) => TESTES.find((t) => t.nome === n)).filter(Boolean), [nomesTestes]);
  const faltaPessoa = existente ? false : ficha.nome.length < 2;
  const podeFinalizar = !salvando && !faltaPessoa && (!precisaAutorizar || autorizou) && (Object.keys(feitas).length > 0 || testes.length > 0);

  const alternarTeste = (nome) => setNomesTestes((l) => (l.includes(nome) ? l.filter((n) => n !== nome) : [...l, nome]));

  const finalizar = async () => {
    const lista = [];
    for (const def of testes) {
      const t = textoDoTeste(def, valoresTestes[def.nome]);
      if (!t) return toast(`Informe o resultado de "${def.nome}" ou tire o teste.`);
      lista.push({ nome: def.nome, texto: t });
    }
    const centavos = valor.trim() ? reaisParaCentavos(valor) : 0;
    if (centavos === null || centavos === undefined) return toast("Valor cobrado inválido. Use o formato 150,00.");
    setSalvando(true);
    try {
      let avaliadoId = existente ? existente.id : null;
      if (!existente) {
        const r = await salvarAvaliado({ nome: novo.nome, telefone: novo.telefone, nascimento: novo.nascimento || undefined, genero: novo.genero || undefined, consentimento: true });
        avaliadoId = r.avaliado.id;
      } else if (!existente.consentimento) {
        await salvarAvaliado({ id: existente.id, nome: existente.nome, consentimento: true });
      }
      const r = await criar({ avaliadoId, avaliacoes: Object.values(feitas), testes: lista, observacoes: obs.trim() || undefined, valor: centavos, pago: centavos > 0 ? pago : undefined });
      refetchAvaliados();
      refetchLista();
      setPronta(r.avaliacao);
    } catch (err) {
      toast(err.message || "Não foi possível registrar a avaliação.");
    } finally {
      setSalvando(false);
    }
  };

  const novaAvaliacao = () => {
    setPronta(null);
    setPessoa("novo");
    setNovo({ nome: "", telefone: "", nascimento: "", genero: "" });
    setAutorizou(false);
    setFeitas({});
    setNomesTestes([]);
    setValoresTestes({});
    setValor("");
    setPago(false);
    setObs("");
  };

  if (pronta) {
    return (
      <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="avulsa-pronta">
        <BotaoVoltar onClick={() => navigate("/treinador/financeiro#vendas")}>Financeiro</BotaoVoltar>
        <Titulo>Avaliação registrada</Titulo>
        <Card featured className="mt-4">
          <RotuloCampo>Pronta para entregar</RotuloCampo>
          <div className="font-bold text-[1.0625rem] break-words">{pronta.avaliado.nome}</div>
          <div className="text-[0.8125rem] text-muted mt-1 leading-relaxed">
            {formatDateBR(pronta.data)} · {pronta.avaliacoes.length} {pronta.avaliacoes.length === 1 ? "avaliação" : "avaliações"}
            {pronta.testes.length ? ` · ${pronta.testes.length} ${pronta.testes.length === 1 ? "teste" : "testes"}` : ""}
            {pronta.status ? ` · ${formatBRL(pronta.valor)} ${pronta.status === "pago" ? "recebido" : "a receber"}` : ""}
          </div>
          <div className="grid gap-1.5 mt-3">
            {pronta.avaliacoes.flatMap((a) => linhasResultado(a.resultado).filter((l) => l.rotulo !== "Aviso")).slice(0, 4).map((l) => (
              <div key={l.rotulo} className="flex justify-between gap-3 text-[0.8125rem]">
                <span className="text-muted">{l.rotulo}</span>
                <span className="font-bold">{l.valor}</span>
              </div>
            ))}
          </div>
          <PrimaryButton onClick={() => gerar(pronta)} disabled={gerando === pronta.id} className="mt-4" data-testid="avulsa-gerar-pdf">
            {gerando === pronta.id ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : "Gerar relatório em PDF"}
          </PrimaryButton>
          <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">O PDF leva a sua marca, as medidas, os resultados e os testes. Compartilhe pelo WhatsApp ou e-mail.</div>
        </Card>
        <OutlineButton onClick={novaAvaliacao} data-testid="avulsa-nova">Avaliar outra pessoa</OutlineButton>
        <OutlineButton onClick={() => navigate("/treinador/financeiro#vendas")}>Voltar ao Financeiro</OutlineButton>
      </div>
    );
  }

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="avaliacao-avulsa">
      <BotaoVoltar onClick={() => navigate("/treinador/financeiro#vendas")}>Financeiro</BotaoVoltar>
      <Titulo>Avaliação avulsa</Titulo>

      <Card className="mt-4" data-testid="avulsa-pessoa">
        <RotuloCampo>Quem será avaliado</RotuloCampo>
        <Campo rotulo="Pessoa">
          <select className={inputCls} value={pessoa} onChange={(e) => setPessoa(e.target.value)} data-testid="avulsa-pessoa-select">
            <option value="novo">Nova pessoa (não é aluno)</option>
            {avaliados.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </Campo>
        {!existente && (
          <Campo rotulo="Nome" className="mt-2.5">
            <input className={inputCls} value={novo.nome} maxLength={80} placeholder="Nome completo" onChange={(e) => setNovo((n) => ({ ...n, nome: e.target.value }))} data-testid="avulsa-nome" />
          </Campo>
        )}
        {!existente && (
          <Recolhe titulo="Nascimento, sexo e telefone" resumo={[novo.nascimento ? "nascimento" : null, novo.genero ? "sexo" : null, novo.telefone ? "telefone" : null].filter(Boolean).join(", ") || "opcional"} data-testid="avulsa-mais-dados">
          <div className="grid grid-cols-2 gap-2.5">
            <Campo rotulo="Nascimento">
              <input type="date" className={inputCls} value={novo.nascimento} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setNovo((n) => ({ ...n, nascimento: e.target.value }))} aria-label="Data de nascimento" />
            </Campo>
            <Campo rotulo="Sexo">
              <select className={inputCls} value={novo.genero} onChange={(e) => setNovo((n) => ({ ...n, genero: e.target.value }))} aria-label="Sexo" data-testid="avulsa-genero">
                <option value="">Escolher…</option>
                <option value="feminino">Feminino</option>
                <option value="masculino">Masculino</option>
                <option value="outro">Outro</option>
              </select>
            </Campo>
            <Campo rotulo="Telefone (opcional)" className="col-span-2">
              <input className={inputCls} inputMode="tel" value={novo.telefone} maxLength={30} placeholder="(11) 90000-0000" onChange={(e) => setNovo((n) => ({ ...n, telefone: e.target.value }))} />
            </Campo>
          </div>
          </Recolhe>
        )}
        {precisaAutorizar && (
          <label className="flex items-start gap-3 mt-3 text-[0.8125rem] leading-relaxed">
            <input type="checkbox" className="mt-1 w-5 h-5 flex-shrink-0" checked={autorizou} onChange={(e) => setAutorizou(e.target.checked)} data-testid="avulsa-autorizou" />
            <span>A pessoa autorizou guardar os dados desta avaliação.</span>
          </label>
        )}
      </Card>

      <Card className="mt-3" data-testid="avulsa-avaliacoes">
        <RotuloCampo>O que vai avaliar</RotuloCampo>
        <div className="grid grid-cols-2 gap-2">
          {MODELOS.map((m) => {
            const feita = !!feitas[m.id];
            return (
              <div key={m.id} className={`rounded-[14px] flex items-stretch min-h-[56px] ${feita ? "bg-greenDim" : "bg-surface2"}`} data-testid="avulsa-modelo">
                <button onClick={() => setFormAberto(m)} disabled={faltaPessoa} className="toque flex-1 min-w-0 px-3 py-2 text-left disabled:opacity-60" aria-label={`${feita ? "Refazer" : "Preencher"} ${m.nome}`}>
                  <span className="block font-bold text-[0.8125rem] leading-snug break-words">{m.nome}</span>
                  <span className={`block text-[0.75rem] mt-0.5 ${feita ? "text-greenText font-bold" : "text-muted"}`}>{feita ? "Preenchida" : m.tempo}</span>
                </button>
                {feita && (
                  <button onClick={() => setFeitas((f) => { const { [m.id]: _tirada, ...resto } = f; return resto; })} className="toque w-11 flex-shrink-0 text-[1rem] font-bold text-muted" aria-label={`Tirar ${m.nome}`}>×</button>
                )}
              </div>
            );
          })}
        </div>
        {faltaPessoa && <div className="text-[0.75rem] text-muted mt-2">Informe o nome da pessoa para preencher.</div>}
      </Card>

      <Testes escolhidos={testes} valores={valoresTestes} onValor={(nome, v) => setValoresTestes((x) => ({ ...x, [nome]: v }))} onTirar={alternarTeste} onAbrir={() => setEscolhendo(true)} />

      <Card className="mt-3" data-testid="avulsa-finalizar">
        <RotuloCampo>Finalizar</RotuloCampo>
        <Campo rotulo="Valor cobrado (R$, opcional)">
          <input className={inputCls} inputMode="decimal" placeholder="150,00" value={valor} onChange={(e) => setValor(e.target.value)} data-testid="avulsa-valor" />
        </Campo>
        {valor.trim() && (
          <div className="flex items-center justify-between gap-3 mt-3">
            <div className="text-[0.875rem] font-bold">Já recebi</div>
            <Interruptor ligado={pago} onChange={() => setPago((p) => !p)} rotulo="Já recebi este valor" />
          </div>
        )}
      </Card>

      <Recolhe titulo="Observações para o relatório" resumo={obs.trim() ? "Escrita" : "Opcional"} data-testid="avulsa-obs">
        <textarea className={`${inputCls} resize-none`} rows={3} maxLength={500} value={obs} onChange={(e) => setObs(e.target.value)} aria-label="Observações para o relatório" />
      </Recolhe>

      <PrimaryButton onClick={finalizar} disabled={!podeFinalizar} data-testid="avulsa-registrar">{salvando ? "Registrando…" : "Finalizar e gerar relatório"}</PrimaryButton>

      <Historico onPdf={gerar} gerando={gerando} />

      {formAberto && (
        <FormAvaliacao
          modelo={formAberto}
          aluno={{ nome: ficha.nome, genero: ficha.genero, idade: idadeDe(ficha.nascimento) }}
          quem="treinador"
          onClose={() => setFormAberto(null)}
          onSalvar={async (p) => {
            setFeitas((f) => ({ ...f, [p.tipo]: { tipo: p.tipo, medidas: p.medidas, observacoes: p.observacoes } }));
            setFormAberto(null);
          }}
        />
      )}
      {escolhendo && <EscolherTestes escolhidos={nomesTestes} onAlternar={alternarTeste} onClose={() => setEscolhendo(false)} />}
    </div>
  );
}
