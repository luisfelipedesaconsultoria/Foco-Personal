import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, inputCls, PrimaryButton, OutlineButton, Spinner, Chip } from "./ui";
import { useApiPost, useTreinoAtribuido, useAlunos, usePresenca, useAgenda } from "../hooks/useData";
import { useToast } from "./Toast";
import { IconCheckin, IconCard, IconCheck, IconDumbbell, IconMegaphone, IconSend, IconPlay, IconVideo, IconWallet, IconCamera, IconCalendar, IconPeople, IconSearch } from "../icons";
import { ACOES_TREINADOR, ACOES_ALUNO } from "../lib/navegacao";
import { vendasLigadas } from "../lib/regras";
import { acaoDoTipo, tipoDe, ROTULOS } from "../lib/tipoAluno";
import { alunoAtivo } from "../lib/situacaoAluno";
import { hojeLocal } from "../lib/format";
import { horaDe } from "../lib/agendaUi";
import BuscarFuncao from "./BuscarFuncao";
import BotaoVoltar from "./BotaoVoltar";
import EscolherAluno, { lerRecentes, guardarRecente } from "./EscolherAluno";
import { GravarTecnica } from "./treino/TreinoUI";

// Ícone de cada ação do mapa (src/lib/navegacao.js): o mapa diz o que existe; aqui só se escolhe o desenho.
const ICONES = { treino: IconDumbbell, avaliar: IconCheckin, "video-aluno": IconVideo, avisar: IconMegaphone, cobrar: IconCard, vender: IconWallet, comecar: IconPlay, tecnica: IconCamera, cheguei: IconCheck, checkin: IconCheckin, falar: IconSend, marcar: IconCalendar, ficha: IconPeople };

// Só o botão principal da folha tem cor de destaque (efeito Von Restorff): os demais são todos iguais.
function Botao({ icone: Icone, rotulo, onClick, desligado = false, ...rest }) {
  return (
    <button onClick={onClick} aria-disabled={desligado || undefined} className={`toque min-h-[76px] rounded-cartao flex flex-col items-center justify-center gap-1.5 px-1 text-apoio font-bold bg-superficie-2 text-texto ${desligado ? "opacity-60" : ""}`} {...rest}>
      <Icone size={22} />
      <span className="leading-tight text-center">{rotulo}</span>
    </button>
  );
}

const primeiroNome = (nome) => String(nome || "").trim().split(/\s+/)[0];
const MAX_NA_FAIXA = 4;

