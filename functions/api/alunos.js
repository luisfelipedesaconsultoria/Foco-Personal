// GET  /api/alunos — roster do treinador.
// POST /api/alunos?acao=status — o treinador marca um aluno seu como ativo ou
//      inativo (aluno inativo perde o acesso ao app e sai da contagem).
// POST /api/alunos?acao=excluir — apaga o aluno de vez ({ alunoId, confirmar: 'EXCLUIR' }): dados, arquivos e login.
// POST /api/alunos?acao=aprovar|recusar — aluno que se cadastrou sozinho (status "aguardando"): o personal aprova ({ alunoId, tipo? })
//      e ele entra ativo, ou recusa e ele fica inativo.
// POST /api/alunos?acao=atualizar — o treinador edita os dados de um aluno seu
//      (nome, telefone, tipo, modalidade, nível, data de nascimento (a idade e a FC máxima estimada saem dela), gênero, rotina de treino).
// POST /api/alunos?acao=tipo — reclassifica o tipo (presencial, consultoria ou avulso) de um aluno ({ alunoId, tipo, motivo? }) ou de vários
//      de uma vez ({ alunoIds, tipo, motivo? }); o histórico de tipos fica guardado.
// GET  /api/alunos?acao=tipo-historico&alunoId= — a linha do tempo dos tipos do aluno.
// POST /api/alunos?acao=regras — o treinador decide quais regras valem para um aluno seu
//      ({ alunoId, bloqueio?, falta?, gamificacao?, automacoes?, restaurar? }); null devolve a regra ao padrão dele.

const admin = require('../lib/firebase-admin');
const { getSupabaseAdmin } = require('../lib/supabase-admin');
const { verifyRequestAuth, assertAlunoDoTreinador } = require('../lib/auth-server');
const { apagarAluno } = require('../lib/excluir-aluno');
const { registrarEvento } = require('../lib/eventos');
const { ultimaAtividade } = require('../lib/atividade');
const { situacaoDosAlunos } = require('../lib/situacao-alunos');
const { validarDoAluno, efetivas, combinados, situacaoAceite } = require('../lib/regras');
const { notificarAluno } = require('../lib/notificar');
const { validarTelefone } = require('../lib/telefone');
const { dataDeNascimento, idadeDe, idadeAtual, fcMaxDoAluno } = require('../lib/idade');
const { validarRotina, sincronizarRotina } = require('../lib/rotina');
const { aulasDeHoje } = require('../lib/aula-contratada');
const { hojeBR } = require('../lib/tempo');
const { tipoValido, tipoDe, temMensalidade, planoServeAoTipo, ROTULOS } = require('../lib/tipo-aluno');
const { registrarTipo, mudarTipo, historicoDeTipos } = require('../lib/mudar-tipo');

const MODALIDADES = ['musculacao', 'corrida', 'ambos'];
const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const OBJETIVOS = require('../lib/dicas').OBJETIVOS;
const GENEROS = ['masculino', 'feminino'];

