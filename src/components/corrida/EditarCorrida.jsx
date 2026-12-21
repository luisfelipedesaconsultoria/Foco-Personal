import React, { useState } from "react";
import { Sheet, Chip, PrimaryButton, OutlineButton, Recolhe } from "../ui";
import { ESTIMULOS, TROCAVEIS, ehFixa } from "../../lib/corridaCatalogo";
import { DIAS_CURTOS, DIAS_LONGOS } from "../../lib/corridaUi";

const Rotulo = ({ children }) => <div className="text-[0.75rem] font-extrabold tracking-wider uppercase text-muted mb-1.5">{children}</div>;
const CAMPO = "w-full rounded-[12px] border-[1.5px] border-line bg-surface px-3 text-[0.9375rem]";
const nomeDe = (id) => (ESTIMULOS.find((e) => e.id === id) || {}).nome || id;

// Quem edita guarda e fecha: o chamador faz a chamada ao servidor (`salvar(corpo)`) e mostra o aviso.
function useSalvar(salvar, fechar) {
  const [ocupado, setOcupado] = useState(false);
  return [ocupado, async (corpo) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      if (await salvar(corpo)) fechar();
    } finally {
      setOcupado(false);
    }
  }];
}

// O texto da semana, em primeira pessoa (é o que o aluno lê). Vazio volta ao texto que o sistema escreveria.
export function EditarSemana({ semana, salvar, onClose }) {
  const [texto, setTexto] = useState(semana.explicacao || "");
  const [nota, setNota] = useState(semana.nota || "");
  const [ocupado, enviar] = useSalvar(salvar, onClose);
  return (
    <Sheet title={`Texto da semana ${semana.n}`} onClose={onClose}>
      <div className="space-y-3" data-testid="editar-semana">
        <p className="text-[0.8125rem] text-muted leading-relaxed">O aluno lê isto no topo da semana, como se fosse você falando. Pode reescrever do seu jeito.</p>
        <label className="block text-[0.8125rem] font-bold">Explicação da semana
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} maxLength={1200} className={`${CAMPO} mt-1 py-2.5 leading-relaxed`} aria-label="Explicação da semana" data-testid="semana-texto" />
          <span className="block text-[0.75rem] text-muted font-normal mt-0.5">{texto.length} de 1200 letras</span>
        </label>
        <label className="block text-[0.8125rem] font-bold">Nota curta da fase
          <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} className={`${CAMPO} mt-1 min-h-[44px]`} aria-label="Nota da semana" />
        </label>
        <PrimaryButton disabled={ocupado} onClick={() => enviar({ acao: "editar_semana", semana: semana.n, explicacao: texto, nota })} data-testid="semana-salvar">Salvar</PrimaryButton>
        <OutlineButton disabled={ocupado} onClick={() => enviar({ acao: "editar_semana", semana: semana.n, explicacao: "" })} data-testid="semana-restaurar">Voltar ao texto do sistema</OutlineButton>
      </div>
    </Sheet>
  );
}

// Os blocos que o personal pode mexer: a zona (Z1 a Z5) e a quantidade (km ou minutos). Blocos repetidos mantêm as repetições.
const limpar = (b) => {
  const base = { papel: b.papel, zona: b.zona };
  if (b.reps) return { ...base, reps: b.reps, ...(b.metros ? { metros: b.metros } : b.seg ? { seg: b.seg } : { min: b.min }), pausa: b.pausa ? { zona: b.pausa.zona, tipo: b.pausa.tipo, ...(b.pausa.seg ? { seg: b.pausa.seg } : { min: b.pausa.min }) } : undefined };
  return b.km != null ? { ...base, km: b.km } : { ...base, min: b.min };
};