// "Ação" do personal: o aluno em cima (quem está na academia, o próximo da agenda e os recentes), o que o tipo dele permite como
// botão principal e, abaixo, os verbos já com ele. "Todos" deixa só o que vale para qualquer aluno; o que precisa de um nome
// pergunta "para quem?". `regras`: o que o personal ligou ou desligou (Vender).
export function AcoesRapidasTreinador({ onClose, regras = null }) {
  const navigate = useNavigate();
  const hoje = hojeLocal();
  const { data: alunos } = useAlunos();
  const presenca = usePresenca(hoje);
  const agenda = useAgenda(hoje, hoje, null, "treinador");
  const [escolha, setEscolha] = useState(null); // id do aluno, "todos" ou null (vale o primeiro da faixa)
  const [perguntando, setPerguntando] = useState(null); // ação que ainda precisa de um aluno
  const [escolhendo, setEscolhendo] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [recentes] = useState(lerRecentes);
  const venderLigado = vendasLigadas(regras);

  const ativos = (alunos || []).filter(alunoAtivo);
  const porId = new Map(ativos.map((a) => [a.id, a]));
  const naAcademia = (presenca.data?.presentes || []).filter((p) => (p.origens || []).includes("chegada")).map((p) => p.alunoId);
  const marcados = (agenda.data?.eventos || []).filter((e) => e.tipo === "agendado" && e.alunoId && Date.parse(e.quando) >= Date.now() - 30 * 60000);
  const sugeridos = [...new Set([escolha, ...naAcademia, ...marcados.slice(0, 1).map((e) => e.alunoId), ...recentes, ...ativos.map((a) => a.id)])].filter((id) => porId.has(id)).slice(0, MAX_NA_FAIXA);
  const atual = escolha === "todos" ? null : porId.get(escolha) || porId.get(sugeridos[0]) || null;
  const tipo = atual ? tipoDe(atual) : null;
  const marcadoHoje = atual && marcados.find((e) => e.alunoId === atual.id);
  const situacao = atual && (naAcademia.includes(atual.id) ? "na academia agora" : marcadoHoje ? `marcado às ${horaDe(marcadoHoje.quando)}` : null);
  // Atender (com presença) é do presencial ou do dia de uma aula avulsa contratada (lib/tipoAluno.js).
  const podeAtender = !!atual && (acaoDoTipo("presenca", tipo) || !!atual.aulaHoje);

  const ir = (rota, id) => {
    if (id) guardarRecente(id);
    onClose();
    navigate(rota);
  };
  const executar = (a, al) => {
    if (a.recurso && !venderLigado) return ir("/treinador/regras");
    if (!al) return a.geral ? ir(a.geral) : setPerguntando(a);
    // Aluno avulso não tem mensalidade: cobrar é vender aula ou pacote.
    if (a.id === "cobrar" && !acaoDoTipo("mensalidade", tipoDe(al))) return ir(`/treinador/vender?aluno=${al.id}`, al.id);
    return ir(a.destino(al.id), al.id);
  };

  if (buscando) return <BuscarFuncao papel="treinador" regras={regras} onClose={onClose} />;
  if (perguntando || escolhendo) {
    return (
      <Sheet title={perguntando ? `${perguntando.rotulo}: para quem?` : "Qual aluno?"} onClose={onClose}>
        <EscolherAluno
          onVoltar={() => {
            setPerguntando(null);
            setEscolhendo(false);
          }}
          onEscolher={(al) => {
            if (perguntando) return executar(perguntando, al);
            setEscolha(al.id);
            setEscolhendo(false);
            return undefined;
          }}
        />
      </Sheet>
    );
  }

  const principal = !atual
    ? { rotulo: "Avisar todos", id: "avisar-todos", fazer: () => ir("/treinador/mensagens?aba=enviar") }
    : podeAtender
      ? { rotulo: ACOES_TREINADOR.principal.rotulo, id: "atender", fazer: () => ir(ACOES_TREINADOR.principal.destino(atual.id), atual.id) }
      : tipo === "avulso"
        ? { rotulo: "Marcar aula", id: "marcar-aula", fazer: () => ir(`/treinador/agenda?marcar=aula&aluno=${atual.id}`, atual.id) }
        : { rotulo: "Marcar sessão", id: "marcar-sessao", fazer: () => ir(`/treinador/agenda?marcar=sessao&aluno=${atual.id}`, atual.id) };
  const porque = !atual
    ? "Só o que vale para qualquer tipo de aluno."
    : !podeAtender
      ? "Sem “Atender agora”: presença vale para presencial ou no dia de uma aula avulsa contratada."
      : tipo === "avulso"
        ? "Sem mensalidade: aluno avulso paga por aula ou pacote."
        : ACOES_TREINADOR.principal.detalhe;
  const rotuloDe = (a) => {
    if (a.id === "avaliar" && atual) return `Avaliar ${primeiroNome(atual.nome)}`;
    if (a.id === "video-aluno") return atual ? `Vídeo para ${primeiroNome(atual.nome)}` : "Vídeo para todos";
    return a.rotulo;
  };
  const pilula = (ativo) => `chanfro c9 flex-shrink-0 min-h-[44px] px-3 text-apoio font-bold toque ${ativo ? "bg-texto text-fundo" : "bg-superficie-2"}`;

  return (
    <Sheet title="Ação" onClose={onClose}>
      <div data-testid="acoes-treinador" className="escalonar">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Para quem" data-testid="acao-para-quem">
          {sugeridos.map((id) => (
            <button key={id} type="button" aria-pressed={atual?.id === id} onClick={() => setEscolha(id)} className={pilula(atual?.id === id)}>
              {primeiroNome(porId.get(id).nome)}
            </button>
          ))}
          <button type="button" aria-pressed={!atual} onClick={() => setEscolha("todos")} className={pilula(!atual)}>Todos</button>
          {ativos.length > sugeridos.length && (
            <button type="button" onClick={() => setEscolhendo(true)} className={pilula(false)} data-testid="acao-outro-aluno">Outro…</button>
          )}
        </div>
        {atual && (
          <div className="text-legenda text-texto-2 mt-2.5" data-testid="acao-tipo">
            {ROTULOS[tipo]}
            {situacao ? ` · ${situacao}` : ""}
          </div>
        )}
        <span className="assenta mt-2">
          <button type="button" onClick={principal.fazer} data-testid={`acao-${principal.id}`} className="chanfro c12 w-full min-h-[54px] px-4 bg-marca text-sobre-marca font-extrabold text-secao flex items-center justify-center text-center">
            {principal.rotulo}
          </button>
        </span>
        <p className="text-legenda text-texto-2 leading-snug" data-testid="acao-porque">{porque}</p>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {ACOES_TREINADOR.acoes.map((a) => (
            <button key={a.id} type="button" onClick={() => executar(a, atual)} aria-disabled={(a.recurso && !venderLigado) || undefined} data-testid={`acao-${a.id}`} className={`chanfro c9 bg-superficie-2 min-h-[52px] px-2.5 py-2 flex items-center gap-2 text-left text-apoio font-bold leading-tight toque ${a.recurso && !venderLigado ? "opacity-60" : ""}`}>
              {React.createElement(ICONES[a.id], { size: 18, className: "flex-shrink-0" })}
              <span className="min-w-0">{rotuloDe(a)}</span>
            </button>
          ))}
        </div>
        {!venderLigado && (
          <div className="mt-3 chanfro c9 bg-superficie-2 p-3" data-testid="vender-desligado">
            <div className="text-apoio text-texto-2 leading-snug">{ACOES_TREINADOR.acoes.find((a) => a.recurso)?.recurso.desligado}</div>
            <OutlineButton onClick={() => ir("/treinador/regras")} data-testid="ligar-vender">Ligar em Regras</OutlineButton>
          </div>
        )}
        <button type="button" onClick={() => setBuscando(true)} className="chanfro c9 mt-3 w-full min-h-[48px] px-3 bg-superficie-2 flex items-center justify-center gap-2 text-apoio font-bold toque" data-testid="acao-buscar">
          <IconSearch size={18} /> Buscar função
        </button>
      </div>
    </Sheet>
  );
}

