// Avisos de cuidado: sugestões prontas para o personal aprovar e enviar em um toque, sem escrever do zero.
//   aniversario  o aluno faz aniversário hoje (precisa da data de nascimento na ficha)
//   retorno      voltou a treinar depois de 10 dias ou mais parado
//   parabens     a avaliação nova mostra evolução (medidas, carga ou foto)
//   mensal       nos primeiros dias do mês: resumo dos treinos do mês que passou (só quem treinou)
//   reteste      os testes físicos do aluno têm 8 semanas ou mais: hora de reaplicar e comparar
// Cada sugestão aparece uma vez: depois de enviada ou dispensada, some (fica em automacao_envios com a regra "cuidado_<tipo>").
// O personal escolhe quais tipos aparecem (padrão e exceção por aluno): ver `cuidado` em lib/regras.js.

const { efetivas } = require('./regras');
const { hojeBR, somarDias, diasEntre, diaDe } = require('./agenda');
const { diasDeTreino, DIA_MS } = require('./radar');
const { emLotes } = require('./atividade');
const { progressoDoAluno } = require('./progresso');

const TIPOS = ['aniversario', 'retorno', 'parabens', 'mensal', 'reteste'];
const DIAS_PARADO = 10;
const DIAS_RETESTE = 56; // 8 semanas: o intervalo usual entre duas rodadas de testes
const PRIMEIROS_DIAS_DO_MES = 7;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const primeiroNome = (nome) => String(nome || '').split(' ')[0];
const bissexto = (a) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;

function fazAniversarioHoje(nascimento, hoje) {
  const n = String(nascimento || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n)) return false;
  let mmdd = n.slice(5);
  if (mmdd === '02-29' && !bissexto(Number(hoje.slice(0, 4)))) mmdd = '02-28';
  return hoje.slice(5) === mmdd;
}

const MENSAGENS = {
  aniversario: (nome) => `Parabéns, ${nome}! 🎉 Feliz aniversário! Que seja um ano de muita saúde, energia e evolução. Conte comigo!`,
  retorno: (nome) => `Que bom te ver de volta, ${nome}! Fiquei feliz com o seu treino. Vamos retomar com calma e no seu ritmo, combinado?`,
  parabens: (nome, destaque) => `Parabéns, ${nome}! ${destaque} Isso é fruto do seu esforço. Vamos manter!`,
  mensal: (nome, mes, n) => `${nome}, seu resumo de ${mes}: ${n} ${n === 1 ? 'treino feito' : 'treinos feitos'}. ${n >= 12 ? 'Que constância! Vamos manter esse ritmo.' : 'Vamos juntos para um mês ainda melhor?'}`,
  reteste: (nome, semanas) => `${nome}, já faz ${semanas} semanas desde os seus últimos testes. Vamos repetir para ver o quanto você evoluiu? Me diga qual dia fica bom.`,
};

const TITULOS = { aniversario: 'Aniversário hoje', retorno: 'Voltou a treinar', parabens: 'Evoluiu', mensal: 'Resumo do mês', reteste: 'Hora de reaplicar os testes' };

