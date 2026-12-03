// Monta o "Pix copia e cola" (BR Code estático, padrão EMV do Banco Central).
// A chave é a do treinador; o valor (opcional) vem da cobrança. O QR e o texto
// copiável são gerados aqui, no aparelho — nada passa por servidor de terceiros.

function campo(id, valor) {
  const v = String(valor);
  return id + String(v.length).padStart(2, "0") + v;
}

// CRC16-CCITT (poly 0x1021, início 0xFFFF), exigido no fim do BR Code.
export function crc16(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function semAcento(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

// { chave, recebedor, cidade, valorCentavos?, identificador? } -> texto do Pix copia e cola.
export function montarPix({ chave, recebedor, cidade, valorCentavos, identificador }) {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", chave);
  let p = campo("00", "01") + campo("26", conta) + campo("52", "0000") + campo("53", "986");
  if (valorCentavos > 0) p += campo("54", (valorCentavos / 100).toFixed(2));
  const nome = semAcento(recebedor).slice(0, 25) || "RECEBEDOR";
  const cid = semAcento(cidade).slice(0, 15) || "BRASIL";
  const txid = String(identificador || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  p += campo("58", "BR") + campo("59", nome) + campo("60", cid) + campo("62", campo("05", txid));
  p += "6304";
  return p + crc16(p);
}
