import React, { useState } from "react";
import { Card, TextoDestacado } from "./ui";
import { useToast } from "./Toast";
import { useApiPost } from "../hooks/useData";
import { PALETA_MARCA, aplicarMarca, MARCA_PADRAO } from "../lib/tema";
import { IconCheck } from "../icons";

// Escolha da cor da marca do treinador: vale para o app dele e para o app dos
// alunos dele. São cores curadas, todas com contraste garantido nos dois temas.
export default function IdentidadeMarca({ corAtual, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const [cor, setCor] = useState((corAtual || MARCA_PADRAO).toUpperCase());
  const [salvando, setSalvando] = useState(false);

  const escolher = async (hex) => {
    const anterior = cor;
    setCor(hex);
    aplicarMarca(hex); // prévia imediata
    setSalvando(true);
    try {
      await post("/api/config-treinador", { marcaCor: hex });
      onSalvo?.(hex);
      toast("Cor da marca salva. Seus alunos já veem o app nessa cor.", "ok");
    } catch (err) {
      setCor(anterior);
      aplicarMarca(anterior);
      toast(err.message || "Não foi possível salvar a cor.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <TextoDestacado compacto texto={"Escolha a cor do seu app. Seus alunos veem o app inteiro nessa cor."} />
      <div className="flex flex-wrap gap-3 mt-3.5" role="radiogroup" aria-label="Cor da marca">
        {PALETA_MARCA.map((p) => (
          <button
            key={p.hex}
            role="radio"
            aria-checked={cor === p.hex}
            aria-label={p.nome}
            disabled={salvando}
            onClick={() => escolher(p.hex)}
            className={`w-12 h-12 rounded-controle flex items-center justify-center border-4 transition-transform active:scale-90 ${cor === p.hex ? "border-texto" : "border-transparent"}`}
            style={{ background: p.hex }}
          >
            {cor === p.hex && <IconCheck size={20} color="rgb(var(--cor-on-marca))" />}
          </button>
        ))}
      </div>
    </Card>
  );
}
