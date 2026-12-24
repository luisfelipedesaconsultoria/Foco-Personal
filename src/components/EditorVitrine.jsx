import React, { useState } from "react";
import { Card, PrimaryButton, OutlineButton, Sheet, inputCls, Campo, TextoDestacado } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { useAuth } from "../hooks/useAuth";
import VitrinePersonal from "./VitrinePersonal";
import DestaquesPersonal from "./DestaquesPersonal";
import { IconArrowUp, IconArrowDown, IconTrash } from "../icons";

const TIPOS = {
  recado: { rotulo: "Vídeo para o aluno", dica: "Mostra o vídeo para o aluno mais recente que você enviou." },
  aviso: { rotulo: "Aviso fixado", dica: "Um texto seu, sempre à vista." },
  link: { rotulo: "Link", dica: "Botão para uma página: agenda, loja, indicação." },
};
const MAX = 5;

function Interruptor({ ligado, onChange, rotulo }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} onClick={() => onChange(!ligado)} className={`relative w-[46px] h-[28px] rounded-full flex-shrink-0 transition-colors ${ligado ? "bg-marca" : "bg-superficie-2"}`}>
      <span className={`absolute top-[3px] w-[22px] h-[22px] rounded-full transition-all ${ligado ? "left-[21px] bg-sobre-marca" : "left-[3px] bg-texto-2"}`} />
    </button>
  );
}

