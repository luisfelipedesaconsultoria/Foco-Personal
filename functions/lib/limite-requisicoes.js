'use strict';

// Limite de requisições por minuto da API, por sessão e por IP. Em memória, por instância: barra laço infinito e abuso simples
// (o custo da função já é limitado por maxInstances), não é defesa contra ataque distribuído.
//
// "Logado" só vale para quem passa na verificação do token: um texto qualquer no cabeçalho Authorization cai no limite
// sem-login (40/min por IP). Antes, bastava mandar qualquer coisa em Authorization para subir o teto do IP para 3000/min e
// ganhar uma janela por sessão nova a cada texto inventado.

const JANELA_MS = 60 * 1000;
const LIMITE_SESSAO = 300;
const LIMITE_IP_LOGADO = 3000; // estúdio inteiro no mesmo Wi-Fi aparece como um IP só
const LIMITE_IP_ANONIMO = 40;
const VALIDADE_TOKEN_MS = 60 * 1000; // lembra do token já verificado por 1 min (não verifica de novo a cada requisição)

function criarLimitador({ verificar, agora = Date.now } = {}) {
  const janelas = new Map();
  const tokens = new Map();

  function contar(chave, max) {
    const t = agora();
    let j = janelas.get(chave);
    if (!j || j.fim <= t) {
      j = { n: 0, fim: t + JANELA_MS };
      janelas.set(chave, j);
    }
    j.n += 1;
    if (janelas.size > 10000) for (const [k, v] of janelas) if (v.fim <= t) janelas.delete(k);
    return { ok: j.n <= max, espera: Math.max(1, Math.ceil((j.fim - t) / 1000)) };
  }

  // Devolve a identidade da sessão (uid) se o token for verdadeiro; null se não houver ou for inventado.
  async function sessaoDe(authorization) {
    const m = /^Bearer\s+(\S+)$/i.exec(String(authorization || '').trim());
    if (!m || !verificar) return null;
    const token = m[1];
    const t = agora();
    const lembrado = tokens.get(token);
    if (lembrado && lembrado.ate > t) return lembrado.uid;
    try {
      const uid = await verificar(token);
      if (!uid) return null;
      if (tokens.size > 5000) for (const [k, v] of tokens) if (v.ate <= t) tokens.delete(k);
      tokens.set(token, { uid, ate: t + VALIDADE_TOKEN_MS });
      return uid;
    } catch {
      return null;
    }
  }

  return async function limitar(req, res, next) {
    try {
      const uid = await sessaoDe(req.headers.authorization);
      const porSessao = uid ? contar(`s:${uid}`, LIMITE_SESSAO) : { ok: true };
      const porIp = uid ? contar(`ipl:${req.ip}`, LIMITE_IP_LOGADO) : contar(`ips:${req.ip}`, LIMITE_IP_ANONIMO);
      if (!porSessao.ok || !porIp.ok) {
        res.set('Retry-After', String(porSessao.espera || porIp.espera));
        res.status(429).json({ error: 'Muitas requisições em pouco tempo. Aguarde um instante e tente de novo.' });
        return;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { criarLimitador, LIMITE_SESSAO, LIMITE_IP_LOGADO, LIMITE_IP_ANONIMO };
