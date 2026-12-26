import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useApiPost, useAutomacoes } from "../hooks/useData";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "./Toast";
import { Card, Chip, inputCls, TextoDestacado, BotaoPequeno } from "./ui";
import LinhaModo from "./LinhaModo";
import { ASSINATURAS, rotuloAssinatura } from "../lib/movimento";
import { TOLERANCIAS, AVISO_HORAS, REPOR_DIAS, AVISOS_DO_ALUNO, SINAIS_ATENCAO, AVISOS_DE_CUIDADO, ACOES_DO_ASSISTENTE, PADRAO_REGRAS, rotuloTolerancia, rotuloAviso, rotuloPrazo } from "../lib/regras";

const texto = (v) => (v === true ? "ligado" : v === false ? "desligado" : "");

// Três escolhas para uma regra deste aluno: seguir o geral, ligar só para ele ou desligar só para ele.
function TresEstados({ rotulo, valor, geral, onChange, desabilitado }) {
  return (
    <div className="flex gap-2 flex-wrap mt-3" role="group" aria-label={rotulo}>
      <Chip ativo={valor === null} disabled={desabilitado} onClick={() => onChange(null)}>{geral === null || geral === undefined ? "Como no geral" : `Como no geral (${texto(geral)})`}</Chip>
      <Chip ativo={valor === true} disabled={desabilitado} onClick={() => onChange(true)}>Ligado só para ele</Chip>
      <Chip ativo={valor === false} disabled={desabilitado} onClick={() => onChange(false)}>Desligado para ele</Chip>
    </div>
  );
}

// Uma regra com três escolhas (como no geral, ligado, desligado) numa linha só, para listas de várias regras.
function LinhaTres({ id, nome, valor, geral, onChange, desabilitado }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-apoio font-bold flex-1 min-w-0">{nome}</label>
      <select id={id} className={`${inputCls} !w-auto !min-h-[44px] !py-2 text-apoio`} disabled={desabilitado} value={String(valor)} onChange={(e) => onChange(e.target.value === "geral" ? null : e.target.value === "true")}>
        <option value="geral">Como no geral ({geral ? "ligado" : "desligado"})</option>
        <option value="true">Ligado</option>
        <option value="false">Desligado</option>
      </select>
    </div>
  );
}

function Grupo({ rotulo, children }) {
  return (
    <div className="mt-4">
      <div className="text-legenda font-bold text-texto-2 mb-2">{rotulo}</div>
      <div className="flex gap-2 flex-wrap" role="group" aria-label={rotulo}>{children}</div>
    </div>
  );
}