const MENSAGENS = [
  ["faltar", "Vou faltar ao treino"],
  ["dor", "Estou com dor"],
  ["duvida", "Tenho uma dúvida"],
];

// Mensagens prontas do aluno para o personal (caem na caixa de entrada dele, com aviso no celular).
function FalarComPersonal({ onClose, onVoltar, onConversa, nomeTreinador }) {
  const post = useApiPost();
  const toast = useToast();
  const [enviando, setEnviando] = useState(null);
  const [texto, setTexto] = useState("");

  const enviar = async (tipo, extra) => {
    setEnviando(tipo);
    try {
      await post("/api/mensagem-aluno", { tipo, texto: extra || texto.trim() || undefined });
      toast(`Aviso enviado${nomeTreinador ? ` para ${String(nomeTreinador).split(" ")[0]}` : ""}.`, "ok");
      onClose();
    } catch (err) {
      toast(err.message || "Não foi possível enviar agora.");
      setEnviando(null);
    }
  };

  return (
    <Sheet title="Falar com meu personal" onClose={onClose}>
      <BotaoVoltar onClick={onVoltar}>Voltar</BotaoVoltar>
      <OutlineButton onClick={onConversa} className="!mt-0 mb-3" data-testid="abrir-conversa">Abrir a conversa{nomeTreinador ? ` com ${String(nomeTreinador).split(" ")[0]}` : ""}</OutlineButton>
      <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-2">Ou mande um aviso pronto</div>
      <div className="space-y-2">
        {MENSAGENS.map(([tipo, rotulo]) => (
          <button key={tipo} onClick={() => enviar(tipo)} disabled={!!enviando} className="w-full min-h-[52px] rounded-cartao bg-superficie-2 px-4 text-left font-bold text-corpo flex items-center justify-between disabled:opacity-60">
            {rotulo}
            {enviando === tipo ? <Spinner size={16} /> : <IconSend size={15} color="rgb(var(--cor-texto-2))" />}
          </button>
        ))}
      </div>
      <textarea className={`${inputCls} resize-none mt-3`} rows={2} placeholder="Quer acrescentar algo? (opcional)" aria-label="Recado para o personal" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} />
      <PrimaryButton onClick={() => enviar("outro")} disabled={!!enviando || !texto.trim()}>
        Enviar recado
      </PrimaryButton>
      <div className="text-legenda text-texto-2 mt-2 leading-relaxed">O aviso pronto chega na hora para o seu personal, que responde pela conversa ou no WhatsApp.</div>
    </Sheet>
  );
}

