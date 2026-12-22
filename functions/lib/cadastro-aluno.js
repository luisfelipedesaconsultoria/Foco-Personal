// Cadastro do aluno pela tela de login: códigos do personal, validação e busca do código.
// Ver docs/cadastro-aluno-autonomo.md.
//
// Dois tipos de código, de tamanhos diferentes para nunca se confundirem:
//   - geral (7 caracteres): fica na linha do personal (`treinadores.codigo_aluno`) e serve a qualquer aluno enquanto estiver ligado;
//   - individual (8 caracteres): `convites_aluno`, de uso único, com validade, para um aluno que o personal escolheu.
// O alfabeto não tem 0/O/1/I: o aluno digita o código ditado ou lido numa foto sem se confundir.

const crypto = require('node:crypto');
const { dataDeNascimento, idadeDe } = require('./idade');

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TAM_GERAL = 7;
const TAM_INDIVIDUAL = 8;
const VALIDADE_PADRAO_DIAS = 7;
const VALIDADE_MAX_DIAS = 30;
const MAX_CONVITES_ABERTOS = 200;
const ERROS_POR_HORA = 10; // tentativas de código errado por endereço antes de bloquear por uma hora
const HORA_MS = 60 * 60 * 1000;

function gerarCodigo(tamanho) {
  const bytes = crypto.randomBytes(tamanho);
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
}

// Tira espaço, hífen e minúsculas ("ab c-d2 3k" → "ABCD23K"). Só letras e números valem.
function normalizarCodigo(texto) {
  return String(texto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const formatoDoCodigo = (c) => (c.length === TAM_GERAL || c.length === TAM_INDIVIDUAL) && [...c].every((ch) => ALFABETO.includes(ch));

const { formatoValido } = require('./formato-atendimento');
const soDigitos = (v) => String(v || '').replace(/\D/g, '');
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Confere o que o aluno digitou. Devolve { dados } ou { erro }.
// `porEmail`: conclusão do pré-cadastro só com o e-mail, sem código — o nome já está na ficha do personal e o código não existe.
function validarCadastro(body, { porEmail = false } = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const nome = String(b.nome || '').trim().replace(/\s+/g, ' ');
  if (!(porEmail && !nome) && (nome.length < 2 || nome.length > 80)) return { erro: 'Digite seu nome (de 2 a 80 caracteres).' };
  const telefone = soDigitos(b.telefone);
  if (telefone.length < 10 || telefone.length > 13) return { erro: 'Digite seu WhatsApp com DDD.' };
  const email = String(b.email || '').trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 200) return { erro: 'E-mail inválido.' };
  const senha = String(b.senha || '');
  if (senha.length < 8 || senha.length > 128) return { erro: 'A senha precisa ter de 8 a 128 caracteres.' };
  if (b.aceito !== true) return { erro: 'Aceite a política de privacidade para continuar.' };
  // Data de nascimento (opcional): a idade e a FC máxima estimada do aluno saem dela.
  let dataNascimento = null;
  if (b.dataNascimento) {
    dataNascimento = dataDeNascimento(b.dataNascimento);
    const idade = dataNascimento ? idadeDe(dataNascimento) : null;
    if (!dataNascimento || idade === null || idade < 10 || idade > 100) return { erro: 'Data de nascimento inválida.' };
  }
  // Sexo (opcional): entra na conta de calorias do cardio. Só aceita os dois valores que o cálculo conhece.
  let genero = null;
  if (b.genero !== undefined && b.genero !== null && b.genero !== '') {
    if (!['masculino', 'feminino'].includes(b.genero)) return { erro: 'Sexo inválido.' };
    genero = b.genero;
  }
  // Como o aluno quer treinar (presencial, consultoria de musculação ou de corrida): opcional aqui, a tela exige. Ver lib/formato-atendimento.js.
  let formato = null;
  if (b.formato !== undefined && b.formato !== null && b.formato !== '') {
    if (!formatoValido(b.formato)) return { erro: 'Escolha como você quer treinar: presencial, consultoria de musculação ou de corrida.' };
    formato = b.formato;
  }
  if (porEmail) return { dados: { nome, telefone, email, senha, codigo: null, dataNascimento, genero, formato: null } };
  const codigo = normalizarCodigo(b.codigo);
  if (!formatoDoCodigo(codigo)) return { erro: 'Código inválido ou vencido. Peça um novo ao seu personal.' };
  return { dados: { nome, telefone, email, senha, codigo, dataNascimento, genero, formato } };
}

// Quem é o dono do código? Devolve { treinador, convite? } ou null (código inexistente, pausado, vencido, usado ou revogado:
// o aluno não deve saber qual, só que não vale).
async function resolverCodigo(supabase, codigo) {
  if (!formatoDoCodigo(codigo)) return null;
  if (codigo.length === TAM_GERAL) {
    const { data: t } = await supabase.from('treinadores').select('*').eq('codigo_aluno', codigo).maybeSingle();
    if (!t) return null;
    if (!regraDoCadastro(t).codigoAtivo) return null;
    return { treinador: t, convite: null };
  }
  const { data: c } = await supabase.from('convites_aluno').select('*').eq('codigo', codigo).maybeSingle();
  if (!c || c.usado_em || c.revogado_em || new Date(c.expira_em).getTime() <= Date.now()) return null;
  const { data: t } = await supabase.from('treinadores').select('*').eq('id', c.treinador_id).maybeSingle();
  if (!t) return null;
  return { treinador: t, convite: c };
}

// As chaves do personal (grupo "cadastro" em Combinados), com o padrão do app quando ele nunca mexeu.
function regraDoCadastro(treinador) {
  const g = treinador && treinador.regras && typeof treinador.regras === 'object' ? treinador.regras.cadastro : null;
  const x = g && typeof g === 'object' ? g : {};
  return {
    aprovacao: typeof x.aprovacao === 'boolean' ? x.aprovacao : true,
    codigoAtivo: typeof x.codigoAtivo === 'boolean' ? x.codigoAtivo : true,
    diagnostico: typeof x.diagnostico === 'boolean' ? x.diagnostico : true,
  };
}

// Código geral do personal: devolve o que existe ou cria um novo (único).
async function garantirCodigoGeral(supabase, treinador, { trocar = false } = {}) {
  if (treinador.codigo_aluno && !trocar) return treinador.codigo_aluno;
  for (let i = 0; i < 6; i += 1) {
    const novo = gerarCodigo(TAM_GERAL);
    const { data: usado } = await supabase.from('treinadores').select('id').eq('codigo_aluno', novo).maybeSingle();
    if (usado) continue;
    const { error } = await supabase.from('treinadores').update({ codigo_aluno: novo }).eq('id', treinador.id);
    if (error) throw error;
    return novo;
  }
  throw Object.assign(new Error('Não foi possível gerar o código agora. Tente de novo.'), { status: 503 });
}

const linkDoCadastro = (codigo) => `${process.env.APP_URL || 'https://sistemafocopersonal.web.app'}/cadastro-aluno?codigo=${codigo}`;

module.exports = {
  ALFABETO, TAM_GERAL, TAM_INDIVIDUAL, VALIDADE_PADRAO_DIAS, VALIDADE_MAX_DIAS, MAX_CONVITES_ABERTOS, ERROS_POR_HORA, HORA_MS,
  gerarCodigo, normalizarCodigo, formatoDoCodigo, validarCadastro, resolverCodigo, regraDoCadastro, garantirCodigoGeral, linkDoCadastro,
};