// Combinados de um aluno: o personal decide, regra por regra, o que vale para ele. Sem escolha, vale o geral (Negócio → Regras e avisos automáticos).
export default function CombinadosAluno({ aluno, onSalvo }) {
  const post = useApiPost();
  const toast = useToast();
  const { data: auto } = useAutomacoes();
  const { treinador } = useOutletContext() || {};
  const [salvando, setSalvando] = useState(false);
  const [resp, setResp] = useState(null); // resposta do servidor depois de salvar (valores novos na hora)
  const r = resp || aluno.regras || { proprias: {}, efetivas: {}, combinados: [] };
  const p = r.proprias || {};
  const ef = r.efetivas || {};
  const bloq = ef.bloqueio || { ativo: true, toleranciaDias: 0 };
  const falta = ef.falta || { ativo: false, avisoHoras: 12, reporDias: 14, semAviso: "perde" };
  const { isDemo } = useAuth();
  const geralDe = (grupo, id) => treinador?.regras?.[grupo]?.[id] ?? PADRAO_REGRAS[grupo][id];
  const propria = (grupo, id) => (typeof p[grupo]?.[id] === "boolean" ? p[grupo][id] : "geral");
  const aceite = resp?.aceite || r.aceite || {};
  const geralAuto = (id) => !!(auto?.regras || []).find((x) => x.id === id)?.ativo;

  const enviar = async (corpo, mensagem) => {
    setSalvando(true);
    try {
      const res = await post("/api/alunos?acao=regras", { alunoId: aluno.id, ...corpo });
      if (res && res.efetivas) setResp({ proprias: res.regras || {}, efetivas: res.efetivas, combinados: res.combinados || [], aceite: res.aceite });
      toast(mensagem, "ok");
      onSalvo && onSalvo();
    } catch (err) {
      toast(err.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  // O que o geral diz hoje para cada regra (para mostrar "como no geral").
  const geralBloqueio = treinador?.regras?.bloqueio?.ativo ?? true;
  const geralFalta = treinador?.regras?.falta?.ativo ?? false;
  const geralGamificacao = treinador?.gamificacao !== false;

  return (
    <div>
      <div className="text-apoio text-texto-2 leading-relaxed">
        Aqui você escolhe o que vale só para {aluno.nome.split(" ")[0]}. Onde não houver escolha, vale o geral, definido em Negócio → Regras e avisos automáticos.
      </div>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Mensalidade em atraso</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">{bloq.ativo ? `O treino pausa ${bloq.toleranciaDias > 0 ? `${bloq.toleranciaDias} dias depois` : "no dia seguinte ao"} vencimento.` : "Nada trava por atraso para este aluno."}</div>
        <TresEstados rotulo="Bloqueio por atraso para este aluno" valor={typeof p.bloqueio?.ativo === "boolean" ? p.bloqueio.ativo : null} geral={geralBloqueio} onChange={(v) => enviar({ bloqueio: { ativo: v } }, v === null ? "Segue o geral." : v ? "Bloqueio ligado só para ele." : "Bloqueio desligado para ele.")} desabilitado={salvando} />
        {bloq.ativo && (
          <Grupo rotulo="Tolerância depois do vencimento">
            {TOLERANCIAS.map((d) => (
              <Chip key={d} ativo={bloq.toleranciaDias === d} disabled={salvando} onClick={() => enviar({ bloqueio: { toleranciaDias: d } }, `Tolerância de ${rotuloTolerancia(d).toLowerCase()} para ele.`)}>{rotuloTolerancia(d)}</Chip>
            ))}
            {typeof p.bloqueio?.toleranciaDias === "number" && (
              <Chip ativo={false} disabled={salvando} onClick={() => enviar({ bloqueio: { toleranciaDias: null } }, "Tolerância volta ao geral.")}>Voltar ao geral</Chip>
            )}
          </Grupo>
        )}
        {bloq.ativo && (
          <div className="mt-3">
            <LinhaTres id="bloqueio-provisorio" nome="Treina até conferir, se avisar que pagou" valor={typeof p.bloqueio?.provisorio === "boolean" ? p.bloqueio.provisorio : "geral"} geral={treinador?.regras?.bloqueio?.provisorio ?? true} desabilitado={salvando} onChange={(x) => enviar({ bloqueio: { provisorio: x } }, x === null ? "Aviso de pagamento: segue o geral." : x ? "Quem avisar que pagou treina até você conferir." : "O aviso de pagamento não libera o treino dele.")} />
          </div>
        )}
        <div className="mt-3">
          <LinhaTres id="cobranca-sugerir" nome="Aparece em Falta cobrar" valor={propria("cobranca", "sugerirMes")} geral={geralDe("cobranca", "sugerirMes")} desabilitado={salvando} onChange={(x) => enviar({ cobranca: { sugerirMes: x } }, x === null ? "Falta cobrar: segue o geral." : x ? "Falta cobrar: ele aparece quando faltar a cobrança." : "Falta cobrar: ele não aparece.")} />
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Faltas e reposição</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">
          {falta.ativo ? `O aluno avisa pelo app até ${rotuloAviso(falta.avisoHoras).toLowerCase()}, repõe em até ${falta.reporDias} dias.` : "Sem aviso de falta pelo app para este aluno."}
        </div>
        <TresEstados rotulo="Faltas e reposição para este aluno" valor={typeof p.falta?.ativo === "boolean" ? p.falta.ativo : null} geral={geralFalta} onChange={(v) => enviar({ falta: { ativo: v } }, v === null ? "Segue o geral." : v ? "Faltas e reposição ligadas para ele." : "Faltas e reposição desligadas para ele.")} desabilitado={salvando} />
        {falta.ativo && (
          <>
            <Grupo rotulo="Quanto antes ele precisa avisar">
              {AVISO_HORAS.map((h) => (
                <Chip key={h} ativo={falta.avisoHoras === h} disabled={salvando} onClick={() => enviar({ falta: { avisoHoras: h } }, `Aviso ${rotuloAviso(h).toLowerCase()} para ele.`)}>{rotuloAviso(h)}</Chip>
              ))}
            </Grupo>
            <Grupo rotulo="Prazo para repor a aula">
              {REPOR_DIAS.map((d) => (
                <Chip key={d} ativo={falta.reporDias === d} disabled={salvando} onClick={() => enviar({ falta: { reporDias: d } }, `Reposição em até ${d} dias para ele.`)}>{rotuloPrazo(d)}</Chip>
              ))}
            </Grupo>
            <Grupo rotulo="Se avisar tarde ou faltar sem avisar">
              <Chip ativo={falta.semAviso === "perde"} disabled={salvando} onClick={() => enviar({ falta: { semAviso: "perde" } }, "Aviso tarde: a aula é dada.")}>A aula é dada</Chip>
              <Chip ativo={falta.semAviso === "repoe"} disabled={salvando} onClick={() => enviar({ falta: { semAviso: "repoe" } }, "Aviso tarde: ainda pode repor.")}>Ainda pode repor</Chip>
            </Grupo>
          </>
        )}
        {p.falta && Object.keys(p.falta).length > 1 && (
          <BotaoPequeno disabled={salvando} onClick={() => enviar({ falta: { avisoHoras: null, reporDias: null, semAviso: null } }, "Prazos voltam ao geral.")} className="mt-3">Voltar os prazos ao geral</BotaoPequeno>
        )}
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Níveis, XP e conquistas</div>
        <TresEstados rotulo="Níveis e conquistas para este aluno" valor={typeof p.gamificacao === "boolean" ? p.gamificacao : null} geral={geralGamificacao} onChange={(v) => enviar({ gamificacao: v }, v === null ? "Segue o geral." : v ? "Níveis e conquistas ligados para ele." : "Níveis e conquistas desligados para ele.")} desabilitado={salvando} />
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Avisos automáticos para ele</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">Cada aviso pode seguir o geral, ficar ligado só para ele ou desligado só para ele.</div>
        <div className="mt-3 space-y-2.5">
          {AVISOS_DO_ALUNO.map(({ id, nome }) => {
            const v = p.automacoes && typeof p.automacoes[id] === "boolean" ? p.automacoes[id] : "geral";
            return (
              <div key={id} className="flex items-center justify-between gap-3">
                <label htmlFor={`aviso-${id}`} className="text-apoio font-bold flex-1 min-w-0">{nome}</label>
                <select id={`aviso-${id}`} className={`${inputCls} !w-auto !min-h-[44px] !py-2 text-apoio`} disabled={salvando} value={String(v)} onChange={(e) => {
                  const x = e.target.value === "geral" ? null : e.target.value === "true";
                  enviar({ automacoes: { [id]: x } }, x === null ? `${nome}: segue o geral.` : x ? `${nome}: ligado só para ele.` : `${nome}: desligado para ele.`);
                }}>
                  <option value="geral">Como no geral ({geralAuto(id) ? "ligado" : "desligado"})</option>
                  <option value="true">Ligado</option>
                  <option value="false">Desligado</option>
                </select>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Quando entra na sua fila</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">Quais sinais colocam {aluno.nome.split(" ")[0]} na fila da Hoje. Sumiu, mensalidade e reposição aparecem sempre.</div>
        <div className="mt-3 space-y-2.5">
          {SINAIS_ATENCAO.map(({ id, nome }) => (
            <LinhaTres key={id} id={`sinal-${id}`} nome={nome} valor={propria("atencao", id)} geral={geralDe("atencao", id)} desabilitado={salvando} onChange={(x) => enviar({ atencao: { [id]: x } }, x === null ? `${nome}: segue o geral.` : x ? `${nome}: ligado só para ele.` : `${nome}: desligado para ele.`)} />
          ))}
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Avisos de cuidado</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">Quais sugestões de mensagem aparecem para {aluno.nome.split(" ")[0]}. {aluno.dataNascimento ? "" : "Para o aniversário, informe a data de nascimento em Editar dados."}</div>
        <div className="mt-3 space-y-2.5">
          {AVISOS_DE_CUIDADO.map(({ id, nome }) => (
            <LinhaTres key={id} id={`cuidado-${id}`} nome={nome} valor={propria("cuidado", id)} geral={geralDe("cuidado", id)} desabilitado={salvando} onChange={(x) => enviar({ cuidado: { [id]: x } }, x === null ? `${nome}: segue o geral.` : x ? `${nome}: ligado só para ele.` : `${nome}: desligado para ele.`)} />
          ))}
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Assistente</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">O que o sistema prepara para você sobre {aluno.nome.split(" ")[0]}: perguntar, enviar sozinho ou desligar.</div>
        <div className="mt-1">
          {ACOES_DO_ASSISTENTE.map(({ id, nome, sozinho }) => (
            <LinhaModo key={id} id={`assistente-${id}`} nome={nome} valor={typeof p.assistente?.[id] === "string" ? p.assistente[id] : null} geral={geralDe("assistente", id)} sozinho={sozinho} desabilitado={salvando} onChange={(x) => enviar({ assistente: { [id]: x } }, x === null ? `${nome}: segue o geral.` : `${nome}: ${x === "sozinho" ? "o app envia sozinho" : x === "perguntar" ? "pergunta a você" : "desligado"} para ele.`)} />
          ))}
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Treino</div>
        <div className="mt-3">
          <LinhaTres id="treino-troca" nome="Troca o exercício do dia" valor={propria("treino", "trocaExercicio")} geral={geralDe("treino", "trocaExercicio")} desabilitado={salvando} onChange={(x) => enviar({ treino: { trocaExercicio: x } }, x === null ? "Troca de exercício: segue o geral." : x ? "Troca de exercício: ele pode trocar." : "Troca de exercício: só você troca.")} />
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Saúde</div>
        <div className="mt-3">
          <LinhaTres id="saude-travar" nome="Exigir liberação médica para periodizar" valor={propria("saude", "travar")} geral={geralDe("saude", "travar")} desabilitado={salvando} onChange={(x) => enviar({ saude: { travar: x } }, x === null ? "Liberação médica: segue o geral." : x ? "Liberação médica: exigida para ele." : "Liberação médica: não exigida para ele.")} />
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Treinos revisados</div>
        <div className="mt-3">
          <LinhaTres id="revisao-ativa" nome="Treinos dele aparecem para você revisar" valor={propria("revisao", "ativa")} geral={geralDe("revisao", "ativa")} desabilitado={salvando} onChange={(x) => enviar({ revisao: { ativa: x } }, x === null ? "Revisão dos treinos: segue o geral." : x ? "Os treinos dele entram na sua fila de revisão." : "Os treinos dele não entram na sua fila.")} />
        </div>
        <div className="mt-3">
          <LinhaTres id="revisao-aluno" nome="Ele vê que o treino foi visto" valor={propria("revisao", "aluno")} geral={geralDe("revisao", "aluno")} desabilitado={salvando} onChange={(x) => enviar({ revisao: { aluno: x } }, x === null ? "Selo de visto: segue o geral." : x ? "Ele vê quando você viu o treino." : "Ele não vê o selo de visto.")} />
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Testes físicos</div>
        <div className="mt-3">
          <LinhaTres id="testes-faixa" nome="Vê a faixa da tabela oficial" valor={propria("testes", "classificacao")} geral={geralDe("testes", "classificacao")} desabilitado={salvando} onChange={(x) => enviar({ testes: { classificacao: x } }, x === null ? "Faixa dos testes: segue o geral." : x ? "Faixa dos testes: ele vê." : "Faixa dos testes: só você vê.")} />
        </div>
        <div className="mt-3">
          <LinhaTres id="testes-sugerir" nome="Sugerir testes pela anamnese" valor={propria("testes", "sugerir")} geral={geralDe("testes", "sugerir")} desabilitado={salvando} onChange={(x) => enviar({ testes: { sugerir: x } }, x === null ? "Testes sugeridos: segue o geral." : x ? "Testes sugeridos: ligado para ele." : "Testes sugeridos: desligado para ele.")} />
        </div>
        <div className="mt-3">
          <LinhaTres id="testes-pedir-auto" nome="Pedir os testes sozinho (online)" valor={propria("testes", "pedirAuto")} geral={geralDe("testes", "pedirAuto")} desabilitado={salvando} onChange={(x) => enviar({ testes: { pedirAuto: x } }, x === null ? "Pedido de testes: segue o geral." : x ? "Pedido de testes: sai sozinho para ele." : "Pedido de testes: espera o seu toque.")} />
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Movimento do app</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">O jeito do app responder para {aluno.nome.split(" ")[0]}: {rotuloAssinatura(ef.movimento?.assinatura).toLowerCase()}.</div>
        <Grupo rotulo="Assinatura de movimento">
          <Chip ativo={!p.movimento?.assinatura} disabled={salvando} className="!min-h-[44px]" onClick={() => enviar({ movimento: { assinatura: null } }, "Movimento: segue o geral.")}>{`Como no geral (${rotuloAssinatura(geralDe("movimento", "assinatura")).toLowerCase()})`}</Chip>
          {ASSINATURAS.map((a) => (
            <Chip key={a.id} ativo={p.movimento?.assinatura === a.id} disabled={salvando} className="!min-h-[44px]" onClick={() => enviar({ movimento: { assinatura: a.id } }, `Movimento ${a.nome.toLowerCase()} só para ele.`)}>{a.nome}</Chip>
          ))}
        </Grupo>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Cardio e aula ao vivo</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">O cardio que {aluno.nome.split(" ")[0]} faz por conta e o que ele vê no fim da aula.</div>
        <div className="mt-3">
          <LinhaTres id="cardio-extra" nome="Cardio extra" valor={propria("cardio", "extra")} geral={geralDe("cardio", "extra")} desabilitado={salvando} onChange={(x) => enviar({ cardio: { extra: x } }, x === null ? "Cardio extra: segue o geral." : x ? "Cardio extra: ele pode treinar por conta." : "Cardio extra: só na aula ou no treino.")} />
        </div>
        <div className="mt-3">
          <LinhaTres id="cardio-zonas" nome="Vê as zonas de corrida" valor={propria("cardio", "zonasAluno")} geral={geralDe("cardio", "zonasAluno")} desabilitado={salvando} onChange={(x) => enviar({ cardio: { zonasAluno: x } }, x === null ? "Zonas de corrida: segue o geral." : x ? "Zonas de corrida: ele vê." : "Zonas de corrida: só você vê.")} />
        </div>
        <div className="mt-3">
          <LinhaTres id="aula-podio" nome="Pódio da turma" valor={propria("aula", "podioAoAluno")} geral={geralDe("aula", "podioAoAluno")} desabilitado={salvando} onChange={(x) => enviar({ aula: { podioAoAluno: x } }, x === null ? "Pódio da turma: segue o geral." : x ? "Pódio da turma: ele vê." : "Pódio da turma: só a posição dele.")} />
        </div>
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">Confirmação dos combinados</div>
        <div className="text-legenda text-texto-2 mt-1 leading-relaxed">
          {!(r.combinados || []).length
            ? "Nenhuma regra vale para este aluno: não há o que confirmar."
            : aceite.aceito
              ? `Confirmou em ${new Date(aceite.em).toLocaleDateString("pt-BR")}.`
              : aceite.desatualizado
                ? "Confirmou antes, mas as regras mudaram desde então. Falta confirmar de novo."
                : aceite.exigido
                  ? "Ainda não confirmou."
                  : "Desligado: o aluno só lê os combinados."}
        </div>
        <TresEstados rotulo="Pedir a confirmação dos combinados para este aluno" valor={typeof p.aceite?.ativo === "boolean" ? p.aceite.ativo : null} geral={geralDe("aceite", "ativo")} onChange={(v) => enviar({ aceite: { ativo: v } }, v === null ? "Segue o geral." : v ? "Vai pedir a confirmação para ele." : "Não pede a confirmação para ele.")} desabilitado={salvando} />
        {aceite.exigido && !aceite.aceito && (r.combinados || []).length > 0 && (
          <button
            disabled={salvando}
            onClick={async () => {
              setSalvando(true);
              try {
                if (!isDemo) await post("/api/combinados?acao=pedir", { alunoId: aluno.id });
                toast("Aviso enviado. Ele lê e confirma no perfil.", "ok");
              } catch (err) {
                toast(err.message || "Não foi possível avisar.");
              } finally {
                setSalvando(false);
              }
            }}
            className="mt-3 min-h-[44px] px-4 rounded-cartao bg-superficie-2 font-bold text-apoio toque"
          >
            Lembrar de confirmar
          </button>
        )}
      </Card>

      <Card className="mt-3">
        <div className="font-bold text-corpo">O que {aluno.nome.split(" ")[0]} lê em “Combinados”</div>
        {(r.combinados || []).length ? (
          <div className="mt-2 space-y-3">
            {r.combinados.map((c) => (
              <div key={c.id}>
                <div className="text-apoio font-bold">{c.titulo}</div>
                <div className="text-legenda text-texto-2 mt-0.5 leading-relaxed">{c.texto}</div>
              </div>
            ))}
          </div>
        ) : (
          <TextoDestacado compacto className="mt-1" texto={"Nenhuma regra vale para este aluno. Ele não vê a seção Combinados."} />
        )}
      </Card>

      {Object.keys(p).length > 0 && (
        <BotaoPequeno disabled={salvando} onClick={() => enviar({ restaurar: true }, "Tudo volta ao geral para este aluno.")} className="mt-4">Voltar tudo ao geral</BotaoPequeno>
      )}
    </div>
  );
}
