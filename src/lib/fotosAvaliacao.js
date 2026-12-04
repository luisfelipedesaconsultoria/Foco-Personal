import { auth, firebaseApp } from "./firebase";

const LADO_MAX = 1600;
export const MAX_FOTO_MB = 15;

// Reduz a foto (lado maior de 1600 px, JPEG): foto de celular tem vários MB; assim sobe rápido
// e cabe no limite de 10 MB do Storage. Mantém a proporção (foto de corpo inteiro é vertical).
export function prepararFoto(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) return reject(new Error("Escolha um arquivo de imagem."));
    if (arquivo.size > MAX_FOTO_MB * 1024 * 1024) return reject(new Error(`Imagem grande demais (máx. ${MAX_FOTO_MB} MB).`));
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const escala = Math.min(1, LADO_MAX / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível preparar a imagem."))), "image/jpeg", 0.82);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir essa imagem. Tente outra."));
    };
    img.src = url;
  });
}

// Sobe a foto para fotos/<uid>/ (pasta de quem envia) e devolve o caminho para a API registrar.
export async function enviarFotoAvaliacao(blob) {
  const { getStorage, ref, uploadBytes } = await import("firebase/storage");
  if (!auth?.currentUser || !firebaseApp) throw new Error("Entre na sua conta para enviar fotos.");
  const caminho = `fotos/${auth.currentUser.uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  try {
    await uploadBytes(ref(getStorage(firebaseApp), caminho), blob, { contentType: "image/jpeg" });
  } catch (err) {
    throw new Error(err?.code === "storage/unauthorized" ? "Sem permissão para enviar esta foto." : "Não foi possível enviar a foto. Verifique a conexão e tente de novo.");
  }
  return caminho;
}
