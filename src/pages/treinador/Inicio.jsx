import React, { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useChecklist, useAgenda, usePresenca, useAlunos } from "../../hooks/useData";
import { hojeLocal, horaDe } from "../../lib/agendaUi";
import { aCadaComAbaVisivel } from "../../lib/relogioVisivel";
import { PrimaryButton } from "../../components/ui";
import { NoCampo } from "../../components/Campo";
import { IconChevronRight, IconCheck, IconArrowRight, IconSearch } from "../../icons";
import BuscarFuncao from "../../components/BuscarFuncao";
import { plural } from "../../lib/format";
import { ACOES_TREINADOR } from "../../lib/navegacao";


// "Hoje" tem 4 blocos (decisão do dono, 23/12/2026; ver docs do lote A1): (1) frase do dia + 1 linha de Atenção, no campo;
// (2) o herói "agora" (quem chegou ou o próximo atendimento); (3) a agenda resumida (até 3, presença e "Ver agenda");
// (4) o checklist inicial, só enquanto a conta é nova. Números do mês moram no Financeiro, remarcações, revisões e "sumindo" em Atenção,
// eventos futuros na Agenda. O que não cabe aqui só mudou de casa; nada saiu do produto.
export default function Inicio() {
  const { atencao, treinador } = useOutletContext();
  const navigate = useNavigate();
  const [buscando, setBuscando] = useState(false);
  const rCheck = useChecklist();
  const { data: check } = rCheck;
  // Só mostra o que depende dos dados quando eles chegaram (antes aparecia "Comece por aqui" por 2 segundos).
  const carregando = atencao.carregando || (rCheck.loading && rCheck.data == null);
  const hojeIso = hojeLocal();
  const rAgenda = useAgenda(hojeIso, hojeIso, null, "treinador");
  const rPresenca = usePresenca(hojeIso);
  const todosHoje = (rAgenda.data?.eventos || []).filter((e) => e.tipo === "agendado");
  const atendimentosHoje = todosHoje.slice(0, 3);
  const treinaramHoje = Object.keys(rPresenca.mapa || {}).length;
  // Quem apertou "Cheguei" hoje, na ordem de chegada. A lista se atualiza sozinha enquanto a tela está aberta.
  const { data: todosAlunos } = useAlunos();
  const refazerPresenca = rPresenca.refetch;
  useEffect(() => {
    return aCadaComAbaVisivel(refazerPresenca, 30000);
  }, [refazerPresenca]);
  const nomeDoAluno = Object.fromEntries((todosAlunos || []).map((a) => [a.id, a.nome]));
  const chegaram = (rPresenca.data?.presentes || [])
    .filter((p) => (p.origens || []).includes("chegada") && nomeDoAluno[p.alunoId])
    .sort((a, b) => String(a.quando || "").localeCompare(String(b.quando || "")))
    .map((p) => ({ alunoId: p.alunoId, nome: nomeDoAluno[p.alunoId], quando: p.quando, emAtendimento: (p.origens || []).includes("atendimento") }));
  const [quemChegou, ...outrosChegaram] = chegaram;
  const agoraMs = Date.now();
  const proximoAtendimento = todosHoje.find((e) => new Date(e.quando).getTime() >= agoraMs - 30 * 60000) || null;

  // Primeiros passos: os cinco trabalhos do personal, só o próximo em uma linha, enquanto a conta é nova. Cada um abre a casa real da função
  // e se marca sozinho quando ela é usada (o servidor confere o que já existe; nada é marcado à mão).
  const semAluno = !(check?.alunos > 0);
  const passos = [
    { feito: !!check?.treinoAtribuido, titulo: semAluno ? "Atender e treinar: cadastre um aluno e atribua um treino" : "Atender e treinar: atribua um treino", ir: semAluno ? "/treinador/alunos/novo" : "/treinador/treinos" },
    { feito: !!check?.avaliacao, titulo: "Avaliar e evoluir: faça uma avaliação", ir: semAluno ? "/treinador/avaliacao-avulsa" : "/treinador/alunos" },
    { feito: !!check?.video, titulo: "Comunicar e reter: grave um vídeo para o aluno", ir: "/treinador/mensagens?aba=enviar&formato=video" },
    { feito: !!check?.cobranca, titulo: check?.pix ? "Vender e cobrar: registre uma cobrança" : "Vender e cobrar: cadastre o Pix e registre uma cobrança", ir: check?.pix ? "/treinador/financeiro" : "/treinador/financeiro#pix" },
    { feito: !!check?.identidade, titulo: "Configurar: escolha a cor da sua marca", ir: "/treinador/perfil" },
  ];
  const concluidos = passos.filter((p) => p.feito).length;
  const proximoPasso = passos.find((p) => !p.feito);

  // Topo (no campo): a agenda do dia em uma frase e uma linha de Atenção, que abre a tela dela.
  const nAtend = todosHoje.length;
  const fraseAgenda = nAtend > 0 ? <>{plural(nAtend, "atendimento", "atendimentos")} hoje.</> : <>Nenhum atendimento hoje.</>;
  const fraseAtencao = atencao.erro ? <>Não consegui conferir a Atenção</> : atencao.total > 0 ? <><b>{plural(atencao.total, "assunto", "assuntos")}</b> {atencao.total === 1 ? "espera" : "esperam"} por você</> : <>Tudo em dia</>;
  const irParaAtencao = () => navigate("/treinador/atencao");

  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <NoCampo>
        <div data-testid="frase-do-dia">
          <p className="frase frase-compacta mt-2 mb-2.5" data-testid="topo-agenda">{fraseAgenda}</p>
          <button
            type="button"
            onClick={irParaAtencao}
            data-testid="topo-atencao"
            aria-label={`Atenção: ${carregando ? "conferindo" : atencao.erro ? "não foi possível conferir" : atencao.total > 0 ? `${plural(atencao.total, "assunto", "assuntos")} ${atencao.total === 1 ? "espera" : "esperam"} por você` : "tudo em dia"}`}
            className="toque f-alerta mb-2.5"
          >
            <span>{carregando ? "Conferindo a Atenção…" : fraseAtencao}</span>
            <IconArrowRight size={20} className="flex-shrink-0" />
          </button>
          <button type="button" onClick={() => setBuscando(true)} className="toque f-busca w-full text-left mb-2.5" data-testid="topo-buscar-funcao">
            <IconSearch size={16} className="flex-shrink-0" />
            <span className="truncate">Buscar função: vídeo, avaliação, Pix…</span>
          </button>
        </div>
      </NoCampo>
      {buscando && <BuscarFuncao papel="treinador" regras={treinador?.regras} onClose={() => setBuscando(false)} />}

      {carregando && (
        <div className="mt-2" aria-busy="true" aria-label="Carregando">
          <div className="h-[190px] rounded-folha bg-superficie animate-pulse" />
          <div className="h-[72px] rounded-cartao bg-superficie animate-pulse mt-4" />
          <div className="h-[74px] rounded-cartao bg-superficie animate-pulse mt-4" />
        </div>
      )}

      <div className="flex flex-col gap-[22px]">
        {!carregando && proximoPasso && (
          <button onClick={() => navigate(proximoPasso.ir)} className="w-full flex items-center gap-3 min-h-[56px] rounded-cartao bg-superficie px-4 text-left toque">
            <span className="w-7 h-7 rounded-selo border-2 border-marca flex items-center justify-center flex-shrink-0">
              <IconCheck size={13} color="rgb(var(--cor-marca))" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-legenda font-bold text-marca-texto">Comece por aqui · {concluidos} de {passos.length}</span>
              <span className="block text-corpo font-bold break-words">{proximoPasso.titulo}</span>
            </span>
            <IconChevronRight size={16} color="rgb(var(--cor-texto-2))" />
          </button>
        )}

        {/* Quem chegou é o herói enquanto houver alguém no local (o "Cheguei" do aluno); sem ninguém, o herói é o próximo atendimento. */}
        {!carregando && quemChegou && (
          <div className="f-agora" data-testid="heroi-chegou">
            <span className="f-pulso">Na academia agora</span>
            <div className="titulo-atleta text-display mt-3 mb-1.5 break-words">{quemChegou.nome}</div>
            <div className="text-apoio text-texto-2 mb-4">Chegou {quemChegou.quando ? `às ${horaDe(quemChegou.quando)}` : "agora"}{quemChegou.emAtendimento ? " · em atendimento" : " · aguardando atendimento"}</div>
            <PrimaryButton seta onClick={() => navigate(`/treinador/atendimento/${quemChegou.alunoId}`)} className="!mt-0">
              {quemChegou.emAtendimento ? "Continuar atendimento" : "Atender agora"}
            </PrimaryButton>
            {!quemChegou.emAtendimento && <div className="text-apoio text-texto-2 mt-2">{ACOES_TREINADOR.principal.detalhe}</div>}
            {outrosChegaram.length > 0 && (
              <div className="mt-3">
                {outrosChegaram.slice(0, 3).map((o) => (
                  <button key={o.alunoId} onClick={() => navigate(`/treinador/atendimento/${o.alunoId}`)} className="w-full min-h-[44px] flex items-center gap-2 text-left text-apoio font-bold toque">
                    <span className="flex-1 min-w-0 break-words">{o.nome} também chegou{o.quando ? ` · ${horaDe(o.quando)}` : ""}</span>
                    <IconChevronRight size={14} />
                  </button>
                ))}
                {outrosChegaram.length > 3 && <div className="text-legenda font-bold text-texto-2">e mais {outrosChegaram.length - 3}</div>}
              </div>
            )}
          </div>
        )}

        {!carregando && !quemChegou && proximoAtendimento && (
          <div className="f-agora" data-testid="heroi-proximo">
            <span className="f-pulso">Próximo · {horaDe(proximoAtendimento.quando)}</span>
            <div className="titulo-atleta text-display mt-3 mb-1.5 break-words">{proximoAtendimento.nome || proximoAtendimento.titulo}</div>
            {proximoAtendimento.nome && proximoAtendimento.titulo && <div className="text-apoio text-texto-2 mb-4 break-words">{proximoAtendimento.titulo}</div>}
            <PrimaryButton seta onClick={() => navigate(proximoAtendimento.destino)} className="!mt-0">Iniciar atendimento</PrimaryButton>
          </div>
        )}

        {!carregando && (
          <section aria-label="Agenda de hoje">
            <div className="f-secao"><h2>Agenda de hoje</h2><button onClick={() => navigate("/treinador/agenda")} className="min-h-[44px] -my-3 toque">Ver agenda</button></div>
            <div className="f-tl mt-2">
              {atendimentosHoje.length === 0 && <div className="text-corpo text-texto-2 pb-2">Nenhum atendimento marcado.</div>}
              {atendimentosHoje.map((e) => (
                <button key={e.id} onClick={() => navigate(e.destino)} className={`h toque ${e === proximoAtendimento ? "on" : ""}`}>
                  <span className="t">{horaDe(e.quando)}</span>
                  <span className="b"><b>{e.nome || e.titulo}</b>{e.nome && e.titulo && <span className="s">{e.titulo}</span>}</span>
                </button>
              ))}
            </div>
            <button onClick={() => navigate("/treinador/alunos?presenca=1")} className="f-linha toque !border-t !border-linha">
              <IconCheck size={20} color="rgb(var(--cor-marca-texto))" />
              <span className="g"><b>Presença de hoje</b></span>
              <span className="text-legenda text-texto-2">{treinaramHoje === 0 ? "ninguém ainda" : `${treinaramHoje} ${treinaramHoje === 1 ? "treinou" : "treinaram"}`}</span>
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