// Um treino: trocar o estímulo, a distância, o dia, a nota e as zonas de cada bloco. Cada seção salva sozinha.
export function EditarSessao({ semana, sessao, salvar, onClose }) {
  const [km, setKm] = useState(String(sessao.distanciaKm));
  const [nota, setNota] = useState(sessao.nota || "");
  const [blocos, setBlocos] = useState(() => (sessao.blocos || []).map(limpar));
  const [ocupado, enviar] = useSalvar(salvar, onClose);
  const base = { acao: "editar_sessao", semana: semana.n, id: sessao.id };
  const fixa = ehFixa(sessao);
  const mudarBloco = (i, p) => setBlocos((l) => l.map((b, j) => (j === i ? { ...b, ...p } : b)));
  const descricao = (b) => (b.reps ? `${b.reps} × ${b.metros ? `${b.metros} m` : b.seg ? `${b.seg} s` : `${b.min} min`}` : b.km != null ? `${b.km} km` : `${b.min} min`);
  return (
    <Sheet title={`Editar: ${sessao.nome}`} onClose={onClose}>
      <div className="space-y-4" data-testid="editar-sessao">
        {!fixa && (
          <div>
            <Rotulo>Trocar o estímulo</Rotulo>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trocar o estímulo">
              {TROCAVEIS.map((id) => <Chip key={id} ativo={sessao.tipo === id} disabled={ocupado} onClick={() => enviar({ ...base, trocarPara: id })} data-testid={`trocar-${id}`}>{nomeDe(id)}</Chip>)}
            </div>
            <p className="text-[0.75rem] text-muted mt-1.5 leading-snug">O treino novo mantém o dia e usa a distância e as zonas do aluno.</p>
          </div>
        )}
        <div>
          <Rotulo>Dia da semana</Rotulo>
          <div className="grid grid-cols-7 gap-1" role="group" aria-label="Dia do treino">
            {[1, 2, 3, 4, 5, 6, 7].map((d) => <Chip key={d} ativo={sessao.dia === d} disabled={ocupado} onClick={() => d !== sessao.dia && enviar({ ...base, dia: d })} className="!px-0 !rounded-[10px] capitalize" aria-label={DIAS_LONGOS[d]}>{DIAS_CURTOS[d]}</Chip>)}
          </div>
          <p className="text-[0.75rem] text-muted mt-1.5 leading-snug">Se o dia já tem treino, os dois trocam de lugar.</p>
        </div>
        <div>
          <Rotulo>Distância total</Rotulo>
          <div className="flex gap-2">
            <input className={`${CAMPO} min-h-[44px] flex-1`} inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} aria-label="Distância em quilômetros" data-testid="sessao-km" />
            <button type="button" disabled={ocupado} onClick={() => enviar({ ...base, distanciaKm: km.replace(",", ".") })} className="min-h-[44px] px-4 rounded-[12px] bg-green text-onGreen text-[0.875rem] font-extrabold toque" data-testid="sessao-km-salvar">Aplicar</button>
          </div>
        </div>
        <div>
          <Rotulo>Nota do treino</Rotulo>
          <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={3} maxLength={400} className={`${CAMPO} py-2.5`} aria-label="Nota do treino" data-testid="sessao-nota" />
          <OutlineButton disabled={ocupado} onClick={() => enviar({ ...base, nota })} data-testid="sessao-nota-salvar">Salvar nota</OutlineButton>
        </div>
        {!["prova", "caminhada_corrida"].includes(sessao.tipo) && (
          <Recolhe titulo="Blocos e zonas" resumo="Mude a zona de cada bloco" semMargem data-testid="sessao-blocos">
            <ul className="space-y-3">
              {blocos.map((b, i) => (
                <li key={i} data-testid="editar-bloco">
                  <div className="text-[0.8125rem] font-bold mb-1">{i + 1}. {descricao(b)}</div>
                  <div className="grid grid-cols-5 gap-1" role="group" aria-label={`Zona do bloco ${i + 1}`}>
                    {[1, 2, 3, 4, 5].map((z) => <Chip key={z} ativo={b.zona === z} onClick={() => mudarBloco(i, { zona: z })} className="!px-0 !rounded-[10px]" aria-label={`Zona ${z}`}>Z{z}</Chip>)}
                  </div>
                </li>
              ))}
            </ul>
            <PrimaryButton disabled={ocupado} onClick={() => enviar({ ...base, blocos })} data-testid="sessao-blocos-salvar">Salvar blocos</PrimaryButton>
          </Recolhe>
        )}
      </div>
    </Sheet>
  );
}
