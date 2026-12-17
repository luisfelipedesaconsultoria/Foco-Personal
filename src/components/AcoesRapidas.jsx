import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, Sheet, inputCls, PrimaryButton, OutlineButton, Spinner } from "./ui";
import { useAlunos, useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { ehIOS } from "../lib/pwa";
import { IconCheckin, IconCard, IconCalendar, IconWallet, IconCheck, IconDumbbell, IconMegaphone, IconCamera, IconHeartbeat, IconUserPlus, IconSearch, IconVideo, IconTrend, IconSend, IconPlay, IconBlocks } from "../icons";
import { alunoAtivo } from "../lib/situacaoAluno";
import BotaoVoltar from "./BotaoVoltar";

const iniciais = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Botao({ icone: Icone, rotulo, onClick, destaque }) {
  return (
    <button onClick={onClick} className={`min-h-[84px] rounded-[14px] flex flex-col items-center justify-center gap-1.5 px-1 text-[0.8125rem] font-bold ${destaque ? "bg-greenDim text-greenText" : "bg-surface2 text-ink"}`}>
      <Icone size={22} />
      <span className="leading-tight text-center">{rotulo}</span>
    </button>
  );
}

// Recentes: quem o personal escolheu por último nas ações rápidas (guardado só neste aparelho).
const CHAVE = "recentes:alunos";
const lerRecentes = () => {
  try {
    return JSON.parse(window.localStorage.getItem(CHAVE) || "[]");
  } catch {
    return [];
  }
};
const guardarRecente = (id) => {
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify([id, ...lerRecentes().filter((x) => x !== id)].slice(0, 8)));
  } catch {
    /* sem armazenamento */
  }
};

// Botão central do personal: ações que ele repete todo dia, a poucos toques. As que pedem um aluno
// perguntam "Para quem?" mostrando primeiro os recentes.
export function AcoesRapidasTreinador({ onClose }) {
  const navigate = useNavigate();
  const { data: alunos } = useAlunos();
  const [acao, setAcao] = useState(null);
  const [busca, setBusca] = useState("");

  const ativos = useMemo(() => (alunos || []).filter(alunoAtivo), [alunos]);
  const recentes = useMemo(() => {
    const ids = lerRecentes();
    const dos = ids.map((id) => ativos.find((a) => a.id === id)).filter(Boolean);
    const resto = ativos.filter((a) => !ids.includes(a.id));
    return [...dos, ...resto];
  }, [ativos, acao]);
  const lista = busca.trim() ? ativos.filter((a) => norm(a.nome).includes(norm(busca.trim()))) : recentes.slice(0, 6);

  const ir = (rota) => {
    onClose();
    navigate(rota);
  };
  const ACOES = {
    atender: { rotulo: "Atender agora", icone: IconPlay, destino: (id) => `/treinador/atendimento/${id}` },
    avaliar: { rotulo: "Avaliar", icone: IconCheckin, destino: (id) => `/treinador/alunos/${id}?acao=avaliar` },
    cobrar: { rotulo: "Cobrar", icone: IconCard, destino: (id) => `/treinador/financeiro?nova=1&aluno=${id}` },
    treino: { rotulo: "Atribuir treino", icone: IconDumbbell, destino: (id) => `/treinador/alunos/${id}?acao=treino` },
    avisar: { rotulo: "Avisar", icone: IconMegaphone, destino: (id) => `/treinador/notificacao?aluno=${id}`, geral: "/treinador/notificacao" },
  };

  if (acao) {
    const a = ACOES[acao];
    return (
      <Sheet title={`${a.rotulo}: para quem?`} onClose={onClose}>
        <BotaoVoltar onClick={() => { setAcao(null); setBusca(""); }}>Voltar</BotaoVoltar>
        <div className="relative">
          <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input className={`${inputCls} !pl-11`} placeholder="Buscar aluno" aria-label="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} autoFocus />
        </div>
        <div className="mt-3 space-y-1.5">
          {!busca.trim() && <div className="text-[0.75rem] font-bold uppercase tracking-wide text-muted">Recentes</div>}
          {lista.map((al) => (
            <button
              key={al.id}
              onClick={() => {
                guardarRecente(al.id);
                ir(a.destino(al.id));
              }}
              className="w-full flex items-center gap-3 min-h-[52px] rounded-[14px] bg-surface2 px-3.5 text-left"
            >
              <Avatar initials={iniciais(al.nome)} src={al.fotoUrl} size={34} />
              <span className="font-bold text-[0.9375rem] break-words">{al.nome}</span>
            </button>
          ))}
          {!lista.length && <div className="text-[0.8125rem] text-muted py-3">Nenhum aluno encontrado.</div>}
        </div>
        {a.geral && (
          <OutlineButton onClick={() => ir(a.geral)}>Para todos os alunos</OutlineButton>
        )}
      </Sheet>
    );
  }

  return (
    <Sheet title="Ações rápidas" onClose={onClose}>
      <div className="grid grid-cols-3 gap-2.5">
        <button onClick={() => setAcao("atender")} className="col-span-3 min-h-[68px] rounded-[14px] bg-green text-onGreen flex items-center justify-center gap-2.5 px-4 font-display font-extrabold text-[1rem] toque">
          <IconPlay size={20} color="rgb(var(--c-on-marca))" filled /> Atender aluno agora
        </button>
        <Botao icone={IconCheckin} rotulo="Avaliar" onClick={() => setAcao("avaliar")} destaque />
        <Botao icone={IconCard} rotulo="Cobrar" onClick={() => setAcao("cobrar")} destaque />
        <Botao icone={IconDumbbell} rotulo="Atribuir treino" onClick={() => setAcao("treino")} destaque />
        <Botao icone={IconMegaphone} rotulo="Avisar" onClick={() => setAcao("avisar")} />
        <Botao icone={IconCamera} rotulo="Recado em vídeo" onClick={() => ir("/treinador/recados?novo=1")} />
        <Botao icone={IconUserPlus} rotulo="Novo aluno" onClick={() => ir("/treinador/alunos/novo")} />
        <Botao icone={IconHeartbeat} rotulo="Aula ao vivo" onClick={() => ir("/treinador/cardio")} />
        <Botao icone={IconVideo} rotulo="Correções" onClick={() => ir("/treinador/videos")} />
        <Botao icone={IconTrend} rotulo="Relatório" onClick={() => ir("/treinador/publicar-relatorio")} />
        <Botao icone={IconWallet} rotulo="Financeiro" onClick={() => ir("/treinador/financeiro")} destaque />
        <Botao icone={IconCalendar} rotulo="Agenda" onClick={() => ir("/treinador/agenda")} destaque />
        <Botao icone={IconBlocks} rotulo="Atenção" onClick={() => ir("/treinador/atencao")} />
        <Botao icone={IconCheck} rotulo="Presença de hoje" onClick={() => ir("/treinador/alunos?presenca=1")} destaque />
      </div>
      <div className="text-[0.75rem] text-muted mt-4 leading-relaxed">Avaliar, cobrar e atribuir treino já abrem com o modelo e o valor combinados com o aluno.</div>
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
      <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-2">Ou mande um aviso pronto</div>
      <div className="space-y-2">
        {MENSAGENS.map(([tipo, rotulo]) => (
          <button key={tipo} onClick={() => enviar(tipo)} disabled={!!enviando} className="w-full min-h-[52px] rounded-[14px] bg-surface2 px-4 text-left font-bold text-[0.9375rem] flex items-center justify-between disabled:opacity-60">
            {rotulo}
            {enviando === tipo ? <Spinner size={16} /> : <IconSend size={15} color="rgb(var(--c-muted))" />}
          </button>
        ))}
      </div>
      <textarea className={`${inputCls} resize-none mt-3`} rows={2} placeholder="Quer acrescentar algo? (opcional)" aria-label="Recado para o personal" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} />
      <PrimaryButton onClick={() => enviar("outro")} disabled={!!enviando || !texto.trim()}>
        Enviar recado
      </PrimaryButton>
      <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">O aviso pronto chega na hora para o seu personal, que responde pela conversa ou no WhatsApp.</div>
    </Sheet>
  );
}

