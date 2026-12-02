import { supabase } from "./supabase";

// 6 caracteres sem 0/O/1/I (evita confusão ao ditar o código), gerados com
// crypto — a sala é um canal Realtime público, o código é a única barreira.
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateRoomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ROOM_ALPHABET[b % ROOM_ALPHABET.length]).join("");
}

export function roomChannelName(treinadorId, code) {
  return `hr-room-${treinadorId}-${code}`;
}

export function joinHRRoom({ treinadorId, code, participant, onSync, onHRUpdate, onSubscribed }) {
  if (!supabase) throw new Error("Sala remota indisponível — Supabase Realtime não configurado.");
  const channel = supabase.channel(roomChannelName(treinadorId, code), {
    config: { presence: { key: participant.id } },
  });

  channel.on("presence", { event: "sync" }, () => onSync?.(channel.presenceState()));
  channel.on("broadcast", { event: "hr" }, ({ payload }) => onHRUpdate?.(payload));

  channel.subscribe((status) => {
    if (status === "SUBSCRIBED") {
      channel.track({ ...participant, joinedAt: Date.now() });
      onSubscribed?.();
    }
  });

  return channel;
}

export function broadcastHR(channel, participantId, data) {
  if (!channel) return;
  channel.send({ type: "broadcast", event: "hr", payload: { participantId, ...data, at: Date.now() } });
}

export function leaveHRRoom(channel) {
  if (!channel) return;
  channel.untrack();
  supabase?.removeChannel(channel);
}
