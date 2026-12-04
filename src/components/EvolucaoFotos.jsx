import React, { useMemo, useState } from "react";
import { useAvaliacoes, useAvaliacaoAcoes } from "../hooks/useData";
import { useModeloFotos, lembrarConsentimento, comConsentimento } from "../hooks/useModeloFotos";
import { FormAvaliacao } from "./AvaliacoesFisicas";
import ComparadorFotos from "./ComparadorFotos";
import { Card, Sheet, Spinner, ListaSkeleton } from "./ui";
import { useToast } from "./Toast";
import { formatarDataBR } from "../lib/avaliacoes";
import { IconCamera } from "../icons";

// "Evolução em fotos": o lugar único das fotos de acompanhamento. Mostra as rodadas de fotos em ordem (a mais
// nova primeiro), abre cada foto em tela cheia, compara antes e depois e permite registrar novas fotos.
// O aluno e o treinador veem a mesma coisa; o treinador também pode pedir as fotos ao aluno.
export default function EvolucaoFotos({ alunoId, modo = "aluno", aluno }) {
  const { data, loading, refetch } = useAvaliacoes(alunoId);
  const { modelo, garantir, carregado } = useModeloFotos();
  const acoes = useAvaliacaoAcoes(alunoId, modo);
  const toast = useToast();
  const [form, setForm] = useState(null); // modelo aberto para registrar
  const [vendo, setVendo] = useState(null); // { av, foto }
  const [comparando, setComparando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const rodadas = useMemo(() => (data || []).filter((a) => a.fotos?.length).sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : a.criadoEm < b.criadoEm ? 1 : -1)), [data]);
  const podeRegistrar = modo === "treinador" || !!modelo;
  const dono = modo === "aluno" ? "suas" : "do aluno";

  const registrar = async () => {
    setOcupado(true);
    try {
      setForm(await garantir());
    } catch (err) {
      toast(err.message || "Não foi possível abrir as fotos.");
    } finally {
      setOcupado(false);
    }
  };

  const pedir = async () => {
    setOcupado(true);
    try {
      const m = await garantir();
      await acoes.pedir(m.id);
      toast("Pedido de fotos enviado ao aluno.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível enviar o pedido.");
    } finally {
      setOcupado(false);
    }
  };

  const salvar = async (corpo) => {
    await acoes.registrar(corpo);
    if (corpo.consentimentoFotos) lembrarConsentimento(aluno?.id);
    toast("Fotos salvas.", "ok");
    setForm(null);
    refetch();
  };

  const miniatura = (av, f) => (
    <button key={f.campo} onClick={() => setVendo({ av, foto: f })} aria-label={`Ver foto ${f.rotulo} de ${formatarDataBR(av.data)}`} className="relative flex-1 min-w-0 aspect-[3/4] rounded-xl overflow-hidden bg-surface2 border border-line">
      {f.url ? <img src={f.url} alt={f.rotulo} loading="lazy" className="w-full h-full object-cover" /> : <span className="absolute inset-0 flex items-center justify-center text-[0.6875rem] text-muted px-1 text-center">Foto salva, sem pré-visualização</span>}
      <span className="absolute bottom-0 inset-x-0 text-[0.625rem] font-bold text-white bg-black/55 py-0.5 text-center truncate">{f.rotulo}</span>
    </button>
  );

  return (
    <section aria-label="Evolução em fotos">
      <Card className="!p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-bold text-[0.9375rem]">
              <IconCamera size={16} color="rgb(var(--c-marca-texto))" /> Evolução em fotos
            </div>
            <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
              {rodadas.length ? `${rodadas.length} ${rodadas.length === 1 ? "rodada" : "rodadas"} de fotos, a última em ${formatarDataBR(rodadas[0].data)}.` : `Frente, lado e costas para comparar o antes e o depois. Só o personal vê as fotos, que ficam privadas.`}
            </div>
          </div>
          {rodadas.length > 0 && podeRegistrar && (
            <button onClick={registrar} disabled={ocupado} className="min-h-[40px] px-3.5 rounded-full bg-green text-onGreen font-extrabold text-[0.75rem] flex-shrink-0 disabled:opacity-50">
              {ocupado ? <Spinner size={14} color="rgb(var(--c-on-marca))" /> : "+ Novas fotos"}
            </button>
          )}
        </div>

        {loading ? (
          <div className="mt-3">
            <ListaSkeleton linhas={1} />
          </div>
        ) : rodadas.length === 0 ? (
          <div className="mt-3">
            {podeRegistrar ? (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={registrar} disabled={ocupado} className={`min-h-[48px] rounded-2xl bg-green text-onGreen font-extrabold text-[0.8125rem] px-2 disabled:opacity-50 ${modo === "aluno" ? "col-span-2" : ""}`}>
                  {ocupado ? <Spinner size={16} color="rgb(var(--c-on-marca))" /> : modo === "aluno" ? "Enviar minhas fotos" : "Registrar fotos"}
                </button>
                {modo === "treinador" && (
                  <button onClick={pedir} disabled={ocupado} className="min-h-[48px] rounded-2xl border-2 border-green text-greenText font-extrabold text-[0.8125rem] px-2 disabled:opacity-50">
                    Pedir ao aluno
                  </button>
                )}
              </div>
            ) : (
              carregado && <div className="text-[0.8125rem] text-muted leading-relaxed">Seu treinador ainda não liberou as fotos de acompanhamento. Peça a ele e o botão aparece aqui.</div>
            )}
          </div>
        ) : (
          <>
            <div className="mt-3 space-y-3">
              {rodadas.slice(0, 4).map((av) => (
                <div key={av.id}>
                  <div className="text-[0.75rem] font-bold text-muted mb-1">
                    {formatarDataBR(av.data)} · {av.origem === "aluno" ? (modo === "aluno" ? "enviadas por você" : "enviadas pelo aluno") : modo === "aluno" ? "registradas pelo seu treinador" : "registradas por você"}
                  </div>
                  <div className="flex gap-1.5">{av.fotos.map((f) => miniatura(av, f))}</div>
                </div>
              ))}
              {rodadas.length > 4 && <div className="text-[0.75rem] text-muted">Mais {rodadas.length - 4} {rodadas.length - 4 === 1 ? "rodada" : "rodadas"} mais antigas aparecem no comparador.</div>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={() => setComparando(true)} disabled={rodadas.length < 2} className="min-h-[46px] flex-1 rounded-2xl border-2 border-green text-greenText font-extrabold text-[0.8125rem] px-3 disabled:opacity-45 disabled:border-line disabled:text-muted">
                Comparar antes e depois
              </button>
              {modo === "treinador" && (
                <button onClick={pedir} disabled={ocupado} className="min-h-[46px] rounded-2xl border-2 border-line font-extrabold text-[0.8125rem] px-3 disabled:opacity-50">
                  Pedir ao aluno
                </button>
              )}
            </div>
            {rodadas.length < 2 && <div className="text-[0.75rem] text-muted mt-2 leading-relaxed">Na próxima rodada de fotos {modo === "aluno" ? "você já compara" : "você já compara com esta"}. Use a mesma posição, luz e distância.</div>}
          </>
        )}
      </Card>

      {form && <FormAvaliacao key={form.id} modelo={form} aluno={comConsentimento(aluno)} quem={modo} onClose={() => setForm(null)} onSalvar={salvar} />}
      {comparando && <ComparadorFotos avaliacoes={rodadas} onClose={() => setComparando(false)} />}
      {vendo && (
        <Sheet title={`${vendo.foto.rotulo} · ${formatarDataBR(vendo.av.data)}`} onClose={() => setVendo(null)}>
          {vendo.foto.url ? <img src={vendo.foto.url} alt={`${vendo.foto.rotulo}, ${formatarDataBR(vendo.av.data)}`} className="w-full max-h-[68vh] object-contain rounded-2xl bg-surface2" /> : <div className="text-[0.875rem] text-muted">Esta foto está salva, mas não foi possível carregá-la agora. Tente de novo em instantes.</div>}
          <div className="text-[0.75rem] text-muted mt-3">Fotos {dono} ficam privadas: só o aluno e o treinador dele veem.</div>
        </Sheet>
      )}
    </section>
  );
}
