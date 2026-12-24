'use strict';

// Telefone de aluno: DDD + número (celular com 9 dígitos começando em 9, ou fixo de 8). Aceita "+55" na frente.
// O app fala com o aluno pelo WhatsApp, então um número sem DDD ou truncado é um aluno que nunca recebe o aviso.
// Devolve { telefone } (só dígitos, com DDD, sem o 55) ou { erro }. Vazio é aceito quando `obrigatorio` é falso.
function validarTelefone(valor, { obrigatorio = false } = {}) {
  let digitos = String(valor == null ? '' : valor).replace(/\D/g, '');
  if (!digitos) return obrigatorio ? { erro: 'Digite o WhatsApp com DDD.' } : { telefone: null };
  if (digitos.startsWith('00')) digitos = digitos.slice(2);
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) digitos = digitos.slice(2);
  const ddd = Number(digitos.slice(0, 2));
  const celular = digitos.length === 11 && digitos[2] === '9';
  const fixo = digitos.length === 10 && digitos[2] !== '0';
  if (!(celular || fixo) || ddd < 11 || ddd > 99) return { erro: 'WhatsApp inválido: digite o DDD e o número (ex.: 11 98888-7777).' };
  return { telefone: digitos };
}

module.exports = { validarTelefone };
