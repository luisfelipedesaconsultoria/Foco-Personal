import { useEffect, useRef, useState } from "react";
import { avaliarMeta, META_XP } from "../lib/metas";

const DURACAO_MS = 5500;
const primeiro = (nome) => String(nome || "").trim().split(/\s+/)[0] || "Aluno";

// Comemorações da aula ao vivo: um aluno bate a meta, a turma toda bate a meta, ou a energia da turma passa de um marco.
// Cada coisa é comemorada uma vez só (mesmo que o número oscile depois) e quem já estava acima ao abrir a tela não dispara
// nada. `ativo`: só depois que a aula começa e com a gamificação ligada. `marcos`: quantos marcos a turma já conquistou
// e o nome do último.
export function useCelebracoes({ ativo, participantes, meta, marcos }) {
  const [eventos, setEventos] = useState([]);
  const memoria = useRef({ metas: new Set(), completa: false, marco: -1, base: false });
  const contador = useRef(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const m = memoria.current;
    if (!ativo) {
      memoria.current = { metas: new Set(), completa: false, marco: -1, base: false };
      setEventos((e) => (e.length ? [] : e));
      return;
    }
    const novos = [];
    const batidos = meta ? participantes.filter((p) => avaliarMeta(meta, { calorias: p.calorias, zonasSeg: p.zonasSeg })?.atingida) : [];
    for (const p of batidos) {
      if (m.metas.has(p.id)) continue;
      m.metas.add(p.id);
      if (m.base) novos.push({ tipo: "meta", titulo: `${primeiro(p.nome)} bateu a meta!`, texto: `+${META_XP} XP` });
    }
    const todos = !!meta && participantes.length >= 2 && batidos.length === participantes.length;
    if (todos && !m.completa) {
      m.completa = true;
      if (m.base) novos.push({ tipo: "completa", titulo: "Turma completa!", texto: "Todos bateram a meta da aula" });
    }
    if (marcos && marcos.conquistados > m.marco) {
      if (m.base && m.marco >= 0 && marcos.atual) novos.push({ tipo: "turma", titulo: `A turma chegou em “${marcos.atual.nome}”!`, texto: `${marcos.pontos} pontos de esforço` });
      m.marco = marcos.conquistados;
    } else if (m.marco < 0 && marcos) {
      m.marco = marcos.conquistados;
    }
    m.base = true;
    if (!novos.length) return;
    const comId = novos.map((e) => ({ ...e, id: `c${(contador.current += 1)}` }));
    setEventos((atual) => [...atual, ...comId].slice(-2));
    comId.forEach((e) => {
      timers.current.push(setTimeout(() => setEventos((atual) => atual.filter((x) => x.id !== e.id)), DURACAO_MS));
    });
  }, [ativo, participantes, meta, marcos]);

  return eventos;
}
