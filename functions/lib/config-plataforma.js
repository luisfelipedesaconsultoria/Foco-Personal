// Configurações da plataforma guardadas no banco (tabela plataforma_config), editadas pelo admin no app.

const { PRECO_MENSAL, TRIAL_DIAS, CARENCIA_DIAS, definirRegrasDoPlano } = require('./planos');

// Chave Pix que recebe a assinatura dos treinadores. Sem cadastro no app, usa PLATAFORMA_PIX_CHAVE (variável de ambiente).
async function pixPlataforma(supabase) {
  try {
    const { data } = await supabase.from('plataforma_config').select('valor').eq('chave', 'pix_chave').maybeSingle();
    if (data && data.valor) return String(data.valor);
  } catch (err) {
    console.warn('Configuração da plataforma indisponível:', err.message);
  }
  return (process.env.PLATAFORMA_PIX_CHAVE || '').trim() || null;
}

// Regras do plano que o admin pode mudar. Sem cadastro, valem os padrões de lib/planos.js.
//   preco: mensalidade padrão em centavos (de quem não tem valor combinado e dos cadastros novos)
//   trialDias: dias de teste de quem se cadastra sozinho
//   carenciaDias: dias de tolerância depois que o mês pago vence
const PADRAO_PLANO = { preco: PRECO_MENSAL, trialDias: TRIAL_DIAS, carenciaDias: CARENCIA_DIAS };
const LIMITES_PLANO = { preco: [100, 1000000], trialDias: [1, 90], carenciaDias: [0, 30] };
const CHAVES_PLANO = { preco: 'plano_preco', trialDias: 'plano_trial_dias', carenciaDias: 'plano_carencia_dias' };
const ROTULOS_PLANO = { preco: 'O preço do plano', trialDias: 'Os dias de teste', carenciaDias: 'Os dias de carência' };
const VALIDADE_MS = 60 * 1000;

// Confere o que o admin mandou: cada campo vem como número (null = voltar ao padrão). Devolve só os campos presentes.
function validarConfigPlano(entrada) {
  const saida = {};
  for (const campo of Object.keys(CHAVES_PLANO)) {
    if (!entrada || entrada[campo] === undefined) continue;
    if (entrada[campo] === null || entrada[campo] === '') {
      saida[campo] = null;
      continue;
    }
    const n = Number(entrada[campo]);
    const [min, max] = LIMITES_PLANO[campo];
    if (!Number.isInteger(n) || n < min || n > max) {
      const erro = new Error(`${ROTULOS_PLANO[campo]} precisa ficar entre ${campo === 'preco' ? `R$ ${(min / 100).toFixed(2).replace('.', ',')} e R$ ${(max / 100).toFixed(2).replace('.', ',')}` : `${min} e ${max}`}.`);
      erro.status = 400;
      throw erro;
    }
    saida[campo] = n;
  }
  return saida;
}

// Lida a cada pedido do treinador (a situação da assinatura depende da carência), então fica em memória por um minuto.
// A chave é o cliente do banco: cada ambiente (ou teste) tem a sua leitura.
const guardado = new WeakMap();

async function configPlano(supabase) {
  const antigo = guardado.get(supabase);
  if (antigo && Date.now() - antigo.em < VALIDADE_MS) {
    definirRegrasDoPlano(antigo.valor);
    return antigo.valor;
  }
  const valor = { ...PADRAO_PLANO };
  try {
    const { data } = await supabase.from('plataforma_config').select('chave, valor').in('chave', Object.values(CHAVES_PLANO));
    for (const [campo, chave] of Object.entries(CHAVES_PLANO)) {
      const linha = (data || []).find((l) => l.chave === chave);
      if (!linha) continue;
      const n = Number(linha.valor);
      const [min, max] = LIMITES_PLANO[campo];
      if (Number.isInteger(n) && n >= min && n <= max) valor[campo] = n;
    }
  } catch {
    // sem leitura vale o padrão; tenta de novo no próximo pedido
    return valor;
  }
  guardado.set(supabase, { em: Date.now(), valor });
  definirRegrasDoPlano(valor);
  return valor;
}

async function salvarConfigPlano(supabase, mudancas) {
  for (const [campo, valor] of Object.entries(mudancas)) {
    if (valor === null) {
      const { error } = await supabase.from('plataforma_config').delete().eq('chave', CHAVES_PLANO[campo]);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('plataforma_config').upsert({ chave: CHAVES_PLANO[campo], valor: String(valor), atualizado_em: new Date().toISOString() });
      if (error) throw error;
    }
  }
  guardado.delete(supabase);
}

module.exports = { pixPlataforma, configPlano, salvarConfigPlano, validarConfigPlano, PADRAO_PLANO, LIMITES_PLANO };
