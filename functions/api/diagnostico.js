// Diagnóstico do aluno: o questionário de treino (objetivo, experiência, tempo, local, cuidados...) que alimenta a prescrição automática.
//   GET  /api/diagnostico                 — aluno: { respondido, respondidoEm, respostas, pedir }
//   GET  /api/diagnostico?alunoId=<id>    — personal: o diagnóstico lido para prescrever (perfil, itens com origem e alternativa, avisos)
//   POST /api/diagnostico                 — aluno: { respostas } (tudo opcional; o que ficar em branco vira aviso ao personal)
//   POST /api/diagnostico { acao:'pedir', alunoId } — personal: pede ao aluno que responda (aviso no app e push)
//   POST /api/diagnostico { acao:'pedir-liberacao', alunoId } — personal: pede ao aluno a liberação médica (mensagem pronta, abre a conversa)
//   POST /api/diagnostico { acao:'adaptar', alunoId, dias, regioes?, local? } — personal: confere o treino contra os cuidados, o que o aluno quer evitar e o equipamento de casa; devolve as trocas sugeridas (lib/adaptacao.js)
// Regras de leitura em lib/diagnostico.js. É dado de saúde: o aluno só vê o próprio; o personal só vê de aluno dele.

const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador, requireRole } = require('../lib/auth-server');
const { validar, lerGuardado, perfilDePrescricao, triagemDeSaude, mudancasDoDiagnostico, NIVEL_DA_EXPERIENCIA, LOCAIS } = require('../lib/diagnostico');
const { propor, dadosDoCatalogo, lerDias } = require('../lib/adaptacao');
const { REGIOES } = require('../lib/complementos');
const { idadeAtual } = require('../lib/idade');
const { lerGuardada, aplicar } = require('../lib/saude');
const { regioesDoTexto } = require('../lib/complementos');
const { efetivas } = require('../lib/regras');
const { notificarAluno, avisarTreinador } = require('../lib/notificar');
const { hojeBR } = require('../lib/agenda');
const { aposAnamnese } = require('../lib/testes-pedidos');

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
          supabase.from('alunos').select('id, regras, tipo, idade, data_nascimento').eq('id', auth.alunoId).maybeSingle(),
        ]);
        res.status(200).json({
          respondido: !!d,
          respondidoEm: d ? d.respondido_em : null,
          respostas: d ? lerGuardado(d.respostas) : {},
          pedir: efetivas(trein, aluno).cadastro.diagnostico,
          // Para o formulário mostrar só as perguntas que fazem sentido (quedas a partir dos 60 anos, material de teste para quem é online).
          contexto: { idade: aluno ? idadeAtual(aluno) || aluno.idade || null : null, online: !!aluno && aluno.tipo === 'consultoria' },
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
        aluno: { ...aluno, idade: idadeAtual(aluno) || aluno.idade, metaSemanal: aluno.meta_semanal },
        ficha: lerGuardada(aluno.saude),
        anamnese,
        hoje: hojeBR(),
      });
      res.status(200).json({ ...leitura, respostas: d ? lerGuardado(d.respostas) : {} });
      return;
    }

    if (req.method === 'POST') {
      if (auth.role === 'treinador') {
        if (!['pedir', 'pedir-liberacao', 'adaptar'].includes(body.acao)) throw erro(400, 'Ação inválida.');
        if (!body.alunoId) throw erro(400, 'alunoId é obrigatório');
        await assertAlunoDoTreinador(supabase, auth.treinadorId, body.alunoId);

        if (body.acao === 'adaptar') {
          const dias = lerDias(body.dias);
          if (!dias) throw erro(400, 'Informe os treinos (até 14, com até 40 exercícios cada).');
          const [d, { data: aluno }] = await Promise.all([lerDiagnostico(supabase, body.alunoId), supabase.from('alunos').select('saude').eq('id', body.alunoId).maybeSingle()]);
          const r = d ? lerGuardado(d.respostas) : {};
          const regioes = Array.isArray(body.regioes) ? body.regioes.filter((x) => Object.prototype.hasOwnProperty.call(REGIOES, x)) : lerGuardada(aluno && aluno.saude).regioes;
          const local = LOCAIS.includes(body.local) ? body.local : r.local || null;
          const { infos, candidatos } = await dadosDoCatalogo(supabase, auth.treinadorId, dias);
          const trocas = propor({ dias, infos, candidatos, regioes, evitar: r.evitar, local, equipamentos: r.equipamentos });
          res.status(200).json({ trocas, regioes, analisados: dias.reduce((n, x) => n + x.exercicios.length, 0) });
          return;
        }
        if (body.acao === 'pedir-liberacao') {
          const r = await notificarAluno(supabase, {
            treinadorId: auth.treinadorId,
            alunoId: body.alunoId,
            titulo: 'Liberação médica',
            corpo: 'Para cuidar bem do seu treino, preciso da liberação do seu médico. Pode me mandar o atestado ou o que ele disse?',
            tipo: 'cuidado',
            caminho: '/aluno/mensagens',
          });
          res.status(200).json({ success: true, enviado: !!r.enviado });
          return;
        }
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

      // Avisa o personal: na primeira vez, e depois só quando algo que muda o treino mudou (dor nova, menos dias, outro local...).
      // O aviso leva direto ao que ele faz em seguida: montar a periodização (aluno sem treino) ou adaptar a que já existe.
      const diferencas = existente ? mudancasDoDiagnostico(existente.respostas, v.valor) : [];
      if (!existente || diferencas.length) {
        const [{ data: treinos }, { data: anamnese }] = await Promise.all([
          supabase.from('treinos_atribuidos').select('id, programa').eq('aluno_id', auth.alunoId),
          supabase.from('anamneses').select('termo_aceito, alerta').eq('aluno_id', auth.alunoId).maybeSingle(),
        ]);
        const semTreino = !treinos || !treinos.length;
        const periodizado = (treinos || []).some((t) => t.programa && t.programa.periodizacao && Array.isArray(t.programa.periodizacao.semanas) && t.programa.periodizacao.semanas.length);
        const fichaAgora = lerGuardada(mudancas.saude || aluno.saude);
        const triagem = triagemDeSaude({ condicoes: (v.valor.condicoes || []).filter((c) => c !== 'nenhum'), anamnese, ficha: fichaAgora, idade: idadeAtual(aluno) || aluno.idade, cuidados: fichaAgora.regioes });
        const alerta = triagem.nivel === 'vermelho' ? ' Atenção à saúde: peça a liberação médica antes de intensificar.' : '';
        const caminho = semTreino ? `/treinador/alunos/${auth.alunoId}/gerar-plano?auto=1` : periodizado ? `/treinador/alunos/${auth.alunoId}/gerar-plano?editar=1` : `/treinador/alunos/${auth.alunoId}`;
        const novo = !existente;
        await avisarTreinador(supabase, aluno.treinador_id, {
          regra: 't_diagnostico',
          alunoId: auth.alunoId,
          titulo: novo ? 'Diagnóstico respondido' : 'Perfil atualizado',
          corpo: novo
            ? `${aluno.nome} contou sobre o treino. ${semTreino ? 'A periodização já está pronta para você revisar.' : 'Confira se o treino atual combina com as respostas.'}${alerta}`
            : `${aluno.nome} atualizou o perfil: ${diferencas.join('; ')}.${alerta}`,
          tipo: novo ? 'diagnostico_respondido' : 'diagnostico_atualizado',
          caminho,
        }).catch(() => {});
      }
      // Primeira vez que o aluno responde: o app já sabe quais testes valem e, se ele é online, pede os que faz sozinho em segurança.
      if (!existente) await aposAnamnese(supabase, auth.alunoId).catch((e) => console.error('testes-pedidos:', e.message));
      res.status(200).json({ success: true });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
