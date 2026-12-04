// Configurações da plataforma guardadas no banco (tabela plataforma_config), editadas pelo admin no app.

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

module.exports = { pixPlataforma };
