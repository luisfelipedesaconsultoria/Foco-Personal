import { auth, firebaseApp } from "./firebase";

export const MAX_VIDEO_MB = 60;
export const MAX_RECADO_MB = 100;

// Apaga um vídeo que o próprio usuário enviou (ex.: o personal desistiu do vídeo de um teste antes de registrar).
// Não falha alto: se não der para apagar, o arquivo só fica sem uso.
export async function apagarVideo(caminho) {
  try {
    if (!caminho || !firebaseApp) return;
    const { getStorage, ref, deleteObject } = await import("firebase/storage");
    await deleteObject(ref(getStorage(firebaseApp), caminho));
  } catch {
    /* sem permissão ou já apagado */
  }
}

// Envia o vídeo direto do celular para o Firebase Storage, na pasta do próprio
// aluno (videos/<uid>/...), e devolve o caminho para registrar na API.
// `onProgress` recebe um número de 0 a 100.
// `pasta` e `maxMb` mudam para o recado do treinador (recados/<uid>, até 100 MB).
export async function uploadVideo(file, onProgress, { pasta = "videos", maxMb = MAX_VIDEO_MB } = {}) {
  // O módulo de Storage só é baixado quando alguém realmente envia um vídeo.
  const { getStorage, ref, uploadBytesResumable } = await import("firebase/storage");
  return new Promise((resolve, reject) => {
    if (!auth?.currentUser || !firebaseApp) {
      reject(new Error("Entre na sua conta para enviar vídeos."));
      return;
    }
    if (!file.type.startsWith("video/")) {
      reject(new Error("Escolha um arquivo de vídeo."));
      return;
    }
    if (file.size > maxMb * 1024 * 1024) {
      reject(new Error(`Vídeo grande demais (máx. ${maxMb} MB). Grave um trecho mais curto ou em qualidade menor.`));
      return;
    }

    const extensao = (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
    const nome = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;
    const caminho = `${pasta}/${auth.currentUser.uid}/${nome}`;

    const tarefa = uploadBytesResumable(ref(getStorage(firebaseApp), caminho), file, { contentType: file.type });
    tarefa.on(
      "state_changed",
      (snap) => onProgress?.(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      (err) => {
        if (err.code === "storage/unauthorized") reject(new Error("Sem permissão para enviar este vídeo."));
        else if (err.code === "storage/canceled") reject(new Error("Envio cancelado."));
        else reject(new Error("Não foi possível enviar o vídeo. Verifique a conexão e tente de novo."));
      },
      () => resolve(caminho)
    );
  });
}
