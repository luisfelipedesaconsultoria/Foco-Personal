import { auth, firebaseApp } from "./firebase";
import { apiPost } from "./api";

export const MAX_FOTO_MB = 12;
const LADO = 512;

// Reduz a foto para um quadrado de 512 px (recorte central) em JPEG. Fotos de
// celular têm vários MB; assim sobe rápido e a regra de 3 MB do Storage nunca atrapalha.
export function reduzirFoto(arquivo) {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith("image/")) {
      reject(new Error("Escolha um arquivo de imagem."));
      return;
    }
    if (arquivo.size > MAX_FOTO_MB * 1024 * 1024) {
      reject(new Error(`Imagem grande demais (máx. ${MAX_FOTO_MB} MB).`));
      return;
    }
    const url = URL.createObjectURL(arquivo);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const lado = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = LADO;
      canvas.height = LADO;
      canvas.getContext("2d").drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, LADO, LADO);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Não foi possível preparar a imagem."))), "image/jpeg", 0.85);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível abrir essa imagem. Tente outra."));
    };
    img.src = url;
  });
}

// Sobe a foto para avatars/<uid>/ no Storage e registra o link na API.
// Devolve o link novo (com um parâmetro de versão, para o navegador não manter a antiga).
export async function enviarFoto(arquivo) {
  if (!auth?.currentUser || !firebaseApp) throw new Error("Entre na sua conta para trocar a foto.");
  const blob = await reduzirFoto(arquivo);
  const { getStorage, ref, uploadBytes, getDownloadURL } = await import("firebase/storage");
  const caminho = `avatars/${auth.currentUser.uid}/perfil-${Date.now()}.jpg`;
  const r = ref(getStorage(firebaseApp), caminho);
  try {
    await uploadBytes(r, blob, { contentType: "image/jpeg" });
  } catch (err) {
    throw new Error(err?.code === "storage/unauthorized" ? "Sem permissão para enviar a foto." : "Não foi possível enviar a foto. Verifique a conexão e tente de novo.");
  }
  const url = await getDownloadURL(r);
  await apiPost("/api/foto", { url });
  return url;
}

export async function removerFoto() {
  await apiPost("/api/foto", { url: null });
}
