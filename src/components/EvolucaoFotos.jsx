import React, { useMemo, useState } from "react";
import { useAvaliacoes, useAvaliacaoAcoes } from "../hooks/useData";
import { useModeloFotos, lembrarConsentimento, comConsentimento } from "../hooks/useModeloFotos";
import { FormAvaliacao } from "./AvaliacoesFisicas";
import ComparadorFotos from "./ComparadorFotos";
import { Card, Sheet, Spinner, ListaSkeleton, BotaoPequeno } from "./ui";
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
    <button key={f.campo} onClick={() => setVendo({ av, foto: f })} aria-label={`Ver foto ${f.rotulo} de ${formatarDataBR(av.data)}`} className="relative flex-1 min-w-0 aspect-[3/4] rounded-controle overflow-hidden bg-superficie-2">
      {f.url ? <img src={f.url} alt={f.rotulo} loading="lazy" className="w-full h-full object-cover" /> : <span className="absolute inset-0 flex items-center justify-center text-selo text-texto-2 px-1 text-center">Foto salva, sem pré-visualização</span>}
      <span className="absolute bottom-0 inset-x-0 text-selo font-bold text-white bg-black/55 py-0.5 text-center truncate">{f.rotulo}</span>
    </button>
  );

  return (
    <section aria-label="Evolução em fotos">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-extrabold text-secao">
              Fotos de acompanhamento
            </div>
            <div className="text-legenda text-texto-2 mt-1 leading-relaxed">
              {rodadas.length ? `${rodadas.length} ${rodadas.length === 1 ? "rodada" : "rodadas"} de fotos, a última em ${formatarDataBR(rodadas[0].data)}.` : `Frente, lado e costas para comparar o antes e o depois. Só o personal vê as fotos, que ficam privadas.`}
            </div>
          </div>
          {rodadas.length > 0 && podeRegistrar && (
            <BotaoPequeno onClick={registrar} disabled={ocupado} className="flex-shrink-0">
              {ocupado ? <Spinner size={14} color="rgb(var(--cor-marca))" /> : "Nova rodada"}
            </BotaoPequeno>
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
                <button onClick={registrar} disabled={ocupado} className={`min-h-[48px] rounded-cartao bg-marca text-sobre-marca font-extrabold text-apoio px-2 disabled:opacity-50 ${modo === "aluno" ? "col-span-2" : ""}`}>
                  {ocupado ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : modo === "aluno" ? "Enviar minhas fotos" : "Registrar fotos"}
                </button>
                {modo === "treinador" && (
                  <button onClick={pedir} disabled={ocupado} className="min-h-[48px] rounded-cartao border-2 border-marca text-marca-texto font-extrabold text-apoio px-2 disabled:opacity-50">
                    Pedir ao aluno
                  </button>
                )}
              </div>
            ) : (
              carregado && <div className="text-apoio text-texto-2 leading-relaxed">Seu treinador ainda não liberou as fotos de acompanhamento. Peça a ele e o botão aparece aqui.</div>
            )}
          </div>
        ) : (
          <>
            <div className="mt-3 space-y-3">
              {rodadas.slice(0, 4).map((av) => (
                <div key={av.id}>
                  <div className="text-legenda font-bold text-texto-2 mb-1">
                    {formatarDataBR(av.data)} · {av.origem === "aluno" ? (modo === "aluno" ? "enviadas por você" : "enviadas pelo aluno") : modo === "aluno" ? "registradas pelo seu treinador" : "registradas por você"}
                  </div>
                  <div className="flex gap-2">{av.fotos.map((f) => miniatura(av, f))}</div>
                </div>
              ))}
              {rodadas.length > 4 && <div className="text-legenda text-texto-2">Mais {rodadas.length - 4} {rodadas.length - 4 === 1 ? "rodada" : "rodadas"} mais antigas aparecem no comparador.</div>}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button onClick={() => setComparando(true)} disabled={rodadas.length < 2} className="min-h-[46px] flex-1 rounded-cartao border-[1.5px] border-linha text-texto font-extrabold text-apoio px-3 disabled:opacity-45 disabled:border-linha disabled:text-texto-2">
                Comparar antes e depois
              </button>
              {modo === "treinador" && (
                <button onClick={pedir} disabled={ocupado} className="min-h-[46px] rounded-cartao border-2 border-linha font-extrabold text-apoio px-3 disabled:opacity-50">
                  Pedir ao aluno
                </button>
              )}
            </div>
            {rodadas.length < 2 && <div className="text-legenda text-texto-2 mt-2 leading-relaxed">Na próxima rodada de fotos {modo === "aluno" ? "você já compara" : "você já compara com esta"}. Use a mesma posição, luz e distância.</div>}
          </>
        )}
      </div>

      {form && <FormAvaliacao key={form.id} modelo={form} aluno={comConsentimento(aluno)} quem={modo} onClose={() => setForm(null)} onSalvar={salvar} />}
      {comparando && <ComparadorFotos avaliacoes={rodadas} onClose={() => setComparando(false)} />}
      {vendo && (
        <Sheet title={`${vendo.foto.rotulo} · ${formatarDataBR(vendo.av.data)}`} onClose={() => setVendo(null)}>
          {vendo.foto.url ? <img src={vendo.foto.url} alt={`${vendo.foto.rotulo}, ${formatarDataBR(vendo.av.data)}`} className="w-full max-h-[68vh] object-contain rounded-cartao bg-superficie-2" /> : <div className="text-corpo text-texto-2">Esta foto está salva, mas não foi possível carregá-la agora. Tente de novo em instantes.</div>}
          <div className="text-legenda text-texto-2 mt-3">Fotos {dono} ficam privadas: só o aluno e o treinador dele veem.</div>
        </Sheet>
      )}
    </section>
  );
}
