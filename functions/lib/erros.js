// Captura de erros (app e jobs) com alerta para a administração.
//  - Uma linha por impressão (erro + rota normalizada): repetição só soma `ocorrencias`.
//  - Alerta (push para a administração) quando o erro é NOVO ou quando volta depois de 24 h sem aviso, com teto de alertas por hora
//    para uma enxurrada de erros diferentes não virar spam.
//  - Nunca derruba quem chamou: qualquer falha aqui vai para o log e some.
//  - Scrub: e-mail, telefone/CPF (sequências de dígitos), tokens e query string saem antes de gravar.
const crypto = require('crypto');
const { pushAdmin } = require('./notificar');

const ORIGENS = ['cliente', 'job'];
const MAX_LINHAS = 3000; // acima disso só se atualiza o que já existe (um atacante não enche a tabela)
const ALERTAS_POR_HORA = 5;
const REAVISO_MS = 24 * 3600 * 1000;

function limpar(texto, max) {
  let t = String(texto == null ? '' : texto);
  t = t
    .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}/g, '[token]') // JWT
    .replace(/\b(Bearer|token|apikey|api_key|senha|password)[=:\s]+[^\s"',;]+/gi, '$1=[oculto]')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/\b\d{8,}\b/g, '[n]') // telefone, CPF, cartão
    .replace(/\+?\d[\d ()-]{9,}\d/g, '[n]');
  return t.slice(0, max);
}

// Rota sem query e sem ids: /treinador/alunos/abc123 -> /treinador/alunos/:id
function rotaNormalizada(rota) {
  return limpar(String(rota || '').split(/[?#]/)[0], 160)
    .split('/')
    .map((p) => (/^(demo-)?[0-9a-f]{6,}(-[0-9a-f]+)*$/i.test(p) || /^\d+$/.test(p) || /^[A-Za-z0-9_-]{20,}$/.test(p) ? ':id' : p))
    .join('/');
}

function primeiraLinhaDaPilha(pilha) {
  const linha = String(pilha || '').split('\n').find((l) => /\bat\b|@|\.jsx?/.test(l)) || '';
  return linha.replace(/:\d+(:\d+)?/g, '').replace(/\?.*$/, '').replace(/[0-9a-f]{8,}/gi, '').trim().slice(0, 160);
}

function impressaoDe({ origem, mensagem, pilha, rota, area }) {
  const base = [origem, area || '', String(mensagem || '').replace(/\d+/g, '#').slice(0, 160), primeiraLinhaDaPilha(pilha), rotaNormalizada(rota)].join('|');
  return crypto.createHash('sha1').update(base).digest('hex').slice(0, 24);
}

async function registrarErro(supabase, dados, { agora = Date.now() } = {}) {
  try {
    if (!supabase || !dados || !ORIGENS.includes(dados.origem) || !String(dados.mensagem || '').trim()) return { gravado: false };
    const limpo = {
      origem: dados.origem,
      area: limpar(dados.area, 40) || null,
      mensagem: limpar(dados.mensagem, 300),
      pilha: limpar(dados.pilha, 1500) || null,
      rota: rotaNormalizada(dados.rota) || null,
      papel: ['aluno', 'treinador', 'admin'].includes(dados.papel) ? dados.papel : null,
      versao: limpar(dados.versao, 40) || null,
    };
    const impressao = impressaoDe({ ...limpo, mensagem: limpo.mensagem, pilha: limpo.pilha });
    const iso = new Date(agora).toISOString();
    const { data: existente } = await supabase.from('erros_sistema').select('id, ocorrencias, avisado_em').eq('impressao', impressao).maybeSingle();

    let alertar = false;
    if (existente) {
      alertar = !existente.avisado_em || agora - Date.parse(existente.avisado_em) > REAVISO_MS;
      await supabase.from('erros_sistema').update({ ocorrencias: (existente.ocorrencias || 1) + 1, ultima_vez: iso, versao: limpo.versao }).eq('id', existente.id);
    } else {
      const { data: todas } = await supabase.from('erros_sistema').select('id').limit(MAX_LINHAS);
      if ((todas || []).length >= MAX_LINHAS) return { gravado: false, motivo: 'cheio' };
      const { error } = await supabase.from('erros_sistema').insert({ impressao, ...limpo, primeira_vez: iso, ultima_vez: iso });
      if (error) return { gravado: false };
      alertar = true;
    }

    if (alertar) {
      const desde = new Date(agora - 3600 * 1000).toISOString();
      const { data: recentes } = await supabase.from('erros_sistema').select('id').gte('avisado_em', desde);
      if ((recentes || []).length < ALERTAS_POR_HORA) {
        await supabase.from('erros_sistema').update({ avisado_em: iso }).eq('impressao', impressao);
        const titulo = limpo.origem === 'job' ? 'Falha em tarefa automática' : 'Erro novo no app';
        await pushAdmin(supabase, { titulo, corpo: `${limpo.area ? `${limpo.area}: ` : ''}${limpo.mensagem}`.slice(0, 140), caminho: '/admin/registro' });
      }
    }
    return { gravado: true, novo: !existente };
  } catch (err) {
    console.error('Erro não registrado:', err && err.message);
    return { gravado: false };
  }
}

async function listarErros(supabase, { limite = 50 } = {}) {
  const n = Math.min(Math.max(parseInt(limite, 10) || 50, 1), 200);
  const { data, error } = await supabase.from('erros_sistema').select('id, origem, area, mensagem, rota, papel, versao, ocorrencias, primeira_vez, ultima_vez').order('ultima_vez', { ascending: false }).limit(n);
  if (error) throw error;
  return (data || []).map((e) => ({ id: e.id, origem: e.origem, area: e.area, mensagem: e.mensagem, rota: e.rota, papel: e.papel, versao: e.versao, ocorrencias: e.ocorrencias, primeiraVez: e.primeira_vez, ultimaVez: e.ultima_vez }));
}

module.exports = { registrarErro, listarErros, limpar, rotaNormalizada, impressaoDe, ALERTAS_POR_HORA };
