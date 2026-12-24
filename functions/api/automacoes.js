// GET  /api/automacoes — configuração das automações do treinador (ligadas ou não e os textos),
//      com o padrão de cada uma. Inclui o interruptor dos lembretes para quem sumiu.
//      `alunosComPush: { comAviso, total }`: quantos alunos ativos têm os avisos (push) ativados no aparelho.
// POST /api/automacoes — { ativo: { pagamento: true, ... }, antecedenciaMin: 30 | 60 | 120, textos: { pagamento_atraso: { titulo, corpo } | null } }
//      (null volta ao texto padrão); dicasDias: [1, 3, 5] (dias da semana, 0 = domingo) em que as dicas do personal saem. Os lembretes para quem sumiu continuam em /api/config-treinador.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, requireRole } = require('../lib/auth-server');
const { REGRAS, TEXTOS, ANTECEDENCIAS, configuracao, validar } = require('../lib/automacoes');
const { lerPaginas } = require('../lib/atividade');

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'treinador');
    const { data: t, error } = await supabase.from('treinadores').select('id, automacoes, lembretes_auto').eq('id', auth.treinadorId).maybeSingle();
    if (error) throw error;
    if (!t) {
      res.status(404).json({ error: 'Treinador não encontrado' });
      return;
    }

    if (req.method === 'POST') {
      const { valor, erro } = validar(t.automacoes, req.body || {});
      if (erro) {
        res.status(400).json({ error: erro });
        return;
      }
      const { error: upErro } = await supabase.from('treinadores').update({ automacoes: valor }).eq('id', t.id);
      if (upErro) throw upErro;
      t.automacoes = valor;
    }

    const cfg = configuracao(t.automacoes);
    // Sem push ativado o aviso vira só feed e o envio é pulado: o personal precisa saber quantos alunos de fato recebem.
    const ativos = await lerPaginas(() => supabase.from('alunos').select('id, push_token').eq('treinador_id', t.id).eq('status', 'ativo'));
    res.status(200).json({
      alunosComPush: { comAviso: ativos.filter((a) => a.push_token).length, total: ativos.length },
      regras: REGRAS.map((r) => ({ id: r.id, grupo: r.grupo, nome: r.nome, descricao: r.descricao, ativo: cfg.ativo[r.id], padrao: r.padrao })),
      antecedenciaMin: cfg.antecedenciaMin,
      antecedencias: ANTECEDENCIAS,
      dicasDias: cfg.dicasDias,
      sumiu: { ativo: !!t.lembretes_auto },
      textos: cfg.textos,
      padroes: TEXTOS,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
