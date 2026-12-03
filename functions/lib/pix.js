// Validação e normalização de chave Pix. Um erro aqui manda o dinheiro para
// outra pessoa, então CPF e CNPJ conferem os dígitos verificadores.

function soDigitos(s) {
  return String(s || '').replace(/\D/g, '');
}

function cpfValido(cpf) {
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (base) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (base.length + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(cpf.slice(0, 9)) === Number(cpf[9]) && dv(cpf.slice(0, 10)) === Number(cpf[10]);
}

function cnpjValido(cnpj) {
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const dv = (base) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = base.split('').reduce((acc, d, i) => acc + Number(d) * pesos[i], 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return dv(cnpj.slice(0, 12)) === Number(cnpj[12]) && dv(cnpj.slice(0, 13)) === Number(cnpj[13]);
}

// Cidade do QR: até 15 caracteres, sem acento, maiúsculas.
function normalizarCidade(cidade) {
  const limpa = String(cidade || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .slice(0, 15)
    .trim();
  return limpa || 'BRASIL';
}

// Recebe { chave, tipo, cidade }. Devolve { pix: { chave, tipo, cidade } } com a
// chave normalizada, { limpar: true } (para remover) ou { erro }.
function validarPix(entrada) {
  const tipo = entrada && entrada.tipo;
  const bruta = String((entrada && entrada.chave) || '').trim();
  if (!bruta) return { limpar: true };

  let chave;
  switch (tipo) {
    case 'cpf': {
      chave = soDigitos(bruta);
      if (!cpfValido(chave)) return { erro: 'CPF inválido. Confira os 11 números.' };
      break;
    }
    case 'cnpj': {
      chave = soDigitos(bruta);
      if (!cnpjValido(chave)) return { erro: 'CNPJ inválido. Confira os 14 números.' };
      break;
    }
    case 'email': {
      chave = bruta.toLowerCase();
      if (chave.length > 77 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chave)) return { erro: 'E-mail inválido.' };
      break;
    }
    case 'telefone': {
      let d = soDigitos(bruta);
      if (d.startsWith('55') && (d.length === 12 || d.length === 13)) d = d.slice(2);
      if (d.length !== 10 && d.length !== 11) return { erro: 'Telefone inválido. Use DDD + número.' };
      chave = `+55${d}`;
      break;
    }
    case 'aleatoria': {
      chave = bruta.toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(chave)) return { erro: 'Chave aleatória inválida. Copie-a inteira do app do seu banco.' };
      break;
    }
    default:
      return { erro: 'Escolha o tipo da chave Pix.' };
  }
  return { pix: { chave, tipo, cidade: normalizarCidade(entrada.cidade) } };
}

module.exports = { validarPix, normalizarCidade, cpfValido, cnpjValido };
