// Perfil guardado no aparelho para abrir o app direto na área da pessoa (sem esperar a API acordar).
// Guarda só o que serve para abrir e para o treino sem internet; o resto (e-mail, Pix, cobrança, assinatura, peso, gênero, idade)
// chega pela API a cada abertura e nunca fica no aparelho. Vale 7 dias: depois disso a pessoa passa pela API de novo.

export const CHAVE_PERFIL = "perfil:cache:v2";
export const CHAVE_PERFIL_ANTIGA = "perfil:cache:v1"; // guardava a resposta inteira do /api/me; é apagada
export const VALIDADE_PERFIL_MS = 7 * 24 * 60 * 60 * 1000;

const SO = (obj, campos) => Object.fromEntries(campos.filter((c) => obj[c] !== undefined).map((c) => [c, obj[c]]));

const TREINADOR = ["id", "nome", "marca", "marcaCor", "fotoUrl", "logoUrl", "regras", "gamificacao", "toleranciaAtrasoDias", "somenteLeitura", "vendasAtivas", "vitrine"];
const ALUNO = [
  "id", "nome", "tipo", "status", "treinadorId", "metaSemanal", "fotoUrl", "marca", "marcaCor", "treinadorNome", "treinadorFotoUrl", "treinadorLogoUrl",
  "vitrine", "toleranciaAtrasoDias", "gamificacao", "regras", "combinados", "aceiteCombinados", "termoAceito", "consentimentoFotos", "avaliacaoModeloId",
  "fcMax", "fcMaxAuto", "fcMaxEfetiva", "treinadorWhatsapp",
];

export function perfilMinimo(me) {
  if (!me || !me.role) return null;
  const base = SO(me, ["role", "temSenha", "senhaProvisoria", "aguardando"]);
  if (me.role === "treinador" && me.treinador) return { ...base, treinador: SO(me.treinador, TREINADOR) };
  if (me.role === "aluno" && me.aluno) return { ...base, aluno: SO(me.aluno, ALUNO) };
  if (me.role === "admin") return { ...base, admin: {} };
  return base;
}

// `agora` e `armazenamento` vêm de fora para o teste não depender do navegador.
export function guardarPerfilNo(armazenamento, uid, me, agora = Date.now()) {
  try {
    armazenamento.removeItem(CHAVE_PERFIL_ANTIGA);
    const perfil = perfilMinimo(me);
    if (perfil) armazenamento.setItem(CHAVE_PERFIL, JSON.stringify({ uid, em: agora, perfil }));
  } catch {
    /* sem armazenamento: só perde a abertura rápida */
  }
}

export function lerPerfilDo(armazenamento, uid, agora = Date.now()) {
  try {
    armazenamento.removeItem(CHAVE_PERFIL_ANTIGA);
    const c = JSON.parse(armazenamento.getItem(CHAVE_PERFIL) || "null");
    if (!c || c.uid !== uid || !c.perfil || !c.perfil.role) return null;
    if (typeof c.em !== "number" || agora - c.em > VALIDADE_PERFIL_MS || c.em > agora + 60000) {
      armazenamento.removeItem(CHAVE_PERFIL);
      return null;
    }
    return c.perfil;
  } catch {
    return null;
  }
}

export function esquecerPerfilDo(armazenamento) {
  try {
    armazenamento.removeItem(CHAVE_PERFIL);
    armazenamento.removeItem(CHAVE_PERFIL_ANTIGA);
  } catch {
    /* sem armazenamento */
  }
}
