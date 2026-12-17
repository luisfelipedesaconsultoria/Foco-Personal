// Banco de mentira simples para testes de regra: cada tabela é uma lista de linhas; filtra por eq/in e guarda o que foi gravado em update.
function banco(tabelas) {
  const gravados = [];
  const from = (nome) => {
    const filtros = [];
    let alteracao = null;
    const q = {
      select: () => q,
      update: (v) => { alteracao = v; return q; },
      eq: (c, v) => { filtros.push((l) => l[c] === v); return q; },
      in: (c, vs) => { filtros.push((l) => vs.includes(l[c])); return q; },
      gte: (c, v) => { filtros.push((l) => String(l[c]) >= String(v)); return q; }, not: () => q, order: () => q, range: () => q, limit: () => q,
      maybeSingle: async () => ({ data: (tabelas[nome] || []).filter((l) => filtros.every((f) => f(l)))[0] || null, error: null }),
      then: (ok, erro) => {
        const linhas = (tabelas[nome] || []).filter((l) => filtros.every((f) => f(l)));
        if (alteracao) { for (const l of linhas) Object.assign(l, alteracao); gravados.push({ tabela: nome, valor: alteracao }); }
        return Promise.resolve({ data: alteracao ? null : linhas, error: null }).then(ok, erro);
      },
    };
    return q;
  };
  return { from, gravados };
}

module.exports = { banco };
