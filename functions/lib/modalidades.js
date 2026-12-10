// Modalidades que o personal escolhe ao montar uma periodização e ao cadastrar o aluno. Cada uma tem um jeito de
// treinar: a modalidade define o tipo de periodização sugerido e quais treinos da biblioteca combinam.
const MODALIDADES = [
  { chave: 'musculacao', nome: 'Musculação', dica: 'Treino de força e hipertrofia com pesos e máquinas.' },
  { chave: 'funcional', nome: 'Funcional', dica: 'Movimentos do dia a dia, corpo todo, com poucos equipamentos.' },
  { chave: 'calistenia', nome: 'Calistenia', dica: 'Peso do corpo: barra, paralelas, flexões e progressões.' },
  { chave: 'corrida', nome: 'Corrida', dica: 'Base aeróbica, intervalos e força para correr melhor.' },
  { chave: 'ciclismo', nome: 'Ciclismo', dica: 'Bike na rua ou ergométrica, com força para as pernas.' },
  { chave: 'natacao', nome: 'Natação', dica: 'Força e mobilidade de apoio para o nado, fora da água.' },
  { chave: 'lutas', nome: 'Lutas', dica: 'Condicionamento e força para boxe, muay thai, jiu-jitsu e similares.' },
  { chave: 'futebol', nome: 'Futebol', dica: 'Velocidade, agilidade, potência e prevenção de lesão.' },
  { chave: 'ambos', nome: 'Musculação e corrida', dica: 'Divide a semana entre força e corrida.' },
];
const CHAVES = MODALIDADES.map((m) => m.chave);
// Modalidades de campo ou de prova: pedem preparação específica por fases.
const ESPORTIVAS = ['corrida', 'futebol', 'ciclismo', 'natacao', 'lutas', 'ambos'];
const nomeDa = (chave) => (MODALIDADES.find((m) => m.chave === chave) || {}).nome || null;
module.exports = { MODALIDADES, CHAVES, ESPORTIVAS, nomeDa };
