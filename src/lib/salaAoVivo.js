// Sala de cardio ao vivo sobre o Firebase Realtime Database.
//
// Caminho: salas/<treinadorId>/<código>/{meta, participantes/<alunoId>}
// As regras (database.rules.json) garantem que:
//   - só o treinador dono lê e administra a sala;
//   - o aluno só escreve o próprio nó, só na sala do próprio treinador, e só
//     enquanto a sala não expirou.
// Os dados ao vivo não são guardados: o resumo da sessão vai para a API como
// antes. O módulo do Realtime Database só é baixado quando alguém abre a sala.

import { firebaseApp } from "./firebase";

// 6 caracteres sem 0/O/1/I (evita confusão ao ditar o código), gerados com crypto.
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateRoomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ROOM_ALPHABET[b % ROOM_ALPHABET.length]).join("");
}

export const SALA_DURACAO_MIN = 180; // a sala expira sozinha em 3 horas

async function banco() {
  if (!firebaseApp) throw new Error("Sala ao vivo indisponível: Firebase não configurado.");
  const m = await import("firebase/database");
  return { m, db: m.getDatabase(firebaseApp) };
}

// `criadaEm` (ms) deixa separar duas causas da mesma recusa: sala expirada (passou das 3 horas) e falta de permissão.
export const salaExpirou = (criadaEm, agora = Date.now()) => Number.isFinite(criadaEm) && agora - criadaEm > SALA_DURACAO_MIN * 60000;

function traduzir(err, criadaEm) {
  if (err?.code === "PERMISSION_DENIED" || /permission_denied/i.test(err?.message || "")) {
    if (salaExpirou(criadaEm)) return new Error("A sala desta aula expirou (cada sala dura 3 horas). Peça ao seu personal para abrir uma nova.");
    return new Error("Sem permissão para entrar nesta sala. Confira se você está na conta de aluno do seu personal. Se estiver, peça a ele para abrir a sala de novo.");
  }
  return new Error("Não foi possível falar com a sala ao vivo. Verifique a conexão.");
}

// ---- Treinador ----

export async function criarSala(treinadorId, codigo) {
  const { m, db } = await banco();
  const agora = Date.now();
  try {
    await m.set(m.ref(db, `salas/${treinadorId}/${codigo}/meta`), { criadaEm: agora, expiraEm: agora + SALA_DURACAO_MIN * 60000 });
  } catch (err) {
    throw traduzir(err);
  }
}

// Chama `aoMudar(listaDeParticipantes)` a cada atualização. Devolve a função que para de observar.
export async function observarSala(treinadorId, codigo, aoMudar, aoErro) {
  const { m, db } = await banco();
  const ref = m.ref(db, `salas/${treinadorId}/${codigo}/participantes`);
  return m.onValue(
    ref,
    (snap) => {
      const v = snap.val() || {};
      aoMudar(Object.entries(v).map(([alunoId, d]) => ({ alunoId, ...d })));
    },
    (err) => aoErro?.(traduzir(err))
  );
}

export async function encerrarSala(treinadorId, codigo) {
  const { m, db } = await banco();
  await m.remove(m.ref(db, `salas/${treinadorId}/${codigo}`)).catch(() => {});
}

export async function removerParticipante(treinadorId, codigo, alunoId) {
  const { m, db } = await banco();
  await m.remove(m.ref(db, `salas/${treinadorId}/${codigo}/participantes/${alunoId}`)).catch(() => {});
}

// ---- Aluno ----

// Entra na sala e devolve { enviar(dados), sair() }. Falha com mensagem clara
// se o código estiver errado ou a sala tiver expirado (a regra recusa a escrita).
export async function entrarNaSala({ treinadorId, codigo, alunoId, nome, fcMax, criadaEm }) {
  const { m, db } = await banco();
  const ref = m.ref(db, `salas/${treinadorId}/${codigo}/participantes/${alunoId}`);
  const base = { nome: String(nome || "Aluno").slice(0, 60), iniciais: String(nome || "AL").slice(0, 2).toUpperCase(), fcMax: fcMax || undefined };
  const limpar = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && !Number.isNaN(v)));

  try {
    // Entrada: já grava um primeiro registro (bpm 30 = "ainda sem leitura") para validar o código.
    await m.set(ref, limpar({ ...base, bpm: 30, ts: Date.now(), fonte: "entrada" }));
    m.onDisconnect(ref).remove(); // quedou a conexão: sai da sala sozinho
  } catch (err) {
    throw traduzir(err, criadaEm);
  }

  return {
    enviar: (d) => {
      if (!d || !d.bpm) return;
      m.set(ref, limpar({ ...base, bpm: Math.round(d.bpm), calorias: Math.round(d.calorias || 0), elapsedSec: Math.round(d.elapsedSec || 0), bateria: d.battery ?? undefined, fonte: d.fonte, ts: Date.now() })).catch(() => {});
    },
    sair: async () => {
      await m.onDisconnect(ref).cancel().catch(() => {});
      await m.remove(ref).catch(() => {});
    },
  };
}
