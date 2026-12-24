import React, { useMemo, useState } from "react";
import { Sheet, Chip } from "./ui";
import { formatarDataBR, camposDaAvaliacao, tipoDoCampo } from "../lib/avaliacoes";
import CompartilharImagem from "./CompartilharImagem";
import { identidadeDoAluno } from "../lib/cartaoImagem";
import { useAuth } from "../hooks/useAuth";

// Antes e depois: duas avaliações lado a lado, na mesma posição (frente, lado, costas...).
// Começa com a primeira e a última que têm foto.
export default function ComparadorFotos({ avaliacoes, onClose }) {
  const comFoto = useMemo(() => avaliacoes.filter((a) => a.fotos?.length).sort((a, b) => (a.data < b.data ? -1 : 1)), [avaliacoes]);
  const [antesId, setAntesId] = useState(comFoto[0]?.id);
  const [depoisId, setDepoisId] = useState(comFoto[comFoto.length - 1]?.id);
  const antes = comFoto.find((a) => a.id === antesId);
  const depois = comFoto.find((a) => a.id === depoisId);
  const campos = useMemo(() => {
    const vistos = new Map();
    for (const a of comFoto) for (const f of a.fotos) if (!vistos.has(f.campo)) vistos.set(f.campo, f.rotulo);
    return [...vistos.entries()];
  }, [comFoto]);
  const [campo, setCampo] = useState(campos[0]?.[0]);
  const { role, profile } = useAuth();

  // Variação entre as duas avaliações nas medidas que as duas têm (peso e cintura primeiro).
  const variacoes = useMemo(() => {
    if (!antes || !depois || antes.id === depois.id) return [];
    const numericos = camposDaAvaliacao(depois).filter((c) => tipoDoCampo(c) === "numero" && typeof depois.medidas?.[c.key] === "number" && typeof antes.medidas?.[c.key] === "number");
    numericos.sort((a, b) => (["peso", "cintura"].includes(b.key) ? 1 : 0) - (["peso", "cintura"].includes(a.key) ? 1 : 0));
    return numericos
      .slice(0, 3)
      .map((c) => ({ c, d: Math.round((depois.medidas[c.key] - antes.medidas[c.key]) * 10) / 10 }))
      .filter((x) => x.d !== 0)
      .map(({ c, d }) => ({ rotulo: c.label, valor: `${d > 0 ? "+" : "−"}${String(Math.abs(d)).replace(".", ",")} ${c.unit || ""}`.trim() }));
  }, [antes, depois]);
  const dias = antes && depois ? Math.round((new Date(depois.data) - new Date(antes.data)) / 86400000) : 0;

  const foto = (a) => a?.fotos.find((f) => f.campo === campo);
  const seletor = (valor, onChange, rotulo) => (
    <label className="block text-legenda font-bold text-texto-2">
      {rotulo}
      <select className="w-full min-h-[44px] rounded-controle border border-linha bg-superficie-2 px-3 text-corpo text-texto mt-1" value={valor} onChange={(e) => onChange(e.target.value)}>
        {comFoto.map((a) => (
          <option key={a.id} value={a.id}>
            {formatarDataBR(a.data)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Sheet title="Comparar fotos" onClose={onClose}>
      <div className="fileira mb-3">
        {campos.map(([k, r]) => (
          <Chip key={k} ativo={campo === k} onClick={() => setCampo(k)}>
            {r}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {seletor(antesId, setAntesId, "Antes")}
        {seletor(depoisId, setDepoisId, "Depois")}
        {[antes, depois].map((a, i) => (
          <div key={i} className="aspect-[3/4] rounded-cartao bg-superficie-2 border border-linha overflow-hidden flex items-center justify-center">
            {foto(a)?.url ? <img src={foto(a).url} alt={`${i === 0 ? "Antes" : "Depois"}: ${foto(a).rotulo}`} className="w-full h-full object-cover" /> : <span className="text-legenda text-texto-2 px-3 text-center">{foto(a) ? "Foto salva, sem pré-visualização" : "Sem foto nesta posição"}</span>}
          </div>
        ))}
      </div>
      {role === "aluno" && antes && depois && antes.id !== depois.id && (
        <CompartilharImagem
          tipo="comparativo"
          sensivel
          nomeArquivo="antes-e-depois"
          titulo="Antes e depois"
          className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] text-apoio font-bold text-marca-texto"
          dados={{
            titulo: dias > 0 ? `${dias} dias de evolução` : "Minha evolução",
            antes: { data: formatarDataBR(antes.data) },
            depois: { data: formatarDataBR(depois.data) },
            posicao: foto(depois)?.rotulo || foto(antes)?.rotulo || "",
            variacoes,
            fotos: [foto(antes)?.url || null, foto(depois)?.url || null],
            identidade: identidadeDoAluno(profile?.aluno),
          }}
        />
      )}
      <div className="text-legenda text-texto-2 mt-3 leading-relaxed">Para comparar de verdade: mesma posição, mesma luz e a mesma distância da câmera.</div>
    </Sheet>
  );
}
