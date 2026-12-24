import React, { useState } from "react";
import { PALETA_MARCA, aplicarMarca, salvarTema, temaEfetivo, marcaEmUso } from "../../lib/tema";
import { Abas, Badge, BotaoContorno, BotaoDestrutivo, BotaoPequeno, BotaoTexto, Card, Chip, ConfirmarSheet, Confete, EmptyState, ErrorState, ListaLinhas, LinhaLink, ListaSkeleton, OutlineButton, PrimaryButton, Recolhe, Sheet, Spinner, Tecla } from "../../components/ui";
import Interruptor from "../../components/Interruptor";
import { useToast } from "../../components/Toast";
import { IconBell, IconCheck } from "../../icons";

// Vitrine interna (rota só de desenvolvimento: /dev/componentes). Mostra cada peça fechada de ui.jsx em todos os estados,
// com troca de tema (escuro/claro) e de marca (dourado/azul/qualquer da paleta). Tela nova só se monta com o que está aqui.
function Bloco({ titulo, children }) {
  return (
    <section className="mt-6">
      <h2 className="text-secao font-extrabold mb-2">{titulo}</h2>
      {children}
    </section>
  );
}

export default function Componentes() {
  const toast = useToast();
  const [tema, setTema] = useState(temaEfetivo());
  const [marca, setMarca] = useState(marcaEmUso());
  const [aba, setAba] = useState("a");
  const [chip, setChip] = useState(true);
  const [tecla, setTecla] = useState(3);
  const [lig, setLig] = useState(true);
  const [folha, setFolha] = useState(null);
  const [confete, setConfete] = useState(0);
  const [carregando, setCarregando] = useState(false);

  const trocarTema = (t) => { salvarTema(t); setTema(t); };
  const trocarMarca = (hex) => { aplicarMarca(hex); setMarca(hex); };
  const rodar = () => { setCarregando(true); setTimeout(() => setCarregando(false), 1500); };

  return (
    <div className="min-h-screen bg-fundo text-texto px-[18px] py-6 max-w-[520px] mx-auto pb-24">
      <h1 className="font-display text-titulo">Componentes</h1>
      <p className="text-apoio text-texto-2 mt-1">Peças fechadas × estados × temas × marcas. Só em desenvolvimento.</p>

      <div className="flex gap-2 mt-4" role="group" aria-label="Tema">
        <Chip ativo={tema === "escuro"} onClick={() => trocarTema("escuro")}>Escuro</Chip>
        <Chip ativo={tema === "claro"} onClick={() => trocarTema("claro")}>Claro</Chip>
      </div>
      <div className="flex flex-wrap gap-2 mt-2" role="group" aria-label="Marca">
        {PALETA_MARCA.slice(0, 3).concat(PALETA_MARCA.filter((p) => p.nome === "Azul")).map((p) => (
          <Chip key={p.hex} ativo={marca === p.hex} onClick={() => trocarMarca(p.hex)}>{p.nome}</Chip>
        ))}
      </div>

      <Bloco titulo="Botões">
        <PrimaryButton>Primário (54 px)</PrimaryButton>
        <PrimaryButton seta>Primário com seta</PrimaryButton>
        <PrimaryButton disabled motivo="Preencha o nome para continuar">Desabilitado, com motivo</PrimaryButton>
        <PrimaryButton carregando={carregando} verbo="Salvando…" onClick={rodar}>Carregando (toque)</PrimaryButton>
        <OutlineButton>Secundário (50 px)</OutlineButton>
        <BotaoContorno>Contorno (48 px)</BotaoContorno>
        <BotaoDestrutivo>Destrutivo (só em confirmação)</BotaoDestrutivo>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <BotaoPequeno>Pequeno</BotaoPequeno>
          <BotaoPequeno variante="primario">Pequeno primário</BotaoPequeno>
          <BotaoPequeno variante="destrutivo">Excluir</BotaoPequeno>
          <BotaoPequeno disabled>Desabilitado</BotaoPequeno>
          <BotaoTexto>Texto</BotaoTexto>
        </div>
        <div className="flex gap-2 mt-3" role="group" aria-label="Esforço">
          {[1, 2, 3, 4, 5].map((n) => <Tecla key={n} ativa={tecla === n} onClick={() => setTecla(n)}>{n}</Tecla>)}
        </div>
        <div className="flex gap-2 mt-3">
          <Chip ativo={chip} onClick={() => setChip(!chip)}>Chip ativo</Chip>
          <Chip ativo={!chip} onClick={() => setChip(!chip)}>Chip</Chip>
        </div>
      </Bloco>

      <Bloco titulo="Abas (teto de 5)">
        <Abas abas={[["a", "Resumo"], ["b", "Treino", 3], ["c", "Evolução"], ["d", "Cobrança", 12]]} valor={aba} onChange={setAba} rotulo="Exemplo de abas" />
      </Bloco>

      <Bloco titulo="Cartões e listas">
        <Card>Cartão nível 1</Card>
        <Card featured className="mt-2">Cartão-herói</Card>
        <ListaLinhas className="mt-2">
          <LinhaLink icon={IconBell} titulo="Linha com ícone" sub="Subtítulo de apoio" onClick={() => {}} />
          <LinhaLink icon={IconCheck} titulo="Linha com contagem" badge={9} onClick={() => {}} />
        </ListaLinhas>
        <div className="mt-2"><Recolhe titulo="Bloco recolhível" resumo="Uma linha de resumo">Conteúdo que só aparece ao abrir.</Recolhe></div>
      </Bloco>

      <Bloco titulo="Selos e campos">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Selo</Badge>
          <Interruptor ligado={lig} onChange={setLig} rotulo="Interruptor de exemplo" />
          <Spinner size={20} />
        </div>
      </Bloco>

      <Bloco titulo="Avisos, folhas e comemoração">
        <div className="flex flex-wrap gap-2">
          <BotaoPequeno onClick={() => toast("Algo deu errado. Tente de novo.")}>Toast erro</BotaoPequeno>
          <BotaoPequeno onClick={() => toast("Salvo.", "ok")}>Toast ok</BotaoPequeno>
          <BotaoPequeno onClick={() => toast("Cobrança registrada.", "feito")}>Toast feito</BotaoPequeno>
          <BotaoPequeno onClick={() => toast("Aluno removido.", "ok", { rotulo: "Desfazer", onClick: () => {} })}>Toast com ação</BotaoPequeno>
          <BotaoPequeno onClick={() => setFolha("folha")}>Folha</BotaoPequeno>
          <BotaoPequeno onClick={() => setFolha("confirmar")}>Confirmação</BotaoPequeno>
          <BotaoPequeno onClick={() => setConfete((n) => n + 1)}>Confete (conquista rara)</BotaoPequeno>
        </div>
        {confete > 0 && <Confete key={confete} />}
      </Bloco>

      <Bloco titulo="Vazio, erro e carregando">
        <EmptyState icon={IconBell} title="Nada por aqui ainda" description="Quando houver algo, aparece nesta tela." />
        <ErrorState message="A conexão caiu." onRetry={() => {}} />
        <div className="mt-3"><ListaSkeleton linhas={2} /></div>
      </Bloco>

      {folha === "folha" && (
        <Sheet title="Folha de exemplo" onClose={() => setFolha(null)}>
          <p className="text-corpo text-texto-2">Foco preso, Escape fecha, arrastar a alça fecha e o foco volta ao botão de origem.</p>
          <PrimaryButton onClick={() => setFolha(null)}>Entendi</PrimaryButton>
        </Sheet>
      )}
      {folha === "confirmar" && (
        <ConfirmarSheet titulo="Excluir o treino?" texto="Isso apaga o treino do aluno. Não dá para desfazer." confirmar="Excluir treino" destrutivo onConfirmar={() => setFolha(null)} onCancelar={() => setFolha(null)} />
      )}
    </div>
  );
}
