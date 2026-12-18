// Diagnóstico do aluno: o questionário de treino (objetivo, experiência, tempo, local, cuidados...) que alimenta a prescrição automática.
//   GET  /api/diagnostico                 — aluno: { respondido, respondidoEm, respostas, pedir }
//   GET  /api/diagnostico?alunoId=<id>    — personal: o diagnóstico lido para prescrever (perfil, itens com origem e alternativa, avisos)
//   POST /api/diagnostico                 — aluno: { respostas } (tudo opcional; o que ficar em branco vira aviso ao personal)
//   POST /api/diagnostico { acao:'pedir', alunoId } — personal: pede ao aluno que responda (aviso no app e push)
// Regras de leitura em lib/diagnostico.js. É dado de saúde: o aluno só vê o próprio; o personal só vê de aluno dele.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { validar, lerGuardado, perfilDePrescricao, NIVEL_DA_EXPERIENCIA } = require('../lib/diagnostico');
const { lerGuardada, aplicar } = require('../lib/saude');
const { regioesDoTexto } = require('../lib/complementos');
const { efetivas } = require('../lib/regras');
const { notificarAluno, avisarTreinador } = require('../lib/notificar');
const { hojeBR } = require('../lib/agenda');

const erro = (status, msg) => Object.assign(new Error(msg), { status });
const CAMPOS_ALUNO = 'id, treinador_id, nome, nivel, objetivo, modalidade, idade, data_nascimento, genero, rotina, meta_semanal, saude, regras, status';

async function lerDiagnostico(supabase, alunoId) {
  const { data, error } = await supabase.from('diagnosticos_aluno').select('respostas, respondido_em, atualizado_em').eq('aluno_id', alunoId).maybeSingle();
  if (error) throw error;
  return data || null;
}

module.exports = async (req, res) => {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase não configurado' });
    return;
  }
  try {
    const auth = await verifyRequestAuth(req, supabase);
    requireRole(auth, 'aluno', 'treinador');
    const body = req.body || {};

    if (req.method === 'GET') {
      if (auth.role === 'aluno') {
        const [d, { data: trein }, { data: aluno }] = await Promise.all([
          lerDiagnostico(supabase, auth.alunoId),
          supabase.from('treinadores').select('id, regras').eq('id', auth.treinadorId).maybeSingle(),
          supabase.from('alunos').select('id, regras').eq('id', auth.alunoId).maybeSingle(),
        ]);
        res.status(200).json({
          respondido: !!d,
          respondidoEm: d ? d.respondido_em : null,
          respostas: d ? lerGuardado(d.respostas) : {},
          pedir: efetivas(trein, aluno).cadastro.diagnostico,
        });
        return;
      }
      const alunoId = req.query.alunoId;
      if (!alunoId) throw erro(400, 'alunoId é obrigatório');
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
      const [d, { data: aluno }, { data: anamnese }] = await Promise.all([
        lerDiagnostico(supabase, alunoId),
        supabase.from('alunos').select(CAMPOS_ALUNO).eq('id', alunoId).eq('treinador_id', auth.treinadorId).maybeSingle(),
        supabase.from('anamneses').select('termo_aceito, alerta').eq('aluno_id', alunoId).maybeSingle(),
      ]);
      if (!aluno) throw erro(404, 'Aluno não encontrado');
      const leitura = perfilDePrescricao({
        diagnostico: d ? { respostas: d.respostas, respondidoEm: d.respondido_em } : null,
        aluno: { ...aluno, metaSemanal: aluno.meta_semanal },
        ficha: lerGuardada(aluno.saude),
        anamnese,
        hoje: hojeBR(),
      });
      res.status(200).json({ ...leitura, respostas: d ? lerGuardado(d.respostas) : {} });
      return;
    }

    if (req.method === 'POST') {
      if (auth.role === 'treinador') {
        if (body.acao !== 'pedir') throw erro(400, 'Ação inválida.');
        if (!body.alunoId) throw erro(400, 'alunoId é obrigatório');
        await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);
        const r = await notificarAluno(supabase, {
          treinadorId: auth.treinadorId,
          alunoId: body.alunoId,
          titulo: 'Conte sobre o seu treino',
          corpo: 'Seu personal pediu 2 minutos para você responder sobre seu objetivo e sua rotina. Assim ele monta um treino sob medida.',
          tipo: 'diagnostico',
          caminho: '/aluno/diagnostico',
        });
        res.status(200).json({ success: true, enviado: !!r.enviado });
        return;
      }

      const v = validar(body.respostas);
      if (v.erro) throw erro(400, v.erro);
      const agora = new Date().toISOString();
      const { data: aluno, error: eAluno } = await supabase.from('alunos').select(CAMPOS_ALUNO).eq('id', auth.alunoId).maybeSingle();
      if (eAluno) throw eAluno;
      if (!aluno) throw erro(404, 'Aluno não encontrado');
      const existente = await lerDiagnostico(supabase, auth.alunoId);
      const gravacao = { respostas: v.valor, atualizado_em: agora };
      const { error } = existente
        ? await supabase.from('diagnosticos_aluno').update(gravacao).eq('aluno_id', auth.alunoId)
        : await supabase.from('diagnosticos_aluno').insert({ aluno_id: auth.alunoId, respondido_em: agora, ...gravacao });
      if (error) throw error;

      // O que o aluno contou entra na ficha dele sem apagar nada que o personal já definiu: objetivo e nível só se estiverem em branco,
      // e os cuidados (onde dói) só se somam aos da ficha de saúde.
      const ficha = lerGuardada(aluno.saude);
      const cuidados = [...new Set([...(v.valor.cuidados || []).filter((c) => c !== 'nenhum'), ...regioesDoTexto(v.valor.dorTexto)])];
      const novos = cuidados.filter((c) => !ficha.regioes.includes(c));
      const mudancas = {};
      if (!aluno.objetivo && v.valor.objetivo) mudancas.objetivo = v.valor.objetivo;
      if (!aluno.nivel && v.valor.experiencia) mudancas.nivel = NIVEL_DA_EXPERIENCIA[v.valor.experiencia];
      if (novos.length) {
        const r = aplicar(aluno.saude, { regioes: [...ficha.regioes, ...novos] });
        if (r.ficha) mudancas.saude = r.ficha;
      }
      if (Object.keys(mudancas).length) {
        const { error: e2 } = await supabase.from('alunos').update(mudancas).eq('id', auth.alunoId);
        if (e2) throw e2;
      }

      // Avisa o personal só na primeira vez: aluno sem treino cai direto na montagem automática com o diagnóstico.
      if (!existente) {
        const { data: treinos } = await supabase.from('treinos_atribuidos').select('id').eq('aluno_id', auth.alunoId).limit(1);
        const semTreino = !treinos || !treinos.length;
        await avisarTreinador(supabase, aluno.treinador_id, {
          regra: 't_diagnostico',
          alunoId: auth.alunoId,
          titulo: 'Diagnóstico respondido',
          corpo: semTreino ? `${aluno.nome} contou sobre o treino. A periodização já está pronta para você revisar.` : `${aluno.nome} atualizou o diagnóstico de treino.`,
          tipo: 'diagnostico_respondido',
          caminho: semTreino ? `/treinador/alunos/${auth.alunoId}/gerar-plano?auto=1` : `/treinador/alunos/${auth.alunoId}`,
        }).catch(() => {});
      }
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
