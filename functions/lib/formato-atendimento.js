// Como o aluno treina com o personal: presencial, consultoria de musculação ou de corrida, ou avulso (compra aula ou pacote, sem mensalidade).
// É a escolha que aparece no cadastro do aluno e quando o personal cadastra: vira o tipo de atendimento e a modalidade da ficha
// (colunas que já existem em `alunos`), então não precisa de migração. O personal ajusta depois, na ficha ou ao aprovar.
const FORMATOS = {
  presencial: { tipo: 'presencial', modalidade: null },
  consultoria_musculacao: { tipo: 'consultoria', modalidade: 'musculacao' },
  consultoria_corrida: { tipo: 'consultoria', modalidade: 'corrida' },
  avulso: { tipo: 'avulso', modalidade: null },
};

const formatoValido = (id) => Object.prototype.hasOwnProperty.call(FORMATOS, id);

module.exports = { FORMATOS, formatoValido };
