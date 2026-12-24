// Falhas silenciosas que importam: push que não saiu, arquivo que não foi apagado, tabela que acumula além do que a limpeza diária dá conta.
// Cada uma vira UMA linha de log estruturada (procure "[FALHA]" nos logs; em Logging dá para criar métrica por `evento`) e entra num contador
// do processo. Nada aqui derruba quem chamou.

const contadores = new Map();

function contar(evento, n = 1) {
  contadores.set(evento, (contadores.get(evento) || 0) + n);
}

// `dados` leva só ids e números (nada de e-mail, telefone ou texto de aluno).
function registrarFalha(evento, err, dados = {}) {
  try {
    contar(evento);
    console.error('[FALHA]', JSON.stringify({ evento, codigo: (err && err.code) || null, mensagem: String((err && err.message) || err || '').slice(0, 200), ...dados }));
  } catch {
    /* quem registra nunca derruba */
  }
}

const contagens = () => Object.fromEntries(contadores);
const zerarContagens = () => contadores.clear();

// O que um job devolve e merece atenção: `falhas` (número) e `erros` (lista) viram erro; `acumulando` (lista de nomes) vira alerta.
function sinaisDoJob(resultado) {
  const r = resultado && typeof resultado === 'object' ? resultado : {};
  const lista = (v) => (Array.isArray(v) ? v : []);
  return {
    falhas: (Number(r.falhas) || 0) + lista(r.erros).length,
    acumulando: lista(r.acumulando),
  };
}

module.exports = { contar, registrarFalha, contagens, zerarContagens, sinaisDoJob };
