// Vitrine do personal: o que os alunos veem no início (frase, contato, destaques fixados)
// e quais blocos aparecem no início do próprio personal. Tudo validado aqui: o app só mostra.

const BLOCOS_PAINEL = ['numeros', 'passos', 'fila', 'revisar'];
// Blocos do Início do aluno que o personal pode desligar.
const BLOCOS_ALUNO = ['aneis', 'respostas'];
const TIPOS_DESTAQUE = ['recado', 'aviso', 'link'];
const MAX_DESTAQUES = 5;

const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

function urlHttps(v) {
  const bruto = String(v || '').trim();
  if (!bruto) return '';
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(bruto) ? bruto : `https://${bruto}`);
    if (u.protocol !== 'https:' || bruto.length > 300) return null;
    return u.toString();
  } catch {
    return null;
  }
}

// Devolve { vitrine } normalizada ou { erro } com a mensagem pronta para mostrar.
function limparVitrine(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return { erro: 'Vitrine inválida.' };
  const saida = {
    frase: texto(entrada.frase, 90),
    cref: texto(entrada.cref, 40),
    whatsapp: String(entrada.whatsapp || '').replace(/\D/g, ''),
    destaques: [],
    painel: { ocultos: [] },
    aluno: { ocultos: [] },
  };
  if (saida.whatsapp && (saida.whatsapp.length < 10 || saida.whatsapp.length > 15)) return { erro: 'WhatsApp inválido. Use DDD e número.' };

  const lista = Array.isArray(entrada.destaques) ? entrada.destaques : [];
  if (lista.length > MAX_DESTAQUES) return { erro: `Use no máximo ${MAX_DESTAQUES} destaques.` };
  for (let i = 0; i < lista.length; i++) {
    const d = lista[i] || {};
    if (!TIPOS_DESTAQUE.includes(d.tipo)) return { erro: 'Tipo de destaque inválido.' };
    const item = { id: /^[\w-]{1,24}$/.test(String(d.id || '')) ? String(d.id) : `d${i + 1}`, tipo: d.tipo, ativo: d.ativo !== false };
    if (d.tipo !== 'recado') {
      item.titulo = texto(d.titulo, 60);
      item.texto = texto(d.texto, 240);
      if (!item.titulo) return { erro: 'Todo destaque precisa de um título.' };
    }
    if (d.tipo === 'link') {
      const url = urlHttps(d.url);
      if (!url) return { erro: 'O link precisa começar com https://.' };
      item.url = url;
      item.rotulo = texto(d.rotulo, 30) || 'Abrir';
    }
    saida.destaques.push(item);
  }

  const ocultos = entrada.painel && Array.isArray(entrada.painel.ocultos) ? entrada.painel.ocultos : [];
  saida.painel.ocultos = [...new Set(ocultos.filter((b) => BLOCOS_PAINEL.includes(b)))];
  const doAluno = entrada.aluno && Array.isArray(entrada.aluno.ocultos) ? entrada.aluno.ocultos : [];
  saida.aluno.ocultos = [...new Set(doAluno.filter((b) => BLOCOS_ALUNO.includes(b)))];
  return { vitrine: saida };
}

// O que o aluno recebe: sem painel do personal, só destaques ativos e quais blocos do início ficam desligados.
function vitrineDoAluno(v) {
  if (!v || typeof v !== 'object') return { frase: '', cref: '', whatsapp: '', destaques: [], ocultos: [] };
  return {
    frase: v.frase || '',
    cref: v.cref || '',
    whatsapp: v.whatsapp || '',
    destaques: (Array.isArray(v.destaques) ? v.destaques : []).filter((d) => d && d.ativo !== false),
    ocultos: v.aluno && Array.isArray(v.aluno.ocultos) ? v.aluno.ocultos.filter((b) => BLOCOS_ALUNO.includes(b)) : [],
  };
}

module.exports = { limparVitrine, vitrineDoAluno, BLOCOS_PAINEL, BLOCOS_ALUNO, MAX_DESTAQUES };
