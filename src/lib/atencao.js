// Atenção: junta o que já existe (alunos sumidos, cobranças atrasadas, convites parados) numa lista por aluno,
// com o motivo em uma frase e a mensagem pronta. Sem tela de configuração: o personal só decide quando falar.

const DIA_MS = 24 * 60 * 60 * 1000;

// Mais urgente primeiro: dinheiro e quem sumiu pedem conversa; convite parado e aluno sem treino são rotina.
const PESO = { pagamento: 0, sumiu: 1, reposicao: 2, convite_parado: 3, sem_treino: 4 };
const ROTULO = { pagamento: "Pagamento", sumiu: "Sumiu", reposicao: "Reposição", convite_parado: "Convite", sem_treino: "Sem treino" };
const URGENTES = ["pagamento", "sumiu"];

const primeiroNome = (nome) => String(nome || "").split(" ")[0];

function diasDesde(dataIso, hojeIso) {
  const a = Date.parse(`${String(dataIso).slice(0, 10)}T12:00:00Z`);
  const b = Date.parse(`${String(hojeIso).slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / DIA_MS));
}

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function textoMotivo(m) {
  if (m.tipo === "pagamento") return `Mensalidade atrasada há ${plural(m.dias, "dia", "dias")}`;
  if (m.tipo === "sumiu") return `Sem atividade há ${plural(m.dias, "dia", "dias")}`;
  if (m.tipo === "reposicao") return `${plural(m.creditos || 1, "reposição", "reposições")} para marcar · ${m.dias <= 0 ? "vence hoje" : `vence em ${plural(m.dias, "dia", "dias")}`}`;
  if (m.tipo === "convite_parado") return `Convite sem acesso há ${plural(m.dias, "dia", "dias")}`;
  return "Sem treino atribuído";
}

function mensagemPara(item) {
  const nome = primeiroNome(item.nome);
  const tipo = item.principal.tipo;
  if (tipo === "pagamento") return `Oi, ${nome}! Sua mensalidade está em aberto. Consegue acertar pelo Pix no app? Qualquer dúvida, me chama.`;
  if (tipo === "sumiu") return `Oi, ${nome}! Notei que faz alguns dias que você não treina. Está tudo bem? Posso ajustar algo no seu plano pra ficar mais fácil?`;
  if (tipo === "reposicao") return `Oi, ${nome}! Você tem aula para repor. Qual dia e horário ficam bons pra você nos próximos dias?`;
  if (tipo === "convite_parado") return `Oi, ${nome}! Você conseguiu entrar no app do Foco Personal? Se o link não funcionou, me avisa que eu te mando outro.`;
  return `Oi, ${nome}! Vou montar seu treino essa semana. Tem algum objetivo ou limitação que eu deva saber?`;
}

// alertas: /api/alertas · pendencias: cobranças pendentes de /api/pagamentos · alunos: para achar o telefone.
// Devolve um item por aluno: { alunoId, nome, telefone, motivos: [{ tipo, dias, texto }], principal, mensagem, urgente }.
export function montarItensAlunos({ alertas = [], pendencias = [], alunos = [], hojeIso }) {
  const hoje = hojeIso || new Date().toISOString().slice(0, 10);
  const telefones = new Map((alunos || []).map((a) => [a.id, a.telefone]));
  const porAluno = new Map();
  const pegar = (alunoId, nome, telefone) => {
    if (!porAluno.has(alunoId)) porAluno.set(alunoId, { alunoId, nome, telefone: telefone || telefones.get(alunoId) || null, motivos: [] });
    return porAluno.get(alunoId);
  };

  for (const a of alertas || []) {
    const item = pegar(a.alunoId, a.nome, a.telefone);
    item.motivos.push({ tipo: a.tipo, dias: a.dias || 0, ...(a.creditos ? { creditos: a.creditos } : {}) });
  }
  // Cobrança vencida: uma linha por aluno, pela mais antiga.
  const atrasoPorAluno = new Map();
  for (const p of pendencias || []) {
    if (String(p.data).slice(0, 10) >= hoje.slice(0, 10)) continue;
    const dias = diasDesde(p.data, hoje);
    const atual = atrasoPorAluno.get(p.alunoId);
    if (!atual || dias > atual.dias) atrasoPorAluno.set(p.alunoId, { dias, nome: p.alunoNome });
  }
  for (const [alunoId, { dias, nome }] of atrasoPorAluno) {
    const item = pegar(alunoId, nome);
    item.motivos.push({ tipo: "pagamento", dias });
  }

  const itens = [];
  for (const item of porAluno.values()) {
    item.motivos.sort((x, y) => PESO[x.tipo] - PESO[y.tipo] || y.dias - x.dias);
    item.motivos = item.motivos.map((m) => ({ ...m, texto: textoMotivo(m) }));
    item.principal = item.motivos[0];
    item.rotulo = ROTULO[item.principal.tipo];
    item.urgente = item.motivos.some((m) => URGENTES.includes(m.tipo));
    item.mensagem = mensagemPara(item);
    itens.push(item);
  }
  itens.sort((x, y) => PESO[x.principal.tipo] - PESO[y.principal.tipo] || y.principal.dias - x.principal.dias || String(x.nome).localeCompare(String(y.nome), "pt-BR"));
  return itens;
}

// Resumo em uma linha, para a faixa de "Hoje": "2 alunos para chamar · 1 vídeo para corrigir".
export function resumoAtencao({ itensAlunos = [], novidades = 0, videos = 0, ajustes = 0 }) {
  const partes = [];
  if (itensAlunos.length) partes.push(plural(itensAlunos.length, "aluno para chamar", "alunos para chamar"));
  if (videos) partes.push(plural(videos, "vídeo para corrigir", "vídeos para corrigir"));
  if (ajustes) partes.push(plural(ajustes, "ajuste de treino", "ajustes de treino"));
  if (novidades) partes.push(plural(novidades, "novidade", "novidades"));
  return partes.join(" · ");
}

export function totalAtencao({ itensAlunos = [], novidades = 0, videos = 0, ajustes = 0 }) {
  return itensAlunos.length + (videos > 0 ? 1 : 0) + (novidades > 0 ? 1 : 0) + (ajustes || 0);
}