// Monta só os campos enviados e válidos. Devolve { campos } ou { erro }.
function validarEdicao(body) {
  const campos = {};
  if (body.nome !== undefined) {
    const nome = String(body.nome).trim();
    if (!nome || nome.length > 120) return { erro: 'Nome inválido.' };
    campos.nome = nome;
  }
  if (body.telefone !== undefined) {
    const tel = validarTelefone(body.telefone);
    if (tel.erro) return { erro: tel.erro };
    campos.telefone = tel.telefone;
  }
  if (body.tipo !== undefined) {
    if (!tipoValido(body.tipo)) return { erro: 'Tipo de aluno inválido: escolha presencial, consultoria ou avulso.' };
    campos.tipo = body.tipo;
  }
  if (body.modalidade !== undefined) {
    if (body.modalidade && !MODALIDADES.includes(body.modalidade)) return { erro: 'Modalidade inválida.' };
    campos.modalidade = body.modalidade || null;
  }
  if (body.nivel !== undefined) {
    if (body.nivel && !NIVEIS.includes(body.nivel)) return { erro: 'Nível inválido.' };
    campos.nivel = body.nivel || null;
  }
  if (body.objetivo !== undefined) {
    if (body.objetivo && !OBJETIVOS.includes(body.objetivo)) return { erro: 'Objetivo inválido.' };
    campos.objetivo = body.objetivo || null;
  }
  if (body.genero !== undefined) {
    if (body.genero && !GENEROS.includes(body.genero)) return { erro: 'Gênero inválido.' };
    campos.genero = body.genero || null;
  }
  // Meta de peso (kg): com ela a Evolução do aluno projeta o caminho até lá. Vazio apaga a meta.
  if (body.metaPesoKg !== undefined) {
    if (body.metaPesoKg === null || body.metaPesoKg === '') {
      campos.meta_peso_kg = null;
    } else {
      const kg = Math.round(Number(String(body.metaPesoKg).replace(',', '.')) * 10) / 10;
      if (!Number.isFinite(kg) || kg < 20 || kg > 400) return { erro: 'A meta de peso deve ficar entre 20 e 400 kg.' };
      campos.meta_peso_kg = kg;
    }
  }
  if (body.metaSemanal !== undefined) {
    const meta = Math.round(Number(body.metaSemanal));
    if (!Number.isFinite(meta) || meta < 1 || meta > 7) return { erro: 'A meta semanal deve ficar entre 1 e 7 dias.' };
    campos.meta_semanal = meta;
  }
  // Plano de cobrança: valor da mensalidade (centavos), dia do vencimento e se a cobrança é criada sozinha.
  if (body.mensalidadeValor !== undefined) {
    if (body.mensalidadeValor === null || body.mensalidadeValor === '') {
      campos.mensalidade_valor = null;
    } else {
      const v = Math.round(Number(body.mensalidadeValor));
      if (!Number.isFinite(v) || v < 0 || v > 100000000) return { erro: 'Valor da mensalidade inválido.' };
      campos.mensalidade_valor = v;
    }
  }
  // Plano de pagamento escolhido (do catálogo do personal) e de quantos em quantos meses a cobrança é criada.
  if (body.planoPagamentoId !== undefined) {
    const id = body.planoPagamentoId === null || body.planoPagamentoId === '' ? null : String(body.planoPagamentoId);
    if (id !== null && !/^[\w-]{1,24}$/.test(id)) return { erro: 'Plano inválido.' };
    campos.plano_pagamento_id = id;
  }
  if (body.intervaloMeses !== undefined) {
    const m = Math.round(Number(body.intervaloMeses));
    if (![1, 2, 3, 4, 6, 12].includes(m)) return { erro: 'Periodicidade inválida.' };
    campos.intervalo_meses = m;
  }
  if (body.diaVencimento !== undefined) {
    if (body.diaVencimento === null || body.diaVencimento === '') {
      campos.dia_vencimento = null;
    } else {
      const d = Math.round(Number(body.diaVencimento));
      if (!Number.isFinite(d) || d < 1 || d > 28) return { erro: 'O dia do vencimento deve ficar entre 1 e 28.' };
      campos.dia_vencimento = d;
    }
  }
  // Avaliação do aluno: modelo padrão (pronto ou do personal; o servidor confere) e de quanto em quanto tempo repetir.
  if (body.avaliacaoModeloId !== undefined) {
    const id = body.avaliacaoModeloId === null || body.avaliacaoModeloId === '' ? null : String(body.avaliacaoModeloId);
    if (id !== null && (id.length > 40 || !/^[a-z0-9_-]+$/i.test(id))) return { erro: 'Modelo de avaliação inválido.' };
    campos.avaliacao_modelo_id = id;
  }
  if (body.avaliacaoIntervaloDias !== undefined) {
    if (body.avaliacaoIntervaloDias === null || body.avaliacaoIntervaloDias === '') {
      campos.avaliacao_intervalo_dias = null;
    } else {
      const d = Math.round(Number(body.avaliacaoIntervaloDias));
      if (![7, 15, 30, 60, 90].includes(d)) return { erro: 'Intervalo de avaliação inválido.' };
      campos.avaliacao_intervalo_dias = d;
    }
  }
  // FC máxima (batimentos): o app usa 208 - 0,7 x idade quando não há valor.
  if (body.fcMax !== undefined) {
    if (body.fcMax === null || body.fcMax === '') {
      campos.fc_max = null;
    } else {
      const v = Math.round(Number(body.fcMax));
      if (!Number.isFinite(v) || v < 120 || v > 230) return { erro: 'A FC máxima deve ficar entre 120 e 230 bpm.' };
      campos.fc_max = v;
    }
  }
  if (body.cobrancaAuto !== undefined) {
    if (typeof body.cobrancaAuto !== 'boolean') return { erro: 'cobrancaAuto deve ser true ou false.' };
    campos.cobranca_auto = body.cobrancaAuto;
  }
  // Data de nascimento (AAAA-MM-DD): a idade e a FC máxima estimada saem dela (e o aviso de aniversário também). Com a data,
  // a idade digitada é ignorada: a que vale é a calculada, que muda sozinha no aniversário.
  if (body.dataNascimento !== undefined) {
    if (body.dataNascimento === null || body.dataNascimento === '') {
      campos.data_nascimento = null;
    } else {
      const d = dataDeNascimento(body.dataNascimento);
      if (!d) return { erro: 'Data de nascimento inválida.' };
      const idade = idadeDe(d);
      if (idade === null || idade < 10 || idade > 100) return { erro: 'A idade pela data de nascimento deve ficar entre 10 e 100 anos.' };
      campos.data_nascimento = d;
      campos.idade = idade;
    }
  }
  if (body.idade !== undefined && campos.idade === undefined) {
    if (body.idade === null || body.idade === '') {
      campos.idade = null;
    } else {
      const idade = Math.round(Number(body.idade));
      if (!Number.isFinite(idade) || idade < 10 || idade > 100) return { erro: 'Idade deve estar entre 10 e 100.' };
      campos.idade = idade;
    }
  }
  // Organização própria do treinador: nunca aparece pro aluno (api/me.js não lê estas colunas).
  if (body.tags !== undefined) {
    const lista = Array.isArray(body.tags) ? body.tags : [];
    const tags = [...new Set(lista.map((t) => String(t).trim()).filter(Boolean))].slice(0, 10);
    if (tags.some((t) => t.length > 24)) return { erro: 'Cada tag pode ter até 24 caracteres.' };
    campos.tags = tags;
  }
  if (body.notaPrivada !== undefined) {
    const nota = String(body.notaPrivada || '').trim();
    if (nota.length > 2000) return { erro: 'A nota pode ter até 2000 caracteres.' };
    campos.nota_privada = nota || null;
  }
  return { campos };
}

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
    if (auth.role !== 'treinador') {
      res.status(403).json({ error: 'Só o treinador pode ver o roster' });
      return;
    }

    if (req.method === 'GET' && req.query.acao === 'tipo-historico') {
      const alvo = String(req.query.alunoId || '');
      if (!/^[A-Za-z0-9_-]{1,60}$/.test(alvo)) {
        res.status(400).json({ error: 'Aluno inválido.' });
        return;
      }
      await assertAlunoDoTreinador(supabase, auth.treinadorId, alvo);
      res.status(200).json({ historico: await historicoDeTipos(supabase, { treinadorId: auth.treinadorId, alunoId: alvo }) });
      return;
    }

    // Reclassificar o tipo de um aluno ou de vários de uma vez ({ alunoId } ou { alunoIds }, tipo, motivo?).
    if (req.method === 'POST' && req.query.acao === 'tipo') {
      const b = req.body || {};
      const ids = Array.isArray(b.alunoIds) ? b.alunoIds : b.alunoId ? [b.alunoId] : [];
      const r = await mudarTipo(supabase, { treinadorId: auth.treinadorId, alunoIds: ids, tipo: b.tipo, motivo: b.motivo });
      if (r.erro) {
        res.status(400).json({ error: r.erro });
        return;
      }
      res.status(200).json({ success: true, ...r });
      return;
    }

    if (req.method === 'POST') {
      const { alunoId } = req.body || {};
      if (!alunoId) {
        res.status(400).json({ error: 'alunoId é obrigatório' });
        return;
      }

      // Exclui o aluno de vez (dados, arquivos e login), como o próprio aluno pode fazer em Conta. Não tem volta:
      // o app confirma antes e quem só quer pausar usa "Inativar". Libera o e-mail para um cadastro novo.
      if (req.query.acao === 'excluir') {
        if ((req.body || {}).confirmar !== 'EXCLUIR') {
          res.status(400).json({ error: 'Para excluir, confirme a exclusão.' });
          return;
        }
        const { data: a } = await supabase.from('alunos').select('id, treinador_id, firebase_uid').eq('id', alunoId).eq('treinador_id', auth.treinadorId).maybeSingle();
        if (!a) {
          res.status(404).json({ error: 'Aluno não encontrado' });
          return;
        }
        const { pendencias } = await apagarAluno({ admin, supabase, aluno: a });
        await registrarEvento(supabase, 'conta_excluida', { treinadorId: auth.treinadorId });
        res.status(200).json({ success: true, pendencias: pendencias.length });
        return;
      }

      if (req.query.acao === 'status') {
        const { status } = req.body || {};
        if (status !== 'ativo' && status !== 'inativo') {
          res.status(400).json({ error: "status deve ser 'ativo' ou 'inativo'" });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
        const { error } = await supabase.from('alunos').update({ status }).eq('id', alunoId).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        res.status(200).json({ success: true });
        return;
      }

      // Aluno que se cadastrou sozinho e espera: o personal aprova (entra ativo) ou recusa (fica inativo, sem acesso).
      if (req.query.acao === 'aprovar' || req.query.acao === 'recusar') {
        const { data: a } = await supabase.from('alunos').select('id, nome, status, tipo').eq('id', alunoId).eq('treinador_id', auth.treinadorId).maybeSingle();
        if (!a) {
          res.status(404).json({ error: 'Aluno não encontrado' });
          return;
        }
        if (a.status !== 'aguardando') {
          res.status(409).json({ error: 'Este aluno não está aguardando aprovação.' });
          return;
        }
        const aprovar = req.query.acao === 'aprovar';
        const campos = { status: aprovar ? 'ativo' : 'inativo' };
        if (aprovar) {
          const b = req.body || {};
          if (b.tipo !== undefined) {
            if (!tipoValido(b.tipo)) {
              res.status(400).json({ error: 'Tipo de aluno inválido.' });
              return;
            }
            campos.tipo = b.tipo;
          }
        }
        const { error } = await supabase.from('alunos').update(campos).eq('id', alunoId).eq('treinador_id', auth.treinadorId).eq('status', 'aguardando');
        if (error) throw error;
        if (aprovar && campos.tipo && campos.tipo !== a.tipo) await registrarTipo(supabase, { treinadorId: auth.treinadorId, alunoId, anterior: a.tipo, novo: campos.tipo, origem: 'personal', motivo: 'Ajustado ao aprovar o cadastro' });
        if (aprovar) {
          await notificarAluno(supabase, { treinadorId: auth.treinadorId, alunoId, titulo: 'Cadastro aprovado', corpo: 'Seu personal aprovou seu cadastro. Já pode usar o app.', tipo: 'aviso' }).catch(() => {});
        }
        res.status(200).json({ success: true, status: campos.status });
        return;
      }

      if (req.query.acao === 'atualizar') {
        const body_ = req.body || {};
        const { campos, erro } = validarEdicao(body_);
        if (erro) {
          res.status(400).json({ error: erro });
          return;
        }
        if (!Object.keys(campos).length && body_.rotina === undefined) {
          res.status(400).json({ error: 'Nada para atualizar' });
          return;
        }
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
        // Mensalidade e plano recorrente: aluno avulso não tem; o plano tem de servir ao tipo do aluno (presencial ou consultoria).
        if (campos.plano_pagamento_id || (campos.mensalidade_valor !== undefined && campos.mensalidade_valor !== null)) {
          const { data: dono } = await supabase.from('alunos').select('tipo').eq('id', alunoId).maybeSingle();
          const tipoFinal = campos.tipo || tipoDe(dono);
          if (!temMensalidade(tipoFinal)) {
            res.status(400).json({ error: 'Aluno avulso não tem mensalidade: venda uma aula ou um pacote.' });
            return;
          }
          if (campos.plano_pagamento_id) {
            const { data: tr } = await supabase.from('treinadores').select('planos_pagamento').eq('id', auth.treinadorId).maybeSingle();
            const plano = ((tr && tr.planos_pagamento) || []).find((p) => p.id === campos.plano_pagamento_id);
            if (plano && !planoServeAoTipo(plano, tipoFinal)) {
              res.status(400).json({ error: `O plano "${plano.nome}" é para aluno de ${plano.para === 'presencial' ? 'presencial' : 'consultoria'}. Este aluno é ${ROTULOS[tipoFinal].toLowerCase()}.` });
              return;
            }
          }
        }
        // Rotina (dias e horários): confere pelo tipo que o aluno terá depois desta edição (no presencial o horário é obrigatório).
        const mexeNaRotina = body_.rotina !== undefined || campos.tipo !== undefined || campos.nome !== undefined;
        let atual = null;
        if (mexeNaRotina) {
          const r = await supabase.from('alunos').select('id, nome, tipo, rotina').eq('id', alunoId).eq('treinador_id', auth.treinadorId).maybeSingle();
          if (r.error) throw r.error;
          atual = r.data;
          if (!atual) {
            res.status(404).json({ error: 'Aluno não encontrado' });
            return;
          }
          const tipoFinal = campos.tipo || atual.tipo;
          if (body_.rotina !== undefined) {
            const v = validarRotina(body_.rotina, { presencial: tipoFinal === 'presencial' });
            if (v.erro) {
              res.status(400).json({ error: v.erro });
              return;
            }
            campos.rotina = v.rotina.length ? v.rotina : null;
            // A meta semanal acompanha os dias da rotina, a não ser que o personal tenha escolhido outra.
            if (v.rotina.length && body_.metaSemanal === undefined) campos.meta_semanal = v.rotina.length;
          } else if (tipoFinal === 'presencial' && campos.tipo !== undefined && (atual.rotina || []).some((x) => !x.hora)) {
            // Virou presencial com uma rotina sem horário (era online): o personal precisa dizer a que horas.
            res.status(400).json({ error: 'Para o atendimento presencial, informe o horário de cada dia da rotina.' });
            return;
          }
        }
        // O modelo padrão tem de ser um dos prontos do app ou um modelo deste treinador.
        if (campos.avaliacao_modelo_id) {
          const { porId } = require('../lib/avaliacoes');
          if (!porId[campos.avaliacao_modelo_id]) {
            const { data: m } = await supabase.from('avaliacao_modelos').select('id').eq('id', campos.avaliacao_modelo_id).eq('treinador_id', auth.treinadorId).maybeSingle();
            if (!m) {
              res.status(400).json({ error: 'Modelo de avaliação não encontrado.' });
              return;
            }
          }
        }
        const { error } = await supabase.from('alunos').update(campos).eq('id', alunoId).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        if (atual && campos.tipo && campos.tipo !== atual.tipo) await registrarTipo(supabase, { treinadorId: auth.treinadorId, alunoId, anterior: atual.tipo, novo: campos.tipo, origem: 'personal', motivo: 'Mudado na ficha' });
        if (atual) {
          await sincronizarRotina(supabase, {
            treinadorId: auth.treinadorId,
            alunoId,
            nome: campos.nome || atual.nome,
            tipo: campos.tipo || atual.tipo,
            rotina: campos.rotina !== undefined ? campos.rotina || [] : atual.rotina || [],
          });
        }
        res.status(200).json({ success: true });
        return;
      }

      if (req.query.acao === 'regras') {
        await assertAlunoDoTreinador(supabase, auth.treinadorId, alunoId);
        const { data: atual } = await supabase.from('alunos').select('regras').eq('id', alunoId).maybeSingle();
        const r = validarDoAluno(atual && atual.regras, req.body || {});
        if (r.erro) {
          res.status(400).json({ error: r.erro });
          return;
        }
        const { error } = await supabase.from('alunos').update({ regras: r.valor }).eq('id', alunoId).eq('treinador_id', auth.treinadorId);
        if (error) throw error;
        const { data: t } = await supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', auth.treinadorId).maybeSingle();
        const { data: al } = await supabase.from('alunos').select('combinados_aceite, tipo').eq('id', alunoId).maybeSingle();
        const ef = efetivas(t, { regras: r.valor, tipo: al && al.tipo });
        res.status(200).json({ success: true, regras: r.valor, efetivas: ef, combinados: combinados(ef, al && al.tipo), aceite: situacaoAceite(ef, { combinados_aceite: al && al.combinados_aceite, tipo: al && al.tipo }) });
        return;
      }

      res.status(400).json({ error: 'acao inválida' });
      return;
    }

    const { data, error } = await supabase
      .from('alunos')
      .select('id, created_at, nome, email, telefone, tipo, status, idade, peso_kg, genero, modalidade, nivel, objetivo, meta_semanal, push_token, foto_url, mensalidade_valor, dia_vencimento, cobranca_auto, plano_pagamento_id, intervalo_meses, avaliacao_modelo_id, avaliacao_intervalo_dias, consentimento_fotos_em, fc_max, regras, data_nascimento, combinados_aceite, tags, nota_privada, rotina, meta_peso_kg')
      .eq('treinador_id', auth.treinadorId)
      .order('nome');
    if (error) throw error;
    const { data: tr } = await supabase.from('treinadores').select('regras, tolerancia_atraso_dias, gamificacao').eq('id', auth.treinadorId).maybeSingle();

    // Última atividade de cada aluno (treino, cardio, check-in): alimenta "treinou há X dias" e os filtros.
    const lista = data || [];
    let atividade = { ultima: {}, comTreino: new Set() };
    try {
      atividade = await ultimaAtividade(supabase, lista.map((a) => a.id));
    } catch (err) {
      console.warn('Atividade dos alunos indisponível:', err.message);
    }
    // Pagamento e avaliação de cada aluno, para o resumo rápido da lista (falha aqui não derruba a lista).
    let resumos = {};
    try {
      resumos = await situacaoDosAlunos(supabase, lista);
    } catch (err) {
      console.warn('Resumo dos alunos indisponível:', err.message);
    }
    // Mensagens dos alunos que o personal ainda não leu (aparece no botão Mensagens do perfil de cada um).
    const naoLidas = {};
    try {
      const { data: msgs, error: eMsg } = await supabase.from('mensagens').select('aluno_id').eq('treinador_id', auth.treinadorId).eq('remetente', 'aluno').is('lida_em', null);
      if (eMsg) throw eMsg;
      for (const m of msgs || []) naoLidas[m.aluno_id] = (naoLidas[m.aluno_id] || 0) + 1;
    } catch (err) {
      console.warn('Mensagens não lidas indisponíveis:', err.message);
    }
    // Consultoria e avulso só têm presença no dia de uma aula contratada; o saldo de pacote aparece na lista.
    let aulas = { comAula: new Set(), saldos: new Map() };
    try {
      aulas = await aulasDeHoje(supabase, { treinadorId: auth.treinadorId, alunoIds: lista.filter((a) => a.status === 'ativo').map((a) => a.id), hoje: hojeBR() });
    } catch (err) {
      console.warn('Aulas contratadas indisponíveis:', err.message);
    }
    const agora = Date.now();
    const DIA_MS = 24 * 60 * 60 * 1000;

    res.status(200).json({
      alunos: lista.map((a) => ({
        aulaHoje: aulas.comAula.has(a.id),
        saldoAulas: aulas.saldos.has(a.id) ? aulas.saldos.get(a.id).saldo : null,
        ultimaAtividadeEm: atividade.ultima[a.id] ? new Date(atividade.ultima[a.id]).toISOString() : null,
        diasSemTreinar: atividade.ultima[a.id] ? Math.floor((agora - atividade.ultima[a.id]) / DIA_MS) : null,
        comTreino: atividade.comTreino.has(a.id),
        resumo: resumos[a.id] || null,
        id: a.id,
        criadoEm: a.created_at || null,
        nome: a.nome,
        fotoUrl: a.foto_url || null,
        email: a.email,
        telefone: a.telefone,
        tipo: a.tipo,
        status: a.status,
        idade: idadeAtual(a),
        pesoKg: a.peso_kg,
        metaPesoKg: a.meta_peso_kg == null ? null : Number(a.meta_peso_kg),
        genero: a.genero,
        modalidade: a.modalidade,
        nivel: a.nivel,
        objetivo: a.objetivo || null,
        metaSemanal: a.meta_semanal || 3,
        pushAtivo: !!a.push_token,
        mensalidadeValor: a.mensalidade_valor ?? null,
        diaVencimento: a.dia_vencimento ?? null,
        cobrancaAuto: !!a.cobranca_auto,
        planoPagamentoId: a.plano_pagamento_id || null,
        intervaloMeses: a.intervalo_meses || 1,
        avaliacaoModeloId: a.avaliacao_modelo_id || null,
        avaliacaoIntervaloDias: a.avaliacao_intervalo_dias || null,
        consentimentoFotos: !!a.consentimento_fotos_em,
        ...fcMaxDoAluno(a),
        dataNascimento: a.data_nascimento || null,
        rotina: Array.isArray(a.rotina) ? a.rotina : [],
        mensagensNaoLidas: naoLidas[a.id] || 0,
        tags: a.tags || [],
        notaPrivada: a.nota_privada || null,
        regras: (() => {
          const ef = efetivas(tr, a);
          return { proprias: a.regras || {}, efetivas: ef, combinados: combinados(ef, a.tipo), aceite: situacaoAceite(ef, a) };
        })(),
      })),
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
};