// Botão central do aluno.
export function AcoesRapidasAluno({ onClose, aluno }) {
  const navigate = useNavigate();
  const post = useApiPost();
  const toast = useToast();
  const [falando, setFalando] = useState(false);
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

  if (falando) return <FalarComPersonal onClose={onClose} onVoltar={() => setFalando(false)} onConversa={() => ir("/aluno/mensagens")} nomeTreinador={aluno?.treinadorNome} />;

  return (
    <Sheet title="Ações rápidas" onClose={onClose}>
      <div className="grid grid-cols-3 gap-2.5">
        <Botao icone={IconCheck} rotulo="Cheguei" onClick={cheguei} destaque />
        <Botao icone={IconPlay} rotulo="Começar treino" onClick={() => ir("/sessao")} destaque />
        <Botao icone={IconCheckin} rotulo="Check-in" onClick={() => ir("/aluno/checkin")} destaque />
        <Botao icone={IconCard} rotulo="Já paguei" onClick={() => ir("/aluno/pagamentos")} destaque />
        <Botao icone={IconCalendar} rotulo="Agenda" onClick={() => ir("/aluno/agenda")} />
        <Botao icone={IconTrend} rotulo="Avaliação" onClick={() => ir("/aluno/avaliacao?aba=avaliacoes")} />
        <Botao icone={IconCamera} rotulo="Enviar fotos" onClick={() => ir("/aluno/avaliacao")} />
        <Botao icone={IconVideo} rotulo="Vídeo para correção" onClick={() => ir("/sessao")} />
        <Botao icone={IconSend} rotulo="Falar com meu personal" onClick={() => setFalando(true)} />
        {!ehIOS() && <Botao icone={IconHeartbeat} rotulo="Cardio e aula" onClick={() => ir("/aluno/cardio")} />}
      </div>
      <div className="text-[0.75rem] text-muted mt-4 leading-relaxed">Para enviar um vídeo de correção, comece o treino: cada exercício tem o botão Gravar agora.</div>
    </Sheet>
  );
}
