import React, { useState } from "react";
import { Card, PrimaryButton, OutlineButton, Sheet, inputCls, Campo } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { useAuth } from "../hooks/useAuth";
import VitrinePersonal from "./VitrinePersonal";
import DestaquesPersonal from "./DestaquesPersonal";
import { IconArrowUp, IconArrowDown, IconTrash } from "../icons";

const TIPOS = {
  recado: { rotulo: "Recado em vídeo", dica: "Mostra o recado em vídeo mais recente que você enviou." },
  aviso: { rotulo: "Aviso fixado", dica: "Um texto seu, sempre à vista." },
  link: { rotulo: "Link", dica: "Botão para uma página: agenda, loja, indicação." },
};
const BLOCOS = [
  { chave: "numeros", rotulo: "Recebido, em atraso e alunos sumindo" },
  { chave: "passos", rotulo: "Primeiros passos" },
  { chave: "fila", rotulo: "Faixa de atenção" },
];
const MAX = 5;

function Interruptor({ ligado, onChange, rotulo }) {
  return (
    <button role="switch" aria-checked={ligado} aria-label={rotulo} onClick={() => onChange(!ligado)} className={`relative w-[46px] h-[28px] rounded-full flex-shrink-0 transition-colors ${ligado ? "bg-green" : "bg-surface2"}`}>
      <span className={`absolute top-[3px] w-[22px] h-[22px] rounded-full transition-all ${ligado ? "left-[21px] bg-onGreen" : "left-[3px] bg-muted"}`} />
    </button>
  );
}

// Editor de "Meu painel": o que o aluno vê no início (frase, contato, destaques fixados) e quais blocos
// aparecem no início do próprio personal. A foto vem do perfil, logo acima.
export default function EditorVitrine({ treinador }) {
  const post = useApiPost();
  const toast = useToast();
  const { recarregarPerfil } = useAuth();
  const inicial = treinador.vitrine || {};
  const [frase, setFrase] = useState(inicial.frase || "");
  const [cref, setCref] = useState(inicial.cref || "");
  const [whatsapp, setWhatsapp] = useState(inicial.whatsapp || "");
  const [destaques, setDestaques] = useState(() => (Array.isArray(inicial.destaques) ? inicial.destaques : []));
  const [ocultos, setOcultos] = useState(() => (inicial.painel && Array.isArray(inicial.painel.ocultos) ? inicial.painel.ocultos : []));
  const [alunoOcultos, setAlunoOcultos] = useState(() => (inicial.aluno && Array.isArray(inicial.aluno.ocultos) ? inicial.aluno.ocultos : []));
  const [salvando, setSalvando] = useState(false);
  const [previa, setPrevia] = useState(false);

  const rascunho = { frase, cref, whatsapp, destaques, painel: { ocultos }, aluno: { ocultos: alunoOcultos } };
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
        <div className="text-[0.8125rem] text-muted leading-relaxed">Sua foto, seu nome e sua frase abrem o app do aluno. A foto é a do seu perfil, acima.</div>
        <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5 mt-3.5" htmlFor="vit-frase">Frase de apresentação</label>
        <input id="vit-frase" className={inputCls} maxLength={90} placeholder="Treino com método e constância" value={frase} onChange={(e) => setFrase(e.target.value)} />
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5 mt-3" htmlFor="vit-cref">CREF</label>
            <input id="vit-cref" className={inputCls} maxLength={40} placeholder="CREF 012345-G/SP" value={cref} onChange={(e) => setCref(e.target.value)} />
          </div>
          <div>
            <label className="block text-[0.75rem] font-extrabold tracking-wide uppercase text-muted mb-1.5 mt-3" htmlFor="vit-zap">WhatsApp</label>
            <input id="vit-zap" className={inputCls} inputMode="tel" placeholder="(11) 91234-5678" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
          </div>
        </div>
        <div className="text-[0.75rem] text-muted mt-2">Com o WhatsApp preenchido, o aluno ganha o botão "Falar com você".</div>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Destaques do aluno · até {MAX}</div>
      <div className="space-y-2.5">
        {destaques.map((d, i) => (
          <Card key={d.id} className="!p-3.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-bold text-[0.875rem]">{TIPOS[d.tipo]?.rotulo}</div>
                {d.tipo === "recado" && <div className="text-[0.75rem] text-muted">{TIPOS.recado.dica}</div>}
              </div>
              <button onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className="w-10 h-10 flex items-center justify-center text-muted disabled:opacity-30"><IconArrowUp size={16} /></button>
              <button onClick={() => mover(i, 1)} disabled={i === destaques.length - 1} aria-label="Descer" className="w-10 h-10 flex items-center justify-center text-muted disabled:opacity-30"><IconArrowDown size={16} /></button>
              <button onClick={() => setDestaques((l) => l.filter((_, j) => j !== i))} aria-label="Remover destaque" className="w-10 h-10 flex items-center justify-center text-muted"><IconTrash size={16} /></button>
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
              <button key={t} onClick={() => adicionar(t)} className="min-h-[44px] px-4 rounded-full bg-surface2 text-[0.8125rem] font-bold toque">+ {m.rotulo}</button>
            ))}
          </div>
        )}
        {!destaques.length && <div className="text-[0.75rem] text-muted">Sem destaques, o aluno vê só o seu recado em vídeo mais recente (se houver).</div>}
      </div>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Início do aluno</div>
      <Card className="!py-1 !px-3.5">
        <div className="flex items-center gap-3 min-h-[56px]">
          <div className="flex-1 min-w-0">
            <div className="text-[0.875rem] font-semibold">Anéis da semana</div>
            <div className="text-[0.75rem] text-muted">Treinos e cardio contra a meta</div>
          </div>
          <Interruptor ligado={!alunoOcultos.includes("aneis")} onChange={(v) => setAlunoOcultos((o) => (v ? o.filter((x) => x !== "aneis") : [...o, "aneis"]))} rotulo="Anéis da semana" />
        </div>
        <div className="flex items-center gap-3 min-h-[56px] border-t border-line/60">
          <div className="flex-1 min-w-0">
            <div className="text-[0.875rem] font-semibold">Respostas rápidas no chat</div>
            <div className="text-[0.75rem] text-muted">Frases prontas como “Cheguei atrasado”</div>
          </div>
          <Interruptor ligado={!alunoOcultos.includes("respostas")} onChange={(v) => setAlunoOcultos((o) => (v ? o.filter((x) => x !== "respostas") : [...o, "respostas"]))} rotulo="Respostas rápidas no chat" />
        </div>
      </Card>

      <div className="text-[0.75rem] font-bold tracking-wider uppercase text-muted mt-6 mb-2.5">Meu início de personal</div>
      <Card className="!py-1 !px-3.5 divide-y divide-line/60">
        {BLOCOS.map((b) => (
          <div key={b.chave} className="flex items-center gap-3 min-h-[56px]">
            <div className="flex-1 text-[0.875rem] font-semibold">{b.rotulo}</div>
            <Interruptor ligado={!ocultos.includes(b.chave)} onChange={(v) => setOcultos((o) => (v ? o.filter((x) => x !== b.chave) : [...o, b.chave]))} rotulo={b.rotulo} />
          </div>
        ))}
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
