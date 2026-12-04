import { useCallback } from "react";
import { useApiPost, useModelosAvaliacao } from "./useData";
import { itemDoCatalogo, tipoDoCampo } from "../lib/avaliacoes";

export const CAMPOS_FOTOS = ["foto_frente", "foto_lado", "foto_costas"];
const NOME_MODELO_FOTOS = "Fotos de acompanhamento";

// Modelo "só de fotos" (frente, lado e costas) do treinador. O treinador cria na primeira vez que precisa e depois
// só reaproveita; o aluno usa o que o treinador criou. Assim as fotos são uma avaliação como as outras, sem tela à parte.
export function useModeloFotos() {
  const { data, refetch } = useModelosAvaliacao();
  const post = useApiPost();
  const modelo = (data || []).find((m) => (m.campos || []).length > 0 && m.campos.every((c) => tipoDoCampo(c) === "foto")) || null;

  // Devolve o modelo (cria se ainda não existir).
  const garantir = useCallback(async () => {
    if (modelo) return modelo;
    const campos = CAMPOS_FOTOS.map(itemDoCatalogo);
    const r = await post("/api/modelos-avaliacao", { nome: NOME_MODELO_FOTOS, campos });
    await refetch();
    return { id: r.id, nome: NOME_MODELO_FOTOS, campos };
  }, [modelo, post, refetch]);

  return { modelo, garantir, carregado: !!data };
}

// O app do aluno só atualiza o cadastro (consentimento das fotos) quando recarrega: lembra aqui, nesta sessão,
// de quem acabou de autorizar, para não pedir de novo na foto seguinte.
const consentiram = new Set();
export const lembrarConsentimento = (alunoId) => alunoId && consentiram.add(alunoId);
export const comConsentimento = (aluno) => (aluno && !aluno.consentimentoFotos && consentiram.has(aluno.id) ? { ...aluno, consentimentoFotos: true } : aluno);
