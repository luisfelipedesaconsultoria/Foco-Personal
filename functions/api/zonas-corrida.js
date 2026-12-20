// Zonas de corrida (Z1 a Z5 por ritmo e por FC) e VO2 máx. estimado do aluno.
//   GET  /api/zonas-corrida                — aluno: { visivel, ... } (visivel:false quando o personal desligou para ele)
//   GET  /api/zonas-corrida?alunoId=<id>   — personal: as zonas, o VO2, de onde vem cada número e o que ele digitou à mão
//   POST /api/zonas-corrida { alunoId, vamKmh?, vo2Max?, fcRepouso? } — personal: guarda a referência manual (campo vazio ou null apaga)
// A conta fica em lib/zonas-corrida.js. A VAM digitada vale mais que o teste; sem VAM, vale o teste de campo mais recente (Cooper, 2 km, 5 km).
// Não precisa de tabela nova de resultados: os testes vêm do histórico de testes (Evolução > Testes).

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { efetivas } = require('../lib/regras');
const { lerManual } = require('../lib/zonas-corrida');
const { montarZonasDoAluno } = require('../lib/zonas-do-aluno');

const erro = (status, msg) => Object.assign(new Error(msg), { status });

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');

    if (req.method === 'GET') {
      const alunoId = auth.role === 'aluno' ? auth.alunoId : req.query.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      if (auth.role === 'treinador') await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const { data: aluno, error } = await supabase.from('alunos').select('id, treinador_id, fc_max, idade, data_nascimento, regras').eq('id', alunoId).maybeSingle();
      if (error) throw error;
      if (!aluno) throw erro(404, 'Aluno não encontrado');
      if (auth.role === 'aluno') {
        const { data: trein } = await supabase.from('treinadores').select('id, regras').eq('id', aluno.treinador_id).maybeSingle();
        if (!efetivas(trein, aluno).cardio.zonasAluno) {
          res.status(200).json({ visivel: false });
          return;
        }
        const { manual, testes, ...resto } = await montarZonasDoAluno(supabase, aluno);
        res.status(200).json({ visivel: true, ...resto });
        return;
      }
      res.status(200).json({ visivel: true, ...(await montarZonasDoAluno(supabase, aluno)) });
      return;
    }

    if (req.method === 'POST') {
      requireRole(auth, 'treinador');
      const body = req.body || {};
      if (!body.alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);
      const lido = lerManual(body);
      if (lido.erro) throw erro(400, lido.erro);
      const { vamKmh, vo2Max, fcRepouso } = lido.valor;
      if (vamKmh === null && vo2Max === null && fcRepouso === null) {
        const { error } = await supabase.from('corrida_referencia').delete().eq('aluno_id', body.alunoId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('corrida_referencia').upsert({ aluno_id: body.alunoId, treinador_id: auth.treinadorId, vam_kmh: vamKmh, vo2_max: vo2Max, fc_repouso: fcRepouso, atualizado_em: new Date().toISOString() }, { onConflict: 'aluno_id' });
        if (error) throw error;
      }
      const { data: aluno } = await supabase.from('alunos').select('id, treinador_id, fc_max, idade, data_nascimento, regras').eq('id', body.alunoId).maybeSingle();
      res.status(200).json({ success: true, visivel: true, ...(await montarZonasDoAluno(supabase, aluno)) });
      return;
    }

    res.status(405).json({ error: 'Método não permitido' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Erro interno' });
    if (!err.status) console.error(err);
  }
};
