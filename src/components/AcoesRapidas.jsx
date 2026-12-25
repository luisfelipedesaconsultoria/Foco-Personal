import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, inputCls, PrimaryButton, OutlineButton, Spinner, Chip } from "./ui";
import { useApiPost, useTreinoAtribuido } from "../hooks/useData";
import { useToast } from "./Toast";
import { IconCheckin, IconCard, IconCheck, IconDumbbell, IconMegaphone, IconSend, IconPlay, IconVideo, IconWallet, IconCamera } from "../icons";
import { ACOES_TREINADOR, ACOES_ALUNO } from "../lib/navegacao";
import { vendasLigadas } from "../lib/regras";
import { acaoDoTipo, tipoDe, RAZOES, ROTULOS } from "../lib/tipoAluno";
import BotaoVoltar from "./BotaoVoltar";
import EscolherAluno from "./EscolherAluno";
import { GravarTecnica } from "./treino/TreinoUI";

// Ícone de cada ação do mapa (src/lib/navegacao.js): o mapa diz o que existe; aqui só se escolhe o desenho.
const ICONES = { treino: IconDumbbell, avaliar: IconCheckin, "video-aluno": IconVideo, avisar: IconMegaphone, cobrar: IconCard, vender: IconWallet, comecar: IconPlay, tecnica: IconCamera, cheguei: IconCheck, checkin: IconCheckin, falar: IconSend };

// Só o botão principal da folha tem cor de destaque (efeito Von Restorff): os demais são todos iguais.
function Botao({ icone: Icone, rotulo, onClick, desligado = false, ...rest }) {
  return (
    <button onClick={onClick} aria-disabled={desligado || undefined} className={`toque min-h-[76px] rounded-cartao flex flex-col items-center justify-center gap-1.5 px-1 text-apoio font-bold bg-superficie-2 text-texto ${desligado ? "opacity-60" : ""}`} {...rest}>
      <Icone size={22} />
      <span className="leading-tight text-center">{rotulo}</span>
    </button>
  );
}

// Botão central do personal: os sete verbos que ele repete todo dia, a poucos toques. As que pedem um aluno
// perguntam "Para quem?" mostrando primeiro os recentes. `regras`: o que o personal ligou ou desligou (Vender).
export function AcoesRapidasTreinador({ onClose, regras = null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [acao, setAcao] = useState(null);
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };
  // O aluno escolhido decide o destino: atender e cobrar só valem como o tipo dele permite (lib/tipoAluno.js).
  const escolhido = (a, al) => {
    const tipo = tipoDe(al);
    if (a.id === "atender" && !acaoDoTipo("presenca", tipo) && !al.aulaHoje) {
      toast(`${String(al.nome).split(" ")[0]} é aluno de ${ROTULOS[tipo].toLowerCase()}. ${RAZOES.presenca}`);
      return;
    }
    if (a.id === "cobrar" && !acaoDoTipo("mensalidade", tipo)) {
      ir(`/treinador/vender?aluno=${al.id}`);
      return;
    }
    ir(a.destino(al.id));
  };
  const TODAS = [ACOES_TREINADOR.principal, ...ACOES_TREINADOR.grupos.flatMap((g) => g.acoes)];
  const ACOES = Object.fromEntries(TODAS.map((a) => [a.id, a]));
  const venderLigado = vendasLigadas(regras);

  if (acao) {
    const a = ACOES[acao];
    return (
      <Sheet title={`${a.rotulo}: para quem?`} onClose={onClose}>
        <EscolherAluno onVoltar={() => setAcao(null)} onEscolher={(al) => escolhido(a, al)} geral={a.geral ? { rotulo: "Para todos os alunos", onClick: () => ir(a.geral) } : null} />
      </Sheet>
    );
  }

  return (
    <Sheet title="Ações rápidas" onClose={onClose}>
      <div className="escalonar" data-testid="acoes-treinador">
        <button onClick={() => setAcao(ACOES_TREINADOR.principal.id)} data-testid={`acao-${ACOES_TREINADOR.principal.id}`} className="toque w-full min-h-[68px] rounded-cartao bg-marca text-sobre-marca flex items-center justify-center gap-2.5 px-4 font-display font-extrabold text-corpo">
          <IconPlay size={20} color="rgb(var(--cor-on-marca))" filled /> {ACOES_TREINADOR.principal.rotulo}
        </button>
        {ACOES_TREINADOR.grupos.map((g) => (
          <section key={g.titulo} aria-label={g.titulo}>
            <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mt-4 mb-2">{g.titulo}</div>
            <div className="grid grid-cols-2 gap-2.5">
              {g.acoes.map((a) => {
                const desligado = !!a.recurso && !venderLigado;
                return (
                  <Botao key={a.id} icone={ICONES[a.id]} rotulo={a.rotulo} desligado={desligado} data-testid={`acao-${a.id}`} onClick={() => (desligado ? ir("/treinador/regras") : a.aluno ? setAcao(a.id) : ir(a.destino()))} />
                );
              })}
            </div>
          </section>
        ))}
        {!venderLigado && (
          <div className="mt-3 rounded-cartao border border-linha p-3" data-testid="vender-desligado">
            <div className="text-apoio text-texto-2 leading-snug">{ACOES_TREINADOR.grupos.flatMap((g) => g.acoes).find((a) => a.recurso)?.recurso.desligado}</div>
            <OutlineButton onClick={() => ir("/treinador/regras")} data-testid="ligar-vender">Ligar em Regras</OutlineButton>
          </div>
        )}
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