// Sugestões em aberto do personal. `alunos`: ativos, com regras, data_nascimento, telefone, push_token.
async function sugestoes(supabase, { treinador, alunos, agora = Date.now() }) {
  const ativos = alunos.filter((a) => a.status === 'ativo');
  if (!ativos.length) return [];
  const hoje = hojeBR(agora);
  const ef = new Map(ativos.map((a) => [a.id, efetivas(treinador, a)]));

  const { data: feitos } = await supabase.from('automacao_envios').select('aluno_id, regra, chave').eq('treinador_id', treinador.id).in('regra', TIPOS.map((t) => `cuidado_${t}`));
  const ja = new Set((feitos || []).map((f) => `${f.regra}|${f.aluno_id}|${f.chave}`));
  const pendente = (tipo, alunoId, chave) => !ja.has(`cuidado_${tipo}|${alunoId}|${chave}`);
  const itens = [];
  const item = (a, tipo, chave, detalhe, mensagem) => itens.push({ alunoId: a.id, nome: a.nome, telefone: a.telefone || null, pushAtivo: !!a.push_token, tipo, titulo: TITULOS[tipo], detalhe, chave, mensagem });

  for (const a of ativos) {
    const chave = hoje.slice(0, 4);
    if (ef.get(a.id).cuidado.aniversario && fazAniversarioHoje(a.data_nascimento, hoje) && pendente('aniversario', a.id, chave)) {
      item(a, 'aniversario', chave, 'Faz aniversário hoje', MENSAGENS.aniversario(primeiroNome(a.nome)));
    }
  }

  // Volta depois de um tempo parado: treinou nos últimos 3 dias e o treino anterior foi 10 dias ou mais antes.
  const querRetorno = ativos.filter((a) => ef.get(a.id).cuidado.retorno);
  if (querRetorno.length) {
    const dias = await diasDeTreino(supabase, querRetorno.map((a) => a.id), agora, 75);
    for (const a of querRetorno) {
      const lista = [...(dias.get(a.id) || [])].sort();
      if (lista.length < 2) continue;
      const ultimo = lista[lista.length - 1];
      const anterior = lista[lista.length - 2];
      if (diasEntre(ultimo, hoje) > 2 || diasEntre(anterior, ultimo) < DIAS_PARADO) continue;
      if (pendente('retorno', a.id, ultimo)) item(a, 'retorno', ultimo, `Treinou de novo depois de ${diasEntre(anterior, ultimo)} dias parado`, MENSAGENS.retorno(primeiroNome(a.nome)));
    }
  }

  // Parabéns pela evolução: avaliação dos últimos 14 dias que mostra melhora.
  const querParabens = ativos.filter((a) => ef.get(a.id).cuidado.parabens);
  if (querParabens.length) {
    const desde = somarDias(hoje, -14);
    const recentes = await emLotes(querParabens.map((a) => a.id), (lote) => supabase.from('avaliacoes').select('id, aluno_id, data').in('aluno_id', lote).gte('data', desde));
    const ultimaPorAluno = new Map();
    for (const r of recentes) if (!ultimaPorAluno.has(r.aluno_id) || r.data > ultimaPorAluno.get(r.aluno_id).data) ultimaPorAluno.set(r.aluno_id, r);
    for (const a of querParabens) {
      const av = ultimaPorAluno.get(a.id);
      if (!av || !pendente('parabens', a.id, av.id)) continue;
      const p = await progressoDoAluno(supabase, a.id, agora);
      if (p && p.inicio && p.inicio.melhorou) item(a, 'parabens', av.id, p.inicio.destaque, MENSAGENS.parabens(primeiroNome(a.nome), p.inicio.destaque));
    }
  }

  // Resumo do mês que passou: só nos primeiros dias do mês, e só para quem treinou.
  const querMensal = ativos.filter((a) => ef.get(a.id).cuidado.mensal);
  if (querMensal.length && Number(hoje.slice(8, 10)) <= PRIMEIROS_DIAS_DO_MES) {
    const mesAnterior = somarDias(`${hoje.slice(0, 7)}-01`, -1).slice(0, 7);
    const nomeMes = MESES[Number(mesAnterior.slice(5, 7)) - 1];
    const dias = await diasDeTreino(supabase, querMensal.map((a) => a.id), agora, 45);
    for (const a of querMensal) {
      const n = [...(dias.get(a.id) || [])].filter((d) => d.startsWith(mesAnterior)).length;
      if (n >= 1 && pendente('mensal', a.id, mesAnterior)) item(a, 'mensal', mesAnterior, `${n} ${n === 1 ? 'treino' : 'treinos'} em ${nomeMes}`, MENSAGENS.mensal(primeiroNome(a.nome), nomeMes, n));
    }
  }

  // Reaplicar os testes: o último teste do aluno tem 8 semanas ou mais (quem nunca fez teste não entra).
  const querReteste = ativos.filter((a) => ef.get(a.id).cuidado.reteste);
  if (querReteste.length) {
    const linhas = await emLotes(querReteste.map((a) => a.id), (lote) => supabase.from('treino_feedbacks').select('aluno_id, created_at').in('aluno_id', lote).like('exercicio_id', 'teste-%'));
    const ultimo = new Map();
    for (const l of linhas) {
      const d = diaDe(l.created_at);
      if (d && (!ultimo.has(l.aluno_id) || d > ultimo.get(l.aluno_id))) ultimo.set(l.aluno_id, d);
    }
    for (const a of querReteste) {
      const d = ultimo.get(a.id);
      if (!d) continue;
      const dias = diasEntre(d, hoje);
      if (dias >= DIAS_RETESTE && pendente('reteste', a.id, d)) item(a, 'reteste', d, `Último teste há ${Math.floor(dias / 7)} semanas`, MENSAGENS.reteste(primeiroNome(a.nome), Math.floor(dias / 7)));
    }
  }
  return itens;
}

module.exports = { sugestoes, fazAniversarioHoje, TIPOS, TITULOS, DIA_MS };
