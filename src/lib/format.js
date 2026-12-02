export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

// Valor em centavos -> "R$ 1.234,56". Sem valor devolve "—".
export function formatBRL(centavos) {
  if (centavos == null || centavos === "") return "—";
  return (Number(centavos) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Dias que faltam até uma data (negativo = já passou). null se não há data.
export function diasAte(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

// Monta o link do WhatsApp (wa.me) a partir de um telefone brasileiro em
// qualquer formato. Sem telefone válido abre o WhatsApp sem destinatário
// (o treinador escolhe o contato). Só dígitos entram na URL.
export function whatsappUrl(telefone, texto) {
  let digitos = String(telefone || "").replace(/\D/g, "");
  if (digitos.startsWith("00")) digitos = digitos.slice(2);
  if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
  const valido = digitos.length >= 12 && digitos.length <= 13 && digitos.startsWith("55");
  return `https://wa.me/${valido ? digitos : ""}?text=${encodeURIComponent(texto)}`;
}