// Gravar a técnica de um exercício: escolhe o exercício do treino de hoje (ou escreve outro) e grava ou envia da galeria.
function TecnicaFolha({ onClose, onVoltar }) {
  const { data: treino } = useTreinoAtribuido();
  const nomes = [...new Set((treino?.treinoHoje?.exercicios || []).map((e) => e.nome).filter(Boolean))].slice(0, 8);
  const [nome, setNome] = useState("");
  useEffect(() => {
    if (!nome && nomes.length) setNome(nomes[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nomes.length]);
  return (
    <Sheet title="Gravar vídeo de técnica" onClose={onClose}>
      {onVoltar && <BotaoVoltar onClick={onVoltar}>Voltar</BotaoVoltar>}
      <div data-testid="tecnica-folha">
        {nomes.length > 0 && (
          <>
            <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-2">Qual exercício?</div>
            <div className="flex flex-wrap gap-2 mb-3">
              {nomes.map((n) => <Chip key={n} ativo={nome === n} onClick={() => setNome(n)}>{n}</Chip>)}
            </div>
          </>
        )}
        <input className={inputCls} placeholder="Ou escreva o exercício" aria-label="Exercício do vídeo" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} />
        <div className="mt-3"><GravarTecnica exercicioNome={nome.trim()} /></div>
      </div>
    </Sheet>
  );
}

// Botão central do aluno: cinco verbos. `inicial` abre direto a ação (a Buscar função usa: cheguei, falar, tecnica).
export function AcoesRapidasAluno({ onClose, aluno, inicial = null }) {
  const navigate = useNavigate();
  const post = useApiPost();
  const toast = useToast();
  const [falando, setFalando] = useState(inicial === "falar");
  const [gravando, setGravando] = useState(inicial === "tecnica");
  // "Cheguei": marca a presença de hoje e avisa o personal.
  const cheguei = async () => {
    onClose();
    try {
      const r = await post("/api/presenca?acao=cheguei");
      toast(r?.jaTinha ? "Você já está marcado hoje." : "Presença marcada. Seu personal foi avisado.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível marcar agora.");
    }
  };
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };

  useEffect(() => {
    if (inicial === "cheguei") cheguei();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gravando) return <TecnicaFolha onClose={onClose} onVoltar={inicial === "tecnica" ? null : () => setGravando(false)} />;
  if (falando) return <FalarComPersonal onClose={onClose} onVoltar={() => setFalando(false)} onConversa={() => ir("/aluno/mensagens")} nomeTreinador={aluno?.treinadorNome} />;

  const age = { cheguei, falar: () => setFalando(true), tecnica: () => setGravando(true) };
  const [principal, ...todas] = ACOES_ALUNO.acoes;
  // "Cheguei" só para quem tem presença: aluno presencial ou o dia de uma aula avulsa contratada.
  const demais = todas.filter((a) => a.id !== "cheguei" || acaoDoTipo("presenca", aluno?.tipo) || aluno?.aulaHoje);
  return (
    <Sheet title="Ações rápidas" onClose={onClose}>
      <div className="escalonar" data-testid="acoes-aluno">
        <button onClick={() => ir(principal.destino)} data-testid={`acao-${principal.id}`} className="toque w-full min-h-[68px] rounded-cartao bg-marca text-sobre-marca flex items-center justify-center gap-2.5 px-4 font-display font-extrabold text-corpo">
          <IconPlay size={20} color="rgb(var(--cor-on-marca))" filled /> {principal.rotulo}
        </button>
        <div className="grid grid-cols-2 gap-2.5 mt-3">
          {demais.map((a) => (
            <Botao key={a.id} icone={ICONES[a.id]} rotulo={a.rotulo} data-testid={`acao-${a.id}`} onClick={() => (a.fazer ? age[a.id]() : ir(a.destino))} />
          ))}
        </div>
      </div>
    </Sheet>
  );
}
