import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, Sheet, inputCls, PrimaryButton, OutlineButton, Spinner, TextoDestacado } from "./ui";
import { useAlunos, useApiPost } from "../hooks/useData";
import { useToast } from "./Toast";
import { ehIOS } from "../lib/pwa";
import { useAuth } from "../hooks/useAuth";
import { IconCheckin, IconCard, IconCheck, IconDumbbell, IconMegaphone, IconCamera, IconHeartbeat, IconUserPlus, IconSearch, IconTrend, IconSend, IconPlay, IconPeople, IconBlocks, IconWallet } from "../icons";
import { ACOES_TREINADOR, ACOES_ALUNO } from "../lib/navegacao";
import { alunoAtivo } from "../lib/situacaoAluno";
import BotaoVoltar from "./BotaoVoltar";
import ComecarTreino from "./ComecarTreino";
import EscolherPeriodizacao from "./periodizacao/EscolherPeriodizacao";

const iniciais = (nome) => String(nome || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Ícone de cada ação do mapa (src/lib/navegacao.js): o mapa diz o que existe; aqui só se escolhe o desenho.
const ICONES = {
  novo: IconUserPlus, convidar: IconPeople, periodizar: IconBlocks, treino: IconDumbbell, avaliar: IconCheckin, aula: IconHeartbeat,
  avisar: IconMegaphone, recado: IconCamera, cobrar: IconCard, vender: IconWallet, avulsa: IconTrend, cheguei: IconCheck, checkin: IconCheckin, falar: IconSend, evolucao: IconTrend, pagar: IconCard, cardio: IconHeartbeat,
};

// Só o botão principal da folha tem cor de destaque (efeito Von Restorff): os demais são todos iguais.
function Botao({ icone: Icone, rotulo, onClick }) {
  return (
    <button onClick={onClick} className={`toque min-h-[76px] rounded-[14px] flex flex-col items-center justify-center gap-1.5 px-1 text-[0.8125rem] font-bold bg-surface2 text-ink`}>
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
  const [periodizando, setPeriodizando] = useState(null); // aluno escolhido em "Periodizar": o popup pergunta treinos ou corrida
  const { profile } = useAuth();
  const vendasAtivas = profile?.treinador?.vendasAtivas !== false;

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
  const TODAS = [ACOES_TREINADOR.principal, ...ACOES_TREINADOR.grupos.flatMap((g) => g.acoes)];
  const ACOES = Object.fromEntries(TODAS.map((a) => [a.id, a]));

  if (periodizando) return <EscolherPeriodizacao alunoId={periodizando.id} nome={String(periodizando.nome || "").split(/\s+/)[0]} modalidade={periodizando.modalidade} onClose={onClose} />;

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
                if (a.id === "periodizar") setPeriodizando(al);
                else ir(a.destino(al.id));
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
      <div className="escalonar" data-testid="acoes-treinador">
        <button onClick={() => setAcao(ACOES_TREINADOR.principal.id)} className="toque w-full min-h-[68px] rounded-[14px] bg-green text-onGreen flex items-center justify-center gap-2.5 px-4 font-display font-extrabold text-[1rem]">
          <IconPlay size={20} color="rgb(var(--c-on-marca))" filled /> {ACOES_TREINADOR.principal.rotulo}
        </button>
        {ACOES_TREINADOR.grupos.filter((g) => !g.vendas || vendasAtivas).map((g) => (
          <section key={g.titulo} aria-label={g.titulo}>
            <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mt-4 mb-2">{g.titulo}</div>
            <div className="grid grid-cols-3 gap-2.5">
              {g.acoes.map((a) => (
                <Botao key={a.id} icone={ICONES[a.id]} rotulo={a.rotulo} onClick={() => (a.aluno ? setAcao(a.id) : ir(a.destino()))} />
              ))}
            </div>
          </section>
        ))}
      </div>
      <TextoDestacado compacto className="mt-4" texto={"Atribuir treino, avaliar e cobrar já abrem com o modelo e o valor combinados com o aluno. Agenda, Atenção, presença e Financeiro estão em Hoje e no menu de baixo."} />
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
  const [comecando, setComecando] = useState(false);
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

  if (comecando) return <ComecarTreino onClose={onClose} />;
  if (falando) return <FalarComPersonal onClose={onClose} onVoltar={() => setFalando(false)} onConversa={() => ir("/aluno/mensagens")} nomeTreinador={aluno?.treinadorNome} />;

  const age = { cheguei, falar: () => setFalando(true) };
  return (
    <Sheet title="Ações rápidas" onClose={onClose}>
      <div className="escalonar" data-testid="acoes-aluno">
        <button onClick={() => setComecando(true)} data-testid="comecar-treino-abrir" className="toque w-full min-h-[68px] rounded-[14px] bg-green text-onGreen flex items-center justify-center gap-2.5 px-4 font-display font-extrabold text-[1rem]">
          <IconPlay size={20} color="rgb(var(--c-on-marca))" filled /> {ACOES_ALUNO.principal.rotulo}
        </button>
        <div className="grid grid-cols-3 gap-2.5 mt-3">
          {ACOES_ALUNO.acoes.filter((a) => !(a.semIOS && ehIOS())).map((a) => (
            <Botao key={a.id} icone={ICONES[a.id]} rotulo={a.rotulo} onClick={() => (a.fazer ? age[a.id]() : ir(a.destino))} />
          ))}
        </div>
      </div>
      <TextoDestacado compacto className="mt-4" texto={"Para mandar um vídeo de correção, comece o treino: cada exercício tem o botão Gravar agora. A agenda e os avisos estão no topo da tela."} />
    </Sheet>
  );
}
