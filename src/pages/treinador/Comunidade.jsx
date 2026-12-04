import AbasAlunos from "../../components/AbasAlunos";
import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAlunos } from "../../hooks/useData";
import { Card, Avatar, PrimaryButton, EmptyState, ErrorState, ListaSkeleton, Chip, FeatureGrid, FeatureTile, inputCls } from "../../components/ui";
import { IconUserPlus, IconPeople, IconSearch, IconCamera, IconCheckin } from "../../icons";

const semAcento = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Situação de cada aluno em uma linha: o que o treinador precisa saber para decidir se chama.
export function situacao(a) {
  if (a.status === "inativo") return { chave: "inativo", peso: 5, texto: "Inativo", cor: "rgb(var(--c-muted))" };
  if (a.status === "convite_enviado") return { chave: "convite", peso: 2, texto: "Convite enviado, ainda não entrou", cor: "#C98A1F" };
  if (!a.comTreino) return { chave: "sem-treino", peso: 1, texto: "Sem treino atribuído", cor: "#C98A1F" };
  if (a.diasSemTreinar == null) return { chave: "nunca", peso: 3, texto: "Ainda não treinou", cor: "rgb(var(--c-muted))" };
  if (a.diasSemTreinar >= 7) return { chave: "risco", peso: 0, texto: `Sem treinar há ${a.diasSemTreinar} dias`, cor: "rgb(var(--c-coral))" };
  const texto = a.diasSemTreinar === 0 ? "Treinou hoje" : a.diasSemTreinar === 1 ? "Treinou ontem" : `Treinou há ${a.diasSemTreinar} dias`;
  return { chave: "em-dia", peso: 4, texto, cor: "rgb(var(--c-marca-texto))" };
}

const FILTROS = [
  { valor: "todos", rotulo: "Todos", vale: () => true },
  { valor: "risco", rotulo: "Em risco", vale: (s) => s.chave === "risco" },
  { valor: "sem-treino", rotulo: "Sem treino", vale: (s) => s.chave === "sem-treino" },
  { valor: "convite", rotulo: "Convite pendente", vale: (s) => s.chave === "convite" },
  { valor: "inativo", rotulo: "Inativos", vale: (s) => s.chave === "inativo" },
];

export default function Comunidade() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data: alunos, loading, error, reload } = useAlunos();
  const [busca, setBusca] = useState("");
  const filtro = FILTROS.some((f) => f.valor === params.get("filtro")) ? params.get("filtro") : "todos";

  const linhas = useMemo(() => (alunos || []).map((a) => ({ a, s: situacao(a) })), [alunos]);
  const contagem = useMemo(() => Object.fromEntries(FILTROS.map((f) => [f.valor, linhas.filter((l) => f.vale(l.s)).length])), [linhas]);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
    const vale = FILTROS.find((f) => f.valor === filtro).vale;
    return linhas
      .filter((l) => vale(l.s) && (!termo || semAcento(l.a.nome).includes(termo) || semAcento(l.a.email).includes(termo)))
      .sort((x, y) => x.s.peso - y.s.peso || (y.a.diasSemTreinar || 0) - (x.a.diasSemTreinar || 0) || String(x.a.nome).localeCompare(String(y.a.nome), "pt-BR"));
  }, [linhas, filtro, busca]);

  const escolher = (valor) => setParams(valor === "todos" ? {} : { filtro: valor }, { replace: true });

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <AbasAlunos />
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="font-display text-[1.3125rem] font-bold">Alunos{alunos?.length ? <span className="text-muted font-semibold"> · {alunos.length}</span> : null}</div>
        <PrimaryButton onClick={() => navigate("/treinador/alunos/novo")} className="!mt-0 !w-auto px-4 !min-h-[44px] !text-[0.8125rem]">
          <IconUserPlus size={16} color="rgb(var(--c-on-marca))" /> Cadastrar aluno
        </PrimaryButton>
      </div>

      <FeatureGrid>
        <FeatureTile icon={IconCheckin} label="Avaliação livre" sublabel="Escolha o que incluir" accent="#5FA8FF" onClick={() => navigate("/treinador/modelos?novo=livre")} />
        <FeatureTile icon={IconCamera} label="Avaliação por fotos" sublabel="Acompanhe a evolução" accent="#FF8A3D" onClick={() => navigate("/treinador/modelos?novo=fotos")} />
      </FeatureGrid>

      {(alunos?.length || 0) > 0 && (
        <>
          <div className="relative mt-4">
            <IconSearch size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input className={`${inputCls} pl-10`} type="search" placeholder="Buscar aluno por nome ou e-mail" aria-label="Buscar aluno" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-[18px] px-[18px] mt-3 pb-1" role="group" aria-label="Filtrar alunos">
            {FILTROS.filter((f) => f.valor === "todos" || contagem[f.valor] > 0 || filtro === f.valor).map((f) => (
              <Chip key={f.valor} ativo={filtro === f.valor} onClick={() => escolher(f.valor)}>
                {f.rotulo} {contagem[f.valor] > 0 || f.valor === "todos" ? `(${contagem[f.valor]})` : ""}
              </Chip>
            ))}
          </div>
        </>
      )}

      <div className="mt-4">
        {loading ? (
          <ListaSkeleton />
        ) : error && !alunos ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !alunos?.length ? (
          <EmptyState
            icon={IconPeople}
            title="Nenhum aluno cadastrado"
            description="Cadastre o primeiro: basta nome e WhatsApp. O app gera o link de acesso para você mandar."
            acao={
              <button onClick={() => navigate("/treinador/alunos/novo")} className="mt-3 min-h-[44px] px-5 rounded-full bg-green text-onGreen text-[0.8125rem] font-extrabold">
                Cadastrar aluno
              </button>
            }
          />
        ) : !visiveis.length ? (
          <EmptyState icon={IconSearch} title="Ninguém por aqui" description="Nenhum aluno bate com a busca ou o filtro escolhido." />
        ) : (
          <div className="grid gap-2.5 md:grid-cols-2">
            {visiveis.map(({ a, s }) => (
              <Card
                key={a.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/treinador/alunos/${a.id}`)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate(`/treinador/alunos/${a.id}`)}
                className="w-full flex items-center gap-3 text-left cursor-pointer"
              >
                <Avatar initials={a.nome.slice(0, 2).toUpperCase()} src={a.fotoUrl} />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[0.875rem] truncate">{a.nome}</div>
                  <div className="text-[0.75rem] mt-0.5 font-semibold" style={{ color: s.cor }}>
                    {s.texto}
                  </div>
                  <div className="text-[0.75rem] text-muted capitalize">{a.tipo}</div>
                </div>
                {a.pushAtivo && <span className="text-[0.75rem] font-bold text-greenText bg-greenDim px-2 py-1 rounded-full">PUSH</span>}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
