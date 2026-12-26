import React, { useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { useApiPost } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { Card, Chip, Recolhe, TextoDestacado, BotaoPequeno } from "../../components/ui";
import Interruptor from "../../components/Interruptor";
import LinhaModo from "../../components/LinhaModo";
import RegrasPorTipo from "../../components/RegrasPorTipo";
import { IconChevronRight, IconCheck } from "../../icons";
import { ASSINATURAS, aplicarAssinatura, rotuloAssinatura, vibrarSucesso } from "../../lib/movimento";
import { TOLERANCIAS, AVISO_HORAS, REPOR_DIAS, FALTAS_QTD, CHECKIN_DIAS, CICLO_ADERENCIA, ESPERA_DIAS, INTERESSADO_DIAS, VENCENDO_DIAS, CARGA_HISTORICO, CARGA_TETO, GUARDA_DIAS, SINAIS_ATENCAO, AVISOS_DE_CUIDADO, ACOES_DO_ASSISTENTE, PADRAO_REGRAS, rotuloTolerancia, rotuloAviso, rotuloPrazo, resumoBloqueio, resumoFalta, resumoSinais, REVISAO_DIAS, MODOS_LIBERACAO, PROGRESSAO_CORRIDA, DISTRIBUICOES_CORRIDA, AJUSTES_CORRIDA } from "../../lib/regras";

// Cartão com o interruptor da regra. As opções (prazos, tolerâncias) só aparecem ao tocar em "Ajustar".
function Bloco({ titulo, resumo, ligado, onChange, rotulo, desabilitado, children }) {
  const [ajustando, setAjustando] = useState(false);
  return (
    <Card className="mt-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="font-bold text-corpo">{titulo}</div>
          <div className="text-legenda text-texto-2 mt-1 leading-relaxed">{resumo}</div>
        </div>
        <Interruptor ligado={ligado} onChange={onChange} rotulo={rotulo} desabilitado={desabilitado} />
      </div>
      {ligado && children && (
        <>
          <BotaoPequeno type="button" onClick={() => setAjustando((v) => !v)} aria-expanded={ajustando} className="mt-2 gap-1.5">
            {ajustando ? "Fechar ajustes" : "Ajustar prazos e opções"}
            <span className="flex" style={{ transform: ajustando ? "rotate(90deg)" : "none", transition: "transform .2s" }}><IconChevronRight size={14} /></span>
          </BotaoPequeno>
          {ajustando && <div className="page-enter">{children}</div>}
        </>
      )}
    </Card>
  );
}

const rotuloModo = (id) => (MODOS_LIBERACAO.find(([v]) => v === id) || [])[1] || id;

// Uma regra de liga/desliga dentro de um cartão, com o texto do que ela faz.
function LinhaLiga({ nome, texto, ligado, onChange, desabilitado, children }) {
  return (
    <div className="py-3 border-t border-linha first:border-t-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="font-bold text-corpo">{nome}</div>
          <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">{texto}</div>
        </div>
        <Interruptor ligado={ligado} onChange={onChange} rotulo={nome} desabilitado={desabilitado} />
      </div>
      {ligado && children}
    </div>
  );
}

// "Sentir agora": mostra, no próprio aparelho do personal, o selo de sucesso e a vibração da assinatura que está valendo.
function SentirMovimento() {
  const [vez, setVez] = useState(0);
  const sentir = () => {
    setVez((v) => v + 1);
    vibrarSucesso();
  };
  return (
    <div className="mt-4 flex items-center gap-3">
      <button type="button" onClick={sentir} data-testid="sentir-movimento" className="min-h-[44px] px-4 rounded-controle border border-linha font-extrabold text-apoio toque">Sentir agora</button>
      <span className="w-9 h-9 flex items-center justify-center" aria-hidden="true">
        {vez > 0 && (
          <span key={vez} className="selo-pop w-8 h-8 rounded-full bg-marca flex items-center justify-center" data-testid="sentir-selo">
            <IconCheck size={17} color="rgb(var(--cor-on-marca))" />
          </span>
        )}
      </span>
    </div>
  );
}

function Opcoes({ rotulo, children }) {
  return (
    <div className="mt-4">
      <div className="text-legenda font-bold text-texto-2 mb-2">{rotulo}</div>
      <div className="flex gap-2 flex-wrap" role="group" aria-label={rotulo}>{children}</div>
    </div>
  );
}

// Regras e combinados do personal: o padrão para todos os alunos. Cada aluno pode ter uma exceção na ficha dele.
export default function Combinados() {
  const [params] = useSearchParams();
  const { treinador } = useOutletContext();
  const post = useApiPost();
  const toast = useToast();
  const base = treinador?.regras || PADRAO_REGRAS;
  const [bloqueio, setBloqueio] = useState({ ...PADRAO_REGRAS.bloqueio, ...(base.bloqueio || {}), toleranciaDias: treinador?.toleranciaAtrasoDias || 0 });
  const [falta, setFalta] = useState({ ...PADRAO_REGRAS.falta, ...(base.falta || {}) });
  const [gamificacao, setGamificacao] = useState(treinador?.gamificacao !== false);
  const [atencao, setAtencao] = useState({ ...PADRAO_REGRAS.atencao, ...(base.atencao || {}) });
  const [cuidado, setCuidado] = useState({ ...PADRAO_REGRAS.cuidado, ...(base.cuidado || {}) });
  const [assistente, setAssistente] = useState({ ...PADRAO_REGRAS.assistente, ...(base.assistente || {}) });
  const [aceite, setAceite] = useState({ ...PADRAO_REGRAS.aceite, ...(base.aceite || {}) });
  const [guarda, setGuarda] = useState({ ...PADRAO_REGRAS.guarda, ...(base.guarda || {}) });
  const [vendasRegra, setVendasRegra] = useState({ ...PADRAO_REGRAS.vendas, ...(base.vendas || {}) });
  const [aulaRegra, setAulaRegra] = useState({ ...PADRAO_REGRAS.aula, ...(base.aula || {}) });
  const [cardioRegra, setCardioRegra] = useState({ ...PADRAO_REGRAS.cardio, ...(base.cardio || {}) });
  const [movimentoRegra, setMovimentoRegra] = useState({ ...PADRAO_REGRAS.movimento, ...(base.movimento || {}) });
  const [cobrancaRegra, setCobrancaRegra] = useState({ ...PADRAO_REGRAS.cobranca, ...(base.cobranca || {}) });
  const [treinoRegra, setTreinoRegra] = useState({ ...PADRAO_REGRAS.treino, ...(base.treino || {}) });
  const [saudeRegra, setSaudeRegra] = useState({ ...PADRAO_REGRAS.saude, ...(base.saude || {}) });
  const [cargaRegra, setCargaRegra] = useState({ ...PADRAO_REGRAS.carga, ...(base.carga || {}) });
  const [testesRegra, setTestesRegra] = useState({ ...PADRAO_REGRAS.testes, ...(base.testes || {}) });
  const [revisaoRegra, setRevisaoRegra] = useState({ ...PADRAO_REGRAS.revisao, ...(base.revisao || {}) });
  const [liberacaoRegra, setLiberacaoRegra] = useState({ ...PADRAO_REGRAS.liberacao, ...(base.liberacao || {}) });
  const [corridaRegra, setCorridaRegra] = useState({ ...PADRAO_REGRAS.corrida, ...(base.corrida || {}) });
  const [agendaRegra, setAgendaRegra] = useState({ ...PADRAO_REGRAS.agenda, ...(base.agenda || {}) });
  const [salvando, setSalvando] = useState(false);
  if (!treinador) return null;

  const salvar = async (corpo, aplicar, mensagem) => {
    setSalvando(true);
    try {
      await post("/api/config-treinador", corpo);
      aplicar();
      toast(mensagem, "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };
  const guardar = (regras) => { treinador.regras = { ...(treinador.regras || {}), ...regras }; };

  const alternarBloqueio = () => {
    const ativo = !bloqueio.ativo;
    salvar({ regras: { bloqueio: { ativo } } }, () => { setBloqueio((b) => ({ ...b, ativo })); guardar({ bloqueio: { ...bloqueio, ativo } }); }, ativo ? "Bloqueio por atraso ligado." : "Bloqueio por atraso desligado. Ninguém perde o acesso por atraso.");
  };
  const alternarProvisorio = () => {
    const provisorio = !bloqueio.provisorio;
    salvar({ regras: { bloqueio: { provisorio } } }, () => { setBloqueio((b) => ({ ...b, provisorio })); guardar({ bloqueio: { ...bloqueio, provisorio } }); }, provisorio ? "Quem avisar que pagou treina por até 2 dias até você conferir." : "O aviso de pagamento não libera mais o treino: só a sua baixa.");
  };
  const escolherTolerancia = (dias) =>
    salvar({ toleranciaAtrasoDias: dias }, () => { setBloqueio((b) => ({ ...b, toleranciaDias: dias })); treinador.toleranciaAtrasoDias = dias; }, dias === 0 ? "O treino pausa no dia seguinte ao vencimento." : `O treino só pausa ${dias} dias depois do vencimento.`);

  const mudarFalta = (campos, mensagem) =>
    salvar({ regras: { falta: campos } }, () => { const novo = { ...falta, ...campos }; setFalta(novo); guardar({ falta: novo }); }, mensagem);

  const mudarAtencao = (campos, mensagem) =>
    salvar({ regras: { atencao: campos } }, () => { const novo = { ...atencao, ...campos }; setAtencao(novo); guardar({ atencao: novo }); }, mensagem);
  const mudarCuidado = (campos, mensagem) =>
    salvar({ regras: { cuidado: campos } }, () => { const novo = { ...cuidado, ...campos }; setCuidado(novo); guardar({ cuidado: novo }); }, mensagem);
  const mudarAssistente = (id, modo, nome) =>
    salvar({ regras: { assistente: { [id]: modo } } }, () => { const novo = { ...assistente, [id]: modo }; setAssistente(novo); guardar({ assistente: novo }); }, modo === "sozinho" ? `${nome}: o app envia sozinho e avisa você.` : modo === "perguntar" ? `${nome}: aparece em O que o sistema preparou, com o botão.` : `${nome}: desligado.`);
  const mudarPodio = (podioAoAluno) =>
    salvar({ regras: { aula: { podioAoAluno } } }, () => { setAulaRegra({ podioAoAluno }); guardar({ aula: { podioAoAluno } }); }, podioAoAluno ? "No fim da aula, o aluno vê o pódio da turma." : "No fim da aula, o aluno vê só a própria posição.");
  const mudarVencendo = (vencendoDias) =>
    salvar({ regras: { cobranca: { vencendoDias } } }, () => { const novo = { ...cobrancaRegra, vencendoDias }; setCobrancaRegra(novo); guardar({ cobranca: novo }); }, `No Financeiro, a cobrança que vence em até ${vencendoDias} dias aparece como vencendo.`);
  const mudarAssinatura = (assinatura) =>
    salvar({ regras: { movimento: { assinatura } } }, () => { setMovimentoRegra({ assinatura }); guardar({ movimento: { assinatura } }); aplicarAssinatura(assinatura); }, `Movimento ${rotuloAssinatura(assinatura).toLowerCase()} para os seus alunos. Toque em Sentir agora.`);
  const mudarSugerirMes = (sugerirMes) =>
    salvar({ regras: { cobranca: { sugerirMes } } }, () => { const novo = { ...cobrancaRegra, sugerirMes }; setCobrancaRegra(novo); guardar({ cobranca: novo }); }, sugerirMes ? "O Financeiro lista quem ainda falta cobrar neste mês." : "O Financeiro não lista mais quem falta cobrar.");
  const mudarCardio = (campos, mensagem) =>
    salvar({ regras: { cardio: campos } }, () => { const novo = { ...cardioRegra, ...campos }; setCardioRegra(novo); guardar({ cardio: novo }); }, mensagem);
  const mudarCardioExtra = (extra) => mudarCardio({ extra }, extra ? "O aluno pode treinar cardio por conta." : "O aluno só treina cardio na aula ou dentro do treino.");
  const mudarZonasAluno = (zonasAluno) => mudarCardio({ zonasAluno }, zonasAluno ? "O aluno vê as zonas de corrida e o VO2 máx. estimado dele." : "As zonas de corrida ficam só com você.");
  const mudarRevisao = (campos, mensagem) =>
    salvar({ regras: { revisao: campos } }, () => { const novo = { ...revisaoRegra, ...campos }; setRevisaoRegra(novo); guardar({ revisao: novo }); }, mensagem);
  const mudarLiberacao = (campos, mensagem) =>
    salvar({ regras: { liberacao: campos } }, () => { const novo = { ...liberacaoRegra, ...campos }; setLiberacaoRegra(novo); guardar({ liberacao: novo }); }, mensagem);
  const mudarCorrida = (campos, mensagem) =>
    salvar({ regras: { corrida: campos } }, () => { const novo = { ...corridaRegra, ...campos }; setCorridaRegra(novo); guardar({ corrida: novo }); }, mensagem);
  const mudarFila = (filaDeEspera) =>
    salvar({ regras: { agenda: { filaDeEspera } } }, () => { setAgendaRegra({ filaDeEspera }); guardar({ agenda: { filaDeEspera } }); }, filaDeEspera ? "Evento lotado: o aluno entra na lista de espera." : "Evento lotado: o aluno recebe \"turma cheia\".");
  const mudarTrocaExercicio = (trocaExercicio) =>
    salvar({ regras: { treino: { trocaExercicio } } }, () => { setTreinoRegra({ trocaExercicio }); guardar({ treino: { trocaExercicio } }); }, trocaExercicio ? "O aluno pode trocar o exercício do dia por outro do mesmo músculo." : "Só você troca o exercício do aluno.");
  const mudarTravaSaude = (travar) =>
    salvar({ regras: { saude: { travar } } }, () => { setSaudeRegra({ travar }); guardar({ saude: { travar } }); }, travar ? "Com alerta no PAR-Q, só periodiza depois de registrar a liberação médica." : "A periodização não depende mais da liberação médica; o app só avisa.");
  const mudarCarga = (campos, mensagem) =>
    salvar({ regras: { carga: campos } }, () => { const novo = { ...cargaRegra, ...campos }; setCargaRegra(novo); guardar({ carga: novo }); }, mensagem);
  const mudarTestes = (campos, mensagem) =>
    salvar({ regras: { testes: campos } }, () => { const novo = { ...testesRegra, ...campos }; setTestesRegra(novo); guardar({ testes: novo }); }, mensagem);
  const mudarClassificacao = (classificacao) => mudarTestes({ classificacao }, classificacao ? "O aluno vê onde cada teste cai na tabela oficial." : "O aluno vê só a evolução dele. As faixas ficam com você.");
  const mudarGuarda = (videosDias) =>
    salvar({ regras: { guarda: { videosDias } } }, () => { setGuarda({ videosDias }); guardar({ guarda: { videosDias } }); }, `Vídeos de correção guardados por ${videosDias} dias.`);
  const mudarVendas = (ativo) =>
    salvar({ regras: { vendas: { ativo } } }, () => { setVendasRegra({ ativo }); guardar({ vendas: { ativo } }); }, ativo ? "Vender ligado: aula avulsa e pacote voltam à Ação e à busca." : "Vender desligado. Ele continua no botão +, apagado, com o caminho para ligar.");
  const mudarAceite = (ativo) =>
    salvar({ regras: { aceite: { ativo } } }, () => { setAceite({ ativo }); guardar({ aceite: { ativo } }); }, ativo ? "Os alunos vão ser convidados a confirmar os combinados." : "Os alunos não precisam confirmar os combinados.");

  const alternarGamificacao = () => {
    const novo = !gamificacao;
    salvar({ gamificacao: novo }, () => { setGamificacao(novo); treinador.gamificacao = novo; }, novo ? "Níveis e conquistas ligados." : "Níveis e conquistas desligados.");
  };

  return (
    <div className="pb-8" data-testid="regras-combinados">
      <div className="text-apoio text-texto-2 leading-relaxed">
        O app oferece as funções; você decide quais valem. Isto é o padrão para todos os seus alunos. Para um aluno específico, abra a ficha dele em <b>Combinados</b>.
      </div>

      <Recolhe titulo="Regras por tipo de aluno" resumo="Presencial, consultoria e avulso podem ter regras diferentes do padrão" data-testid="resumo-regras-por-tipo" defaultAberto={params.get("abrir") === "por-tipo"}>
        <RegrasPorTipo treinador={treinador} />
      </Recolhe>

      <Bloco titulo="Mensalidade em atraso" resumo={resumoBloqueio(bloqueio)} ligado={bloqueio.ativo} onChange={alternarBloqueio} rotulo="Pausar o treino quando a mensalidade atrasar" desabilitado={salvando}>
        <Opcoes rotulo="Tolerância depois do vencimento">
          {TOLERANCIAS.map((d) => (
            <Chip key={d} ativo={bloqueio.toleranciaDias === d} disabled={salvando} onClick={() => escolherTolerancia(d)}>{rotuloTolerancia(d)}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="No Financeiro, mostrar como vencendo quando faltar">
          {VENCENDO_DIAS.map((d) => (
            <Chip key={d} ativo={cobrancaRegra.vencendoDias === d} disabled={salvando} onClick={() => mudarVencendo(d)}>{d} dias</Chip>
          ))}
        </Opcoes>
        <LinhaLiga nome="Quem avisar que pagou treina até você conferir" texto="Ao tocar em Já paguei, o aluno volta a treinar por até 2 dias. Se você não encontrar o Pix, recusa o aviso no Financeiro e o treino pausa de novo." ligado={bloqueio.provisorio !== false} desabilitado={salvando} onChange={alternarProvisorio} />
        <TextoDestacado compacto className="mt-3" texto={"O aluno vê um aviso e, passada a tolerância, o treino fica pausado até você dar baixa. A trava vale no app e no servidor."} />
      </Bloco>

      <Card className="mt-3" data-testid="combinados-falta-cobrar">
        <LinhaLiga nome="Lista de quem falta cobrar" texto="No Financeiro, mostra quem tem mensalidade combinada e ainda não foi cobrado neste mês, com cobrança em um toque. Você pode desfazer por 10 minutos." ligado={!!cobrancaRegra.sugerirMes} desabilitado={salvando} onChange={() => mudarSugerirMes(!cobrancaRegra.sugerirMes)} />
      </Card>

      <Bloco titulo="Faltas e reposição" resumo={resumoFalta(falta)} ligado={falta.ativo} onChange={() => mudarFalta({ ativo: !falta.ativo }, falta.ativo ? "Faltas e reposição desligadas." : "Faltas e reposição ligadas.")} rotulo="Usar faltas e reposição" desabilitado={salvando}>
        <Opcoes rotulo="Quanto antes o aluno precisa avisar">
          {AVISO_HORAS.map((h) => (
            <Chip key={h} ativo={falta.avisoHoras === h} disabled={salvando} onClick={() => mudarFalta({ avisoHoras: h }, `Aviso ${rotuloAviso(h).toLowerCase()}.`)}>{rotuloAviso(h)}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="Prazo para repor a aula">
          {REPOR_DIAS.map((d) => (
            <Chip key={d} ativo={falta.reporDias === d} disabled={salvando} onClick={() => mudarFalta({ reporDias: d }, `Reposição em até ${d} dias.`)}>{rotuloPrazo(d)}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="Se o aluno avisar tarde ou faltar sem avisar">
          <Chip ativo={falta.semAviso === "perde"} disabled={salvando} onClick={() => mudarFalta({ semAviso: "perde" }, "Aviso tarde: a aula é considerada dada.")}>A aula é dada</Chip>
          <Chip ativo={falta.semAviso === "repoe"} disabled={salvando} onClick={() => mudarFalta({ semAviso: "repoe" }, "Aviso tarde: o aluno ainda pode repor.")}>Ainda pode repor</Chip>
        </Opcoes>
        <TextoDestacado compacto className="mt-3" texto={"O aluno avisa pelo app, a aula vira reposição com prazo e você marca o novo horário. Em qualquer caso, você pode dar ou tirar a reposição de uma aula."} />
      </Bloco>

      <Recolhe titulo="Quem entra na fila da Hoje" resumo={resumoSinais(atencao)} data-testid="combinados-atencao">
        <div className="text-legenda text-texto-2 leading-relaxed">Alunos que sumiram, convites parados, mensalidades e reposições aparecem sempre.</div>
        <div className="mt-2">
          {SINAIS_ATENCAO.map((sinal) => (
            <LinhaLiga key={sinal.id} nome={sinal.nome} texto={sinal.texto} ligado={!!atencao[sinal.id]} desabilitado={salvando} onChange={() => mudarAtencao({ [sinal.id]: !atencao[sinal.id] }, atencao[sinal.id] ? `${sinal.nome}: desligado.` : `${sinal.nome}: ligado.`)}>
              {sinal.id === "faltas" && (
                <Opcoes rotulo="A partir de quantas faltas">
                  {FALTAS_QTD.map((n) => (
                    <Chip key={n} ativo={atencao.faltasQtd === n} disabled={salvando} onClick={() => mudarAtencao({ faltasQtd: n }, `Aparece com ${n} faltas em 3 semanas.`)}>{n} faltas</Chip>
                  ))}
                </Opcoes>
              )}
              {sinal.id === "checkin" && (
                <Opcoes rotulo="Depois de quantos dias sem responder">
                  {CHECKIN_DIAS.map((d) => (
                    <Chip key={d} ativo={atencao.checkinDias === d} disabled={salvando} onClick={() => mudarAtencao({ checkinDias: d }, `Aparece depois de ${d} dias sem check-in.`)}>{d} dias</Chip>
                  ))}
                </Opcoes>
              )}
              {sinal.id === "ciclo" && (
                <Opcoes rotulo="Aderência mínima para o próximo ciclo progredir">
                  {CICLO_ADERENCIA.map((n) => (
                    <Chip key={n} ativo={atencao.cicloAderencia === n} disabled={salvando} onClick={() => mudarAtencao({ cicloAderencia: n }, `Com ${n}% ou mais de aderência o próximo ciclo progride; abaixo disso recomeça mais leve.`)}>{n}%</Chip>
                  ))}
                </Opcoes>
              )}
              {sinal.id === "contato" && (
                <Opcoes rotulo="Depois de quantos dias sem contato">
                  {CHECKIN_DIAS.map((d) => (
                    <Chip key={d} ativo={atencao.contatoDias === d} disabled={salvando} onClick={() => mudarAtencao({ contatoDias: d }, `Aparece depois de ${d} dias sem contato.`)}>{d} dias</Chip>
                  ))}
                </Opcoes>
              )}
            </LinhaLiga>
          ))}
        </div>
        <Opcoes rotulo="Depois de chamar o aluno, esperar a resposta por">
          {ESPERA_DIAS.map((d) => (
            <Chip key={d} ativo={atencao.espera === d} disabled={salvando} onClick={() => mudarAtencao({ espera: d }, d === 0 ? "Quem você chama continua na fila até o sinal passar." : `Quem você chama espera ${d} dias em \"Já chamados\" e volta para a frente se não responder.`)}>{d === 0 ? "Não separar" : `${d} dias`}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="Interessado que você chamou e não respondeu: lembrar depois de">
          {INTERESSADO_DIAS.map((d) => (
            <Chip key={d} ativo={atencao.interessado === d} disabled={salvando} onClick={() => mudarAtencao({ interessado: d }, d === 0 ? "Quem pediu para treinar e foi chamado não volta para a fila." : `Quem você chamou e não virou aluno volta para a fila depois de ${d} dias.`)}>{d === 0 ? "Não lembrar" : `${d} dias`}</Chip>
          ))}
        </Opcoes>
      </Recolhe>

      <Recolhe titulo="Avisos de cuidado" resumo="Mensagens prontas na fila da Hoje; nada sai sem você tocar" data-testid="combinados-cuidado">
        <TextoDestacado compacto texto={"Mensagens prontas que aparecem na fila da Hoje para você aprovar e enviar em um toque. Nada sai sem você tocar."} />
        <div className="mt-2">
          {AVISOS_DE_CUIDADO.map((c) => (
            <LinhaLiga key={c.id} nome={c.nome} texto={c.texto} ligado={!!cuidado[c.id]} desabilitado={salvando} onChange={() => mudarCuidado({ [c.id]: !cuidado[c.id] }, cuidado[c.id] ? `${c.nome}: desligado.` : `${c.nome}: ligado.`)} />
          ))}
        </div>
      </Recolhe>

      <Recolhe titulo="Assistente" resumo="O que o sistema deixa pronto para você aprovar, enviar sozinho ou desligar" data-testid="combinados-assistente">
        <TextoDestacado compacto texto={"O app prepara a ação a partir do que o aluno contou e fez. Em \"Perguntar\" ela aparece em O que o sistema preparou; em \"Sozinho\" (só mensagens e dicas) o app envia e avisa você. Troca de exercício, carga e saúde nunca saem sozinhas."} />
        <BotaoPequeno como={Link} to="/treinador/preparado" className="mt-1">Ver o que o sistema preparou</BotaoPequeno>
        <div className="mt-2">
          {ACOES_DO_ASSISTENTE.map((a) => (
            <LinhaModo key={a.id} id={`assistente-${a.id}`} nome={a.nome} texto={a.texto} valor={assistente[a.id]} sozinho={a.sozinho} desabilitado={salvando} onChange={(modo) => mudarAssistente(a.id, modo, a.nome)} />
          ))}
        </div>
      </Recolhe>

      <Recolhe titulo="Movimento do app" resumo={`${rotuloAssinatura(movimentoRegra.assinatura)}: o jeito do app responder, para você e seus alunos`} data-testid="combinados-movimento">
        <Opcoes rotulo="Assinatura de movimento">
          {ASSINATURAS.map((a) => (
            <Chip key={a.id} ativo={movimentoRegra.assinatura === a.id} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarAssinatura(a.id)}>{a.nome}</Chip>
          ))}
        </Opcoes>
        <div className="text-legenda text-texto-2 mt-3 leading-relaxed" data-testid="movimento-texto">{(ASSINATURAS.find((a) => a.id === movimentoRegra.assinatura) || ASSINATURAS[0]).texto}</div>
        <SentirMovimento />
        <TextoDestacado compacto className="mt-3" texto={"Vale para todos os seus alunos e para o seu próprio app. Em cada aluno, a aba Combinados deixa abrir uma exceção. Quem pede menos movimento no aparelho não vê animação em nenhuma delas."} />
      </Recolhe>

      <Recolhe titulo="Treino, aula e eventos" resumo="Troca de exercício, aumento de carga, saúde, faixas dos testes, cardio extra, pódio da turma e lista de espera" data-testid="combinados-treino">
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2">Treino</div>
        <div className="mt-1">
          <LinhaLiga nome="Aluno troca o exercício do dia" texto="Na sessão, o aluno pode trocar um exercício por outro do mesmo músculo, só naquele dia (o programa não muda). Desligado, só você troca." ligado={!!treinoRegra.trocaExercicio} desabilitado={salvando} onChange={() => mudarTrocaExercicio(!treinoRegra.trocaExercicio)} />
        </div>
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4">Aumento de carga</div>
        <TextoDestacado compacto className="mt-1" texto={"Vale para a sugestão que o aluno vê no treino e para os Ajustes da semana. Reduzir e trocar por dor nunca são travados."} />
        <Opcoes rotulo="Treinos com o exercício antes de sugerir aumento">
          {CARGA_HISTORICO.map((n) => (
            <Chip key={n} ativo={cargaRegra.historicoMinimo === n} disabled={salvando} onClick={() => mudarCarga({ historicoMinimo: n }, n === 1 ? "O app pode sugerir aumento já depois do primeiro treino." : `O app só sugere aumento depois de ${n} treinos com o exercício.`)}>{n === 1 ? "1 treino" : `${n} treinos`}</Chip>
          ))}
        </Opcoes>
        <Opcoes rotulo="Teto do aumento de uma vez">
          {CARGA_TETO.map((n) => (
            <Chip key={n} ativo={cargaRegra.tetoSalto === n} disabled={salvando} onClick={() => mudarCarga({ tetoSalto: n }, n === 0 ? "Sem teto: o app sugere o aumento que calcular." : `O aumento sugerido nunca passa de ${n}% da carga atual.`)}>{n === 0 ? "Sem teto" : `${n}%`}</Chip>
          ))}
        </Opcoes>
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4">Saúde do aluno</div>
        <div className="mt-1">
          <LinhaLiga nome="Exigir liberação médica para periodizar" texto="Se o questionário de saúde (PAR-Q) do aluno tem alerta, você só monta a periodização depois de registrar a liberação médica na ficha dele. Desligado, o app só avisa." ligado={!!saudeRegra.travar} desabilitado={salvando} onChange={() => mudarTravaSaude(!saudeRegra.travar)} />
        </div>
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4">Testes físicos</div>
        <div className="mt-1">
          <LinhaLiga nome="Aluno vê a faixa da tabela oficial" texto="Nos testes que têm tabela publicada (Cooper, flexão, sentar e levantar), o aluno vê em que faixa do grupo dele o resultado caiu, com a fonte. Teste sem tabela oficial só compara o aluno com ele mesmo. Desligado, a faixa fica só com você." ligado={!!testesRegra.classificacao} desabilitado={salvando} onChange={() => mudarClassificacao(!testesRegra.classificacao)} />
        </div>
        <div className="mt-1">
          <LinhaLiga nome="Sugerir testes pela anamnese" texto="Pelo que o aluno conta (idade, objetivo, esporte, concurso, quedas, cuidados) o app indica os testes que valem a pena, com o motivo, na Evolução dele. Desligado, a sugestão some e nada é pedido." ligado={!!testesRegra.sugerir} desabilitado={salvando} onChange={() => mudarTestes({ sugerir: !testesRegra.sugerir }, !testesRegra.sugerir ? "O app indica os testes de cada aluno." : "O app não indica nem pede testes.")} />
        </div>
        <div className="mt-1">
          <LinhaLiga nome="Pedir os testes sozinho ao aluno online" texto="Quando o aluno de consultoria online responde a anamnese, o app já pede os testes simples e seguros que ele faz em casa e avisa você quando ele registrar. Desligado, o pedido espera o seu toque em Enviar. Menor de idade sempre espera você." ligado={!!testesRegra.pedirAuto} desabilitado={salvando || !testesRegra.sugerir} onChange={() => mudarTestes({ pedirAuto: !testesRegra.pedirAuto }, !testesRegra.pedirAuto ? "O pedido sai sozinho para o aluno online." : "O pedido espera o seu toque em Enviar.")} />
        </div>
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4">Cardio e aula ao vivo</div>
        <div className="mt-1">
          <LinhaLiga nome="Cardio extra do aluno" texto="O aluno treina cardio por conta no menu Cardio, com o bracelete. Conta nos dias seguidos dele e você recebe o resultado (tempo, zona, meta) se deixar o aviso ligado em Avisos e automações. Desligado, o menu some para o aluno." ligado={!!cardioRegra.extra} desabilitado={salvando} onChange={() => mudarCardioExtra(!cardioRegra.extra)} />
        </div>
        <div className="mt-1">
          <LinhaLiga nome="Aluno vê as zonas de corrida" texto="No Cardio, nos treinos e nos testes, o aluno vê o ritmo e os batimentos de cada zona (Z1 a Z5) e o VO2 máx. estimado dele. Desligado, essas contas ficam só com você." ligado={!!cardioRegra.zonasAluno} desabilitado={salvando} onChange={() => mudarZonasAluno(!cardioRegra.zonasAluno)} />
        </div>
        <div className="mt-1">
          <LinhaLiga nome="Pódio da turma para o aluno" texto="No fim da aula, o aluno vê os três primeiros (primeiro nome, foto e XP), além da própria posição. Desligado, ele vê só a posição dele. Você sempre vê o ranking completo." ligado={!!aulaRegra.podioAoAluno} desabilitado={salvando} onChange={() => mudarPodio(!aulaRegra.podioAoAluno)} />
        </div>
        <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4">Eventos</div>
        <div className="mt-1">
          <LinhaLiga nome="Lista de espera nos eventos" texto="Em um evento com vagas, quem chega depois de lotar entra na lista de espera e é confirmado quando alguém desiste. Desligado, o aluno recebe “turma cheia”. As vagas você define ao marcar o evento." ligado={!!agendaRegra.filaDeEspera} desabilitado={salvando} onChange={() => mudarFila(!agendaRegra.filaDeEspera)} />
        </div>
      </Recolhe>

      <Recolhe titulo="Treinos revisados e planos por semana" resumo={`${revisaoRegra.ativa ? `Fila de revisão de ${revisaoRegra.janelaDias} dias` : "Fila de revisão desligada"} · liberação ${rotuloModo(liberacaoRegra.musculacao).toLowerCase()} na musculação e ${rotuloModo(liberacaoRegra.corrida).toLowerCase()} na corrida`} data-testid="combinados-revisao">
        <LinhaLiga nome="Treinos para revisar" texto="O treino que o aluno faz (musculação ou corrida) aparece no seu Início. Com um toque você abre a sessão ou só marca que viu." ligado={revisaoRegra.ativa} desabilitado={salvando} onChange={() => mudarRevisao({ ativa: !revisaoRegra.ativa }, revisaoRegra.ativa ? "A fila de treinos para revisar foi desligada." : "Os treinos dos alunos aparecem para você revisar.")}>
          <Opcoes rotulo="Depois de quantos dias a sessão sai da fila">
            {REVISAO_DIAS.map((d) => <Chip key={d} ativo={revisaoRegra.janelaDias === d} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarRevisao({ janelaDias: d }, `A sessão sai da fila depois de ${d} dias.`)}>{d} dias</Chip>)}
          </Opcoes>
        </LinhaLiga>
        <LinhaLiga nome="Aluno vê que o treino foi visto" texto="Mostra “Visto pelo seu personal” na sessão e na corrida do aluno, depois que você abre ou marca que revisou." ligado={revisaoRegra.aluno} desabilitado={salvando} onChange={() => mudarRevisao({ aluno: !revisaoRegra.aluno }, revisaoRegra.aluno ? "O aluno não vê o selo de treino visto." : "O aluno vê quando você viu o treino dele.")} />
        <Opcoes rotulo="Quem libera a próxima semana na musculação (planos novos)">
          {MODOS_LIBERACAO.map(([id, nome]) => <Chip key={id} ativo={liberacaoRegra.musculacao === id} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarLiberacao({ musculacao: id }, `Planos novos de musculação: ${nome.toLowerCase()}.`)}>{nome}</Chip>)}
        </Opcoes>
        <Opcoes rotulo="Quem libera a próxima semana na corrida (planos novos)">
          {MODOS_LIBERACAO.map(([id, nome]) => <Chip key={id} ativo={liberacaoRegra.corrida === id} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarLiberacao({ corrida: id }, `Planos novos de corrida: ${nome.toLowerCase()}.`)}>{nome}</Chip>)}
        </Opcoes>
        <TextoDestacado compacto className="mt-3" texto={"“Travas inteligentes” libera sozinho, mas segura a semana de pico, a da prova, a que vem depois de dor relatada e a que vem depois de dois treinos pesados demais, e avisa você. Cada plano pode mudar isso depois, na ficha do aluno."} />
        <Opcoes rotulo="Aumento máximo do volume por semana (corrida)">
          {PROGRESSAO_CORRIDA.map((p) => <Chip key={p} ativo={corridaRegra.progressao === p} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarCorrida({ progressao: p }, `Planos novos de corrida: até ${p}% a mais por semana.`)}>{p}%</Chip>)}
        </Opcoes>
        <Opcoes rotulo="Distribuição da intensidade (corrida)">
          {DISTRIBUICOES_CORRIDA.map(([id, nome]) => <Chip key={id} ativo={corridaRegra.distribuicao === id} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarCorrida({ distribuicao: id }, `Planos novos de corrida: ${nome.toLowerCase()}.`)}>{nome}</Chip>)}
        </Opcoes>
        <Opcoes rotulo="Quando o plano de corrida pede ajuste">
          {AJUSTES_CORRIDA.map(([id, nome]) => <Chip key={id} ativo={corridaRegra.ajuste === id} disabled={salvando} className="!min-h-[44px]" onClick={() => mudarCorrida({ ajuste: id }, id === "automatico" ? "O plano de corrida se ajusta sozinho e avisa você." : "O plano de corrida sugere o ajuste e espera o seu aval.")}>{nome}</Chip>)}
        </Opcoes>
      </Recolhe>

      <Bloco titulo="Confirmar os combinados" resumo={aceite.ativo ? "O aluno lê as regras que valem para ele e toca em “Li e concordo”" : "Desligado: o aluno só lê os combinados, sem confirmar"} ligado={!!aceite.ativo} onChange={() => mudarAceite(!aceite.ativo)} rotulo="Pedir que o aluno confirme os combinados" desabilitado={salvando}>
        <TextoDestacado compacto className="mt-3" texto={"Fica registrado quando ele confirmou e o texto que leu. Se você mudar uma regra, o app pede de novo. Na ficha do aluno você vê quem já confirmou e pode lembrar quem não confirmou."} />
      </Bloco>

      <Bloco titulo="Vender aula avulsa e pacote" resumo={vendasRegra.ativo ? "Ligado: aula avulsa e pacote de aulas com saldo, em Ação e no Financeiro" : "Desligado: o Vender fica apagado no botão +, com o caminho para ligar de novo"} ligado={!!vendasRegra.ativo} onChange={() => mudarVendas(!vendasRegra.ativo)} rotulo="Vender aula avulsa e pacote" desabilitado={salvando} />

      <Recolhe titulo="Guarda dos vídeos de correção" resumo={`Guardados por ${guarda.videosDias} dias`} data-testid="combinados-guarda">
        <TextoDestacado compacto texto={"Os vídeos que os alunos enviam para você corrigir são apagados depois deste prazo. A correção e o seu comentário continuam. Vale para todos os seus alunos."} />
        <Opcoes rotulo="Guardar o vídeo por">
          {GUARDA_DIAS.map((d) => (
            <Chip key={d} ativo={guarda.videosDias === d} disabled={salvando} onClick={() => mudarGuarda(d)}>{d} dias</Chip>
          ))}
        </Opcoes>
      </Recolhe>

      <Bloco titulo="Níveis, XP e conquistas" resumo={gamificacao ? "Mostra nível e medalhas no início do aluno" : "Desligado: só a semana e a sequência aparecem"} ligado={gamificacao} onChange={alternarGamificacao} rotulo="Níveis, XP e conquistas" desabilitado={salvando} />

      <Link to="/treinador/automacoes" className="block mt-3">
        <Card className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-corpo">Avisos automáticos</div>
            <TextoDestacado compacto className="mt-1" texto={"Lembretes de pagamento, check-in, resumo e mais. Também dá para ligar ou desligar por aluno."} />
          </div>
          <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
        </Card>
      </Link>
    </div>
  );
}
