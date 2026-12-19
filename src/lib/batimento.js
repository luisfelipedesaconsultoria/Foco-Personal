// O batimento na tela de descanso: o coração (e o anel) pulsam no ritmo real do bracelete, e a tela mostra quanto a frequência
// já caiu desde o fim da série. Só informa: não decide nada (não encerra nem alonga o descanso; isso é do aluno e do personal).
export const BPM_MIN = 30;
export const BPM_MAX = 220;

const valido = (n) => Number.isFinite(n) && n >= BPM_MIN && n <= BPM_MAX;

// Duração de um batimento, em ms, para a animação. O bpm é arredondado de 4 em 4: a animação só muda de ritmo quando o
// coração mudou de verdade, e não a cada leitura (trocar a duração no meio do ciclo faz o desenho dar um salto).
export function periodoDaBatida(bpm) {
  const n = Number(bpm);
  if (!valido(n)) return null;
  return Math.round(60000 / (Math.round(n / 4) * 4));
}

// Quantos bpm caíram desde o começo do descanso (0 se subiu ou ficou igual; null sem leitura de um dos dois).
export function quedaDeBpm(inicial, atual) {
  const [a, b] = [Number(inicial), Number(atual)];
  if (!valido(a) || !valido(b)) return null;
  return Math.max(0, Math.round(a - b));
}