// Editor de "Meu painel": o que o aluno vê no início (frase, contato, destaques fixados) e o chat dele.
// Os blocos do Hoje e do Início são fixos (A1, 23/12/2026). A foto vem do perfil, logo acima.
export default function EditorVitrine({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const { recarregarPerfil } = useAuth();
  const inicial = treinador.vitrine || {};
  const [frase, setFrase] = useState(inicial.frase || "");
  const [destaques, setDestaques] = useState(() => (Array.isArray(inicial.destaques) ? inicial.destaques : []));
  const [alunoOcultos, setAlunoOcultos] = useState(() => (inicial.aluno && Array.isArray(inicial.aluno.ocultos) ? inicial.aluno.ocultos : []));
  const [salvando, setSalvando] = useState(false);
  const [previa, setPrevia] = useState(false);

  // WhatsApp e CREF vêm de Perfil e marca (acima): o painel os repete como estão naquele momento.
  const contato = () => ({ cref: (treinador.vitrine && treinador.vitrine.cref) || "", whatsapp: (treinador.vitrine && treinador.vitrine.whatsapp) || "" });
  const rascunho = { frase, ...contato(), destaques, aluno: { ocultos: alunoOcultos } };
  const mudar = (i, campos) => setDestaques((l) => l.map((d, j) => (j === i ? { ...d, ...campos } : d)));
  const mover = (i, delta) =>
    setDestaques((l) => {
      const j = i + delta;
      if (j < 0 || j >= l.length) return l;
      const copia = [...l];
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia;
    });
  const adicionar = (tipo) => setDestaques((l) => [...l, { id: `d${Date.now().toString(36)}`, tipo, ativo: true, ...(tipo === "recado" ? {} : { titulo: "", texto: "" }), ...(tipo === "link" ? { url: "", rotulo: "Abrir" } : {}) }]);

  const salvar = async () => {
    setSalvando(true);
    try {
      const r = await post("/api/config-treinador", { vitrine: rascunho });
      treinador.vitrine = r?.vitrine || rascunho;
      await recarregarPerfil?.();
      toast("Painel salvo. Seus alunos já veem a novidade.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar o painel.");
    } finally {
      setSalvando(false);
    }
  };

  const alunoDeExemplo = { nome: "Seu aluno", treinadorNome: treinador.nome, treinadorFotoUrl: treinador.fotoUrl, marca: treinador.marca, vitrine: rascunho };

  return (
    <>
      <Card>
        <TextoDestacado compacto texto={"Sua foto, seu nome e sua frase abrem o app do aluno. A foto e o contato são os do seu perfil, acima."} />
        <label className="block text-legenda font-extrabold tracking-wide uppercase text-texto-2 mb-1.5 mt-3.5" htmlFor="vit-frase">Frase de apresentação</label>
        <input id="vit-frase" className={inputCls} maxLength={90} placeholder="Treino com método e constância" value={frase} onChange={(e) => setFrase(e.target.value)} />
        <div className="text-legenda text-texto-2 mt-2">WhatsApp e CREF ficam em Perfil e marca, logo acima.</div>
      </Card>

      <div className="f-secao mt-6 mb-2.5"><h2>Destaques do aluno · até {MAX}</h2></div>
      <TextoDestacado compacto className="-mt-1 mb-2.5" texto={"O Início do aluno mostra o primeiro destaque ativo. Ponha o mais importante no topo da lista."} />
      <div className="space-y-2.5">
        {destaques.map((d, i) => (
          <Card key={d.id} className="!p-3.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-bold text-corpo">{TIPOS[d.tipo]?.rotulo}</div>
                {d.tipo === "recado" && <div className="text-legenda text-texto-2">{TIPOS.recado.dica}</div>}
              </div>
              <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className="w-10 h-10 flex items-center justify-center text-texto-2 disabled:opacity-30"><IconArrowUp size={16} /></button>
              <button onClick={() => mover(i, 1)} disabled={i === destaques.length - 1} aria-label="Descer" className="w-10 h-10 flex items-center justify-center text-texto-2 disabled:opacity-30"><IconArrowDown size={16} /></button>
              <button onClick={() => setDestaques((l) => l.filter((_, j) => j !== i))} aria-label="Remover destaque" className="w-10 h-10 flex items-center justify-center text-texto-2"><IconTrash size={16} /></button>
              <Interruptor ligado={d.ativo !== false} onChange={(v) => mudar(i, { ativo: v })} rotulo={`Mostrar ${TIPOS[d.tipo]?.rotulo}`} />
            </div>
            {d.tipo !== "recado" && (
              <div className="mt-2.5 space-y-2">
                <Campo rotulo="Título">
                  <input className={inputCls} maxLength={60} placeholder="Ex.: Planos a partir de R$ 99" aria-label="Título do destaque" value={d.titulo || ""} onChange={(e) => mudar(i, { titulo: e.target.value })} />
                </Campo>
                <Campo rotulo="Texto" dica="Opcional.">
                  <textarea className={`${inputCls} resize-none`} rows={2} maxLength={240} placeholder="Uma frase que explica o destaque" aria-label="Texto do destaque" value={d.texto || ""} onChange={(e) => mudar(i, { texto: e.target.value })} />
                </Campo>
                {d.tipo === "link" && (
                  <div className="grid grid-cols-[1fr_110px] gap-2">
                    <Campo rotulo="Endereço do link">
                      <input className={inputCls} inputMode="url" autoCapitalize="none" placeholder="https://..." aria-label="Endereço do link" value={d.url || ""} onChange={(e) => mudar(i, { url: e.target.value })} />
                    </Campo>
                    <Campo rotulo="Botão">
                      <input className={inputCls} maxLength={30} placeholder="Abrir" aria-label="Texto do botão" value={d.rotulo || ""} onChange={(e) => mudar(i, { rotulo: e.target.value })} />
                    </Campo>
                  </div>
                )}
              </div>
            )}
          </Card>
        ))}
        {destaques.length < MAX && (
          <div className="flex gap-2 flex-wrap pt-1" role="group" aria-label="Adicionar destaque">
            {Object.entries(TIPOS).map(([t, m]) => (
              <button key={t} onClick={() => adicionar(t)} className="min-h-[44px] px-4 rounded-controle bg-superficie-2 text-apoio font-bold toque">+ {m.rotulo}</button>
            ))}
          </div>
        )}
        {!destaques.length && <div className="text-legenda text-texto-2">Sem destaques, o aluno vê só o seu recado em vídeo mais recente (se houver).</div>}
      </div>

      <div className="f-secao mt-6 mb-2.5"><h2>Chat do aluno</h2></div>
      <Card className="!py-1 !px-3.5">
        <div className="flex items-center gap-3 min-h-[56px]">
          <div className="flex-1 min-w-0">
            <div className="text-corpo font-semibold">Respostas rápidas no chat</div>
            <div className="text-legenda text-texto-2">Frases prontas como “Cheguei atrasado”</div>
          </div>
          <Interruptor ligado={!alunoOcultos.includes("respostas")} onChange={(v) => setAlunoOcultos((o) => (v ? o.filter((x) => x !== "respostas") : [...o, "respostas"]))} rotulo="Respostas rápidas no chat" />
        </div>
      </Card>

      <PrimaryButton onClick={salvar} disabled={salvando}>{salvando ? "Salvando…" : "Salvar painel"}</PrimaryButton>
      <OutlineButton onClick={() => setPrevia(true)}>Ver como o aluno vê</OutlineButton>

      {previa && (
        <Sheet title="Início do aluno" onClose={() => setPrevia(false)}>
          <div className="space-y-4">
            <VitrinePersonal aluno={alunoDeExemplo} />
            <DestaquesPersonal destaques={destaques} previa />
          </div>
        </Sheet>
      )}
    </>
  );
}
