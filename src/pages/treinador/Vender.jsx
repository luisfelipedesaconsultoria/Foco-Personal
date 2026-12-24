import React, { useMemo, useState } from "react";
import { useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import BotaoVoltar from "../../components/BotaoVoltar";
import Interruptor from "../../components/Interruptor";
import { Campo, Card, Chip, Recolhe, PrimaryButton, RotuloCampo, ErrorState, TextoDestacado, BotaoPequeno, inputCls } from "../../components/ui";
import { vendasLigadas } from "../../lib/regras";
import { useAlunos, useAvaliados, useAvaliadosAcoes, useVendasAcoes } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { calcularPacote, QUANTIDADES_RAPIDAS, textoDaConta } from "../../lib/vendas";
import { formatBRL, centavosParaCampo } from "../../lib/format";
import { alunoAtivo } from "../../lib/situacaoAluno";

const TIPOS = [["aula", "Aula avulsa"], ["pacote", "Pacote de aulas"]];

// Vender uma aula avulsa ou um pacote: o personal informa o valor da hora, escolhe a quantidade e o total já aparece (com desconto opcional).
// O servidor refaz a conta ao registrar (functions/lib/vendas.js): o que vale é o dele.
export default function Vender() {
  const navigate = useNavigate();
  const toast = useToast();
  const { treinador } = useOutletContext();
  const [params] = useSearchParams();
  const { data: alunos, error: erroAlunos, refetch: refazerAlunos } = useAlunos();
  const { data: avaliadosData } = useAvaliados();
  const vender = useVendasAcoes();
  const { salvar: salvarAvaliado } = useAvaliadosAcoes();

  const [tipo, setTipo] = useState(params.get("tipo") === "aula" ? "aula" : "pacote");
  const [pessoa, setPessoa] = useState(params.get("avaliado") ? "avaliado" : "aluno");
  const [alunoId, setAlunoId] = useState(params.get("aluno") || "");
  const [avaliadoId, setAvaliadoId] = useState(params.get("avaliado") || "novo");
  const [novoNome, setNovoNome] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [planoId, setPlanoId] = useState("");
  const [valorHora, setValorHora] = useState("");
  const [quantidade, setQuantidade] = useState("10");
  const [descontoTipo, setDescontoTipo] = useState("pct");
  const [descontoValor, setDescontoValor] = useState("");
  const [validadeDias, setValidadeDias] = useState("");
  const [pago, setPago] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const ativos = useMemo(() => (alunos || []).filter(alunoAtivo), [alunos]);
  const avaliados = avaliadosData?.avaliados || [];
  const planos = (treinador?.planosPagamento || []).filter((p) => p.tipo === tipo);

  const conta = calcularPacote({ valorHora, quantidade: tipo === "aula" ? 1 : Number(quantidade), descontoTipo, descontoValor: tipo === "aula" ? "" : descontoValor });

  const escolherTipo = (t) => {
    setTipo(t);
    setPlanoId("");
    setValorHora("");
    setValidadeDias("");
    setDescontoValor("");
  };
  const escolherPlano = (id) => {
    setPlanoId(id);
    const p = planos.find((x) => x.id === id);
    setValorHora(p ? centavosParaCampo(p.valor) : "");
    setValidadeDias(p && p.validadeDias ? String(p.validadeDias) : "");
  };

  const faltaPessoa = pessoa === "aluno" ? !alunoId : avaliadoId === "novo" && novoNome.trim().length < 2;
  const podeRegistrar = !conta.erro && !faltaPessoa && !salvando;

  const registrar = async () => {
    setSalvando(true);
    try {
      let idAvaliado = avaliadoId;
      if (pessoa === "avaliado" && avaliadoId === "novo") {
        const r = await salvarAvaliado({ nome: novoNome, telefone: novoTelefone });
        idAvaliado = r.avaliado.id;
      }
      await vender("criar", {
        tipo,
        planoId: planoId || undefined,
        quantidade: tipo === "aula" ? 1 : Number(quantidade),
        valorHora,
        desconto: tipo === "pacote" && descontoValor.trim() ? { tipo: descontoTipo, valor: descontoValor } : undefined,
        validadeDias: tipo === "pacote" ? validadeDias : undefined,
        pago,
        ...(pessoa === "aluno" ? { alunoId } : { avaliadoId: idAvaliado }),
      });
      toast(pago ? "Venda registrada e recebida." : "Venda registrada. Fica em A receber até você marcar como recebida.", "ok");
      navigate("/treinador/financeiro#vendas");
    } catch (err) {
      toast(err.message || "Não foi possível registrar a venda.");
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="vender">
      <BotaoVoltar onClick={() => navigate("/treinador/financeiro#vendas")}>Financeiro</BotaoVoltar>
      <Titulo>Vender aulas</Titulo>
      {!vendasLigadas(treinador?.regras) && (
        <div className="mt-3" data-testid="vender-desligado">
          <TextoDestacado compacto texto={"Vender está desligado nas suas regras. Ligue para o botão Vender voltar a ficar disponível no botão +."} />
          <BotaoPequeno onClick={() => navigate("/treinador/regras")} className="mt-2">Ligar em Regras</BotaoPequeno>
        </div>
      )}
      {erroAlunos && alunos == null && <ErrorState message={`Não consegui carregar seus alunos. ${erroAlunos}`} onRetry={refazerAlunos} />}

      <div className="flex gap-2 mt-4" role="group" aria-label="O que você está vendendo">
        {TIPOS.map(([v, r]) => (
          <Chip key={v} ativo={tipo === v} onClick={() => escolherTipo(v)} data-testid={`vender-tipo-${v}`}>{r}</Chip>
        ))}
      </div>

      <Card className="mt-3" data-testid="vender-pessoa">
        <RotuloCampo>Para quem</RotuloCampo>
        <div className="flex gap-2 mb-3" role="group" aria-label="Para quem é a venda">
          <Chip ativo={pessoa === "aluno"} onClick={() => setPessoa("aluno")}>Aluno</Chip>
          <Chip ativo={pessoa === "avaliado"} onClick={() => setPessoa("avaliado")} data-testid="vender-pessoa-avaliado">Quem ainda não é aluno</Chip>
        </div>
        {pessoa === "aluno" ? (
          <Campo rotulo="Aluno">
            <select className={inputCls} value={alunoId} onChange={(e) => setAlunoId(e.target.value)} data-testid="vender-aluno">
              <option value="">Escolha o aluno</option>
              {ativos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </Campo>
        ) : (
          <div className="grid gap-2.5">
            <Campo rotulo="Pessoa">
              <select className={inputCls} value={avaliadoId} onChange={(e) => setAvaliadoId(e.target.value)} data-testid="vender-avaliado">
                <option value="novo">Nova pessoa</option>
                {avaliados.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
              </select>
            </Campo>
            {avaliadoId === "novo" && (
              <div className="grid grid-cols-2 gap-2.5">
                <Campo rotulo="Nome" className="col-span-2">
                  <input className={inputCls} value={novoNome} maxLength={80} onChange={(e) => setNovoNome(e.target.value)} placeholder="Nome completo" data-testid="vender-novo-nome" />
                </Campo>
                <Campo rotulo="Telefone (opcional)" className="col-span-2">
                  <input className={inputCls} inputMode="tel" value={novoTelefone} maxLength={30} onChange={(e) => setNovoTelefone(e.target.value)} placeholder="(11) 90000-0000" />
                </Campo>
              </div>
            )}
          </div>
        )}
      </Card>

      <Card className="mt-3" data-testid="vender-valores">
        <div className="grid grid-cols-2 gap-2.5">
          {planos.length > 0 && (
            <Campo rotulo={`Plano de ${tipo === "aula" ? "aula avulsa" : "pacote"}`} className="col-span-2">
              <select className={inputCls} value={planoId} onChange={(e) => escolherPlano(e.target.value)} data-testid="vender-plano">
                <option value="">Outro valor</option>
                {planos.map((p) => <option key={p.id} value={p.id}>{p.nome} · {formatBRL(p.valor)} a hora</option>)}
              </select>
            </Campo>
          )}
          <Campo rotulo={tipo === "aula" ? "Valor da aula (R$)" : "Valor da hora (R$)"} className={tipo === "aula" ? "col-span-2" : ""}>
            <input className={inputCls} inputMode="decimal" value={valorHora} onChange={(e) => setValorHora(e.target.value)} placeholder="120,00" data-testid="vender-valor-hora" />
          </Campo>
          {tipo === "pacote" && (
            <Campo rotulo="Quantidade de aulas">
              <input className={inputCls} inputMode="numeric" value={quantidade} onChange={(e) => setQuantidade(e.target.value.replace(/\D/g, "").slice(0, 3))} data-testid="vender-quantidade" />
            </Campo>
          )}
        </div>
        {tipo === "pacote" && (
          <div className="flex flex-wrap gap-2 mt-3" role="group" aria-label="Quantidades comuns">
            {QUANTIDADES_RAPIDAS.map((q) => (
              <Chip key={q} ativo={Number(quantidade) === q} onClick={() => setQuantidade(String(q))}>{q} aulas</Chip>
            ))}
          </div>
        )}
      </Card>

      {tipo === "pacote" && (
        <Recolhe titulo="Desconto e validade" resumo={[descontoValor.trim() ? "Com desconto" : "Sem desconto", validadeDias ? `${validadeDias} dias` : "sem validade"].join(" · ")} data-testid="vender-extras">
          <div className="grid grid-cols-2 gap-2.5">
            <Campo rotulo="Desconto">
              <select className={inputCls} value={descontoTipo} onChange={(e) => setDescontoTipo(e.target.value)} aria-label="Tipo de desconto">
                <option value="pct">Em %</option>
                <option value="reais">Em reais</option>
              </select>
            </Campo>
            <Campo rotulo={descontoTipo === "pct" ? "Valor (%)" : "Valor (R$)"}>
              <input className={inputCls} inputMode="decimal" value={descontoValor} onChange={(e) => setDescontoValor(e.target.value)} placeholder={descontoTipo === "pct" ? "10" : "100,00"} data-testid="vender-desconto" />
            </Campo>
            <Campo rotulo="Validade em dias (opcional)" dica="Depois desse prazo, as aulas que sobrarem deixam de valer." className="col-span-2">
              <input className={inputCls} inputMode="numeric" value={validadeDias} onChange={(e) => setValidadeDias(e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="Ex.: 90" data-testid="vender-validade" />
            </Campo>
          </div>
        </Recolhe>
      )}

      <Card featured className="mt-3" data-testid="vender-total">
        <RotuloCampo>Total</RotuloCampo>
        {conta.erro ? (
          <div className="text-corpo text-texto-2 leading-relaxed">{conta.erro}</div>
        ) : (
          <>
            <div className="font-num text-numero-grande leading-none text-marca-texto" data-testid="vender-total-valor">{formatBRL(conta.total)}</div>
            <div className="text-apoio text-texto-2 mt-2 leading-relaxed">{textoDaConta(conta, tipo === "aula" ? 1 : Number(quantidade), valorHora)}</div>
          </>
        )}
        <div className="flex items-center justify-between gap-3 mt-4">
          <div className="text-corpo font-bold">Já recebi</div>
          <Interruptor ligado={pago} onChange={() => setPago((p) => !p)} rotulo="Já recebi este valor" />
        </div>
      </Card>

      <PrimaryButton onClick={registrar} disabled={!podeRegistrar} data-testid="vender-registrar">
        {salvando ? "Registrando…" : conta.erro ? "Registrar venda" : `Registrar venda de ${formatBRL(conta.total)}`}
      </PrimaryButton>
    </div>
  );
}
