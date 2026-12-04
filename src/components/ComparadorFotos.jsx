import React, { useMemo, useState } from "react";
import { Sheet, Chip } from "./ui";
import { formatarDataBR } from "../lib/avaliacoes";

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

  const foto = (a) => a?.fotos.find((f) => f.campo === campo);
  const seletor = (valor, onChange, rotulo) => (
    <label className="block text-[0.75rem] font-bold text-muted">
      {rotulo}
      <select className="w-full min-h-[44px] rounded-xl border border-line bg-surface2 px-3 text-[0.875rem] text-ink mt-1" value={valor} onChange={(e) => onChange(e.target.value)}>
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
          <div key={i} className="aspect-[3/4] rounded-2xl bg-surface2 border border-line overflow-hidden flex items-center justify-center">
            {foto(a)?.url ? <img src={foto(a).url} alt={`${i === 0 ? "Antes" : "Depois"}: ${foto(a).rotulo}`} className="w-full h-full object-cover" /> : <span className="text-[0.75rem] text-muted px-3 text-center">{foto(a) ? "Foto salva, sem pré-visualização" : "Sem foto nesta posição"}</span>}
          </div>
        ))}
      </div>
      <div className="text-[0.75rem] text-muted mt-3 leading-relaxed">Para comparar de verdade: mesma posição, mesma luz e a mesma distância da câmera.</div>
    </Sheet>
  );
}
