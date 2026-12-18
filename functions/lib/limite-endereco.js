// Limite de cadastros por endereço nas rotas públicas (cadastro de aluno e de personal).
// Fica na tabela `tentativas_codigo` (já usada contra adivinhação de código), não na memória: a função roda em várias instâncias
// ao mesmo tempo e a memória de uma não vale para as outras, então um robô que cai em instâncias diferentes passava do limite.
// Cada tentativa de cadastro grava uma linha com ok=true; os erros de código continuam em ok=false (ver api/cadastro-aluno.js).
// O endereço nunca é guardado: só um hash dele com um sal por rota. As linhas antigas saem no job diário (jobs/retencao.js).

const crypto = require('node:crypto');

const HORA_MS = 60 * 60 * 1000;

const hashEndereco = (ip, sal) => crypto.createHash('sha256').update(`${ip || ''}:${sal}`).digest('hex').slice(0, 32);

// Quantas tentativas de cadastro este endereço fez na última hora.
async function cadastrosRecentes(supabase, hash, agora = Date.now()) {
  const desde = new Date(agora - HORA_MS).toISOString();
  const { data } = await supabase.from('tentativas_codigo').select('id').eq('ip_hash', hash).eq('ok', true).gte('created_at', desde);
  return (data || []).length;
}

const anotarCadastro = (supabase, hash) => supabase.from('tentativas_codigo').insert({ ip_hash: hash, ok: true }).then(() => {}, () => {});

// Confere o limite e já conta esta tentativa. Devolve true quando o endereço passou do máximo (a tentativa não é contada).
async function passouDoLimite(supabase, hash, max) {
  if ((await cadastrosRecentes(supabase, hash)) >= max) return true;
  await anotarCadastro(supabase, hash);
  return false;
}

module.exports = { hashEndereco, cadastrosRecentes, anotarCadastro, passouDoLimite, HORA_MS };
