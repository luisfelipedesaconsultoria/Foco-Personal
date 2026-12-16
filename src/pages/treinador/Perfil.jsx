import React, { useState } from "react";
import { Titulo } from "../../components/Campo";
import { Link, useOutletContext } from "react-router-dom";
import { Card, RodapeSistema, Recolhe } from "../../components/ui";
import IdentidadePersonal from "../../components/IdentidadePersonal";
import { useToast } from "../../components/Toast";
import { useApiPost } from "../../hooks/useData";
import RedefinirSenha from "../../components/RedefinirSenha";
import IdentidadeMarca from "../../components/IdentidadeMarca";
import EditorVitrine from "../../components/EditorVitrine";
import { ativarPush } from "../../lib/push";
import { useAuth } from "../../hooks/useAuth";
import { precoDoPlano } from "../../lib/plataforma";

// Resumo de uma linha da assinatura para o perfil.
function textoPlano(a) {
  const dias = a.diasRestantes;
  if (a.estado === "trial") return dias == null ? "Teste grátis" : `Teste grátis: ${dias <= 0 ? "termina hoje" : `${dias} dia${dias === 1 ? "" : "s"} restantes`}`;
  if (a.estado === "trial_vencido") return `Teste terminou · assine por ${precoDoPlano(a)} por mês`;
  if (a.estado === "em_atraso") return "Mês pago venceu · renove para não interromper";
  if (a.estado === "vencido") return "Assinatura vencida · só consulta até renovar";
  return a.planoAte ? `Ativo até ${new Date(a.planoAte).toLocaleDateString("pt-BR")}` : "Ativo";
}

export default function Perfil() {
  const { treinador } = useOutletContext();
  const post = useApiPost();
  const toast = useToast();
  const [lembretes, setLembretes] = useState(!!treinador?.lembretesAuto);
  const [salvando, setSalvando] = useState(false);
  const { isDemo } = useAuth();
  const [avisos, setAvisos] = useState(!!treinador?.pushAtivo);
  const [ativando, setAtivando] = useState(false);
  if (!treinador) return null;

  // O aviso é do aparelho: ativar aqui tira dele a conta que usava antes (aluno ou outra).
  const ativarAvisos = async () => {
    setAtivando(true);
    try {
      if (!isDemo) await ativarPush();
      setAvisos(true);
      toast("Avisos ativados neste aparelho.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível ativar os avisos.");
    } finally {
      setAtivando(false);
    }
  };

  const alternar = async () => {
    const novo = !lembretes;
    setSalvando(true);
    try {
      await post("/api/config-treinador", { lembretesAuto: novo });
      setLembretes(novo);
      toast(novo ? "Lembretes automáticos ligados." : "Lembretes automáticos desligados.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível salvar a configuração.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="px-[18px] pt-6 pb-4 page-enter">
      <Titulo>Perfil</Titulo>

      <Link to="/treinador/plano" className="block mt-4">
        <Card className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[0.78125rem]">Plano e assinatura</div>
            <div className="text-[0.75rem] text-muted mt-1">{treinador.assinatura ? textoPlano(treinador.assinatura) : `Plano Foco Personal · ${precoDoPlano()} por mês`}</div>
          </div>
          <span className="text-greenText font-bold text-[0.8125rem]">Ver</span>
        </Card>
      </Link>

      <Recolhe titulo="Seus dados e marca" resumo="Foto, nome, logo e contato que o aluno vê" data-testid="perfil-dados" semPadding>
        <div className="p-2"><IdentidadePersonal treinador={treinador} /></div>
      </Recolhe>

      <Recolhe titulo="Identidade do app" resumo="A cor do app dos seus alunos" data-testid="perfil-cor" semPadding>
        <div className="p-2"><IdentidadeMarca corAtual={treinador.marcaCor} onSalvo={(hex) => { treinador.marcaCor = hex; }} /></div>
      </Recolhe>

      <Recolhe titulo="Meu painel e vitrine do aluno" resumo="Destaques e o que aparece no início" data-testid="perfil-vitrine" semPadding>
        <div className="p-2"><EditorVitrine treinador={treinador} /></div>
      </Recolhe>

      <Link to="/treinador/combinados" className="block mt-3">
        <Card className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[0.78125rem]">Regras e combinados</div>
            <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">Atraso na mensalidade, faltas e reposição, níveis e conquistas. Você decide o que vale para todos e o que muda para cada aluno.</div>
          </div>
          <span className="text-greenText font-bold text-[0.8125rem]">Abrir</span>
        </Card>
      </Link>

      <Recolhe titulo="Lembretes e avisos" resumo={`Quem sumiu: ${lembretes ? "ligado" : "desligado"} · Avisos neste aparelho: ${avisos ? "ativados" : "desativados"}`} data-testid="perfil-avisos">
      <div className="space-y-2.5">
      <Card className="flex items-center justify-between gap-4 !bg-surface2">
        <div>
          <div className="font-bold text-[0.78125rem]">Push para quem sumiu</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
            Todo dia às 9h, o aluno com push ativado que ficou de 3 a 14 dias sem treinar recebe um lembrete. No máximo um a cada 4 dias.
          </div>
        </div>
        <button
          role="switch"
          aria-checked={lembretes}
          aria-label="Lembretes automáticos"
          onClick={alternar}
          disabled={salvando}
          className={`relative w-11 h-6 rounded-[12px] flex-shrink-0 transition-colors disabled:opacity-50 ${lembretes ? "bg-green" : "bg-line"}`}
        >
          <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${lembretes ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </Card>

      <Card className="flex items-center justify-between gap-4 !bg-surface2">
        <div>
          <div className="font-bold text-[0.78125rem]">Receber avisos de alunos</div>
          <div className="text-[0.75rem] text-muted mt-1 leading-relaxed">
            Check-in, pagamento informado, vídeo para corrigir e avaliação nova chegam neste aparelho. Cada aparelho recebe os avisos de uma conta só: a última que ativou.
          </div>
        </div>
        {avisos ? (
          <span className="text-[0.75rem] font-bold text-greenText bg-greenDim px-2.5 py-1.5 rounded-[12px] flex-shrink-0">Ativados</span>
        ) : (
          <button onClick={ativarAvisos} disabled={ativando} className="bg-green text-onGreen font-extrabold text-[0.75rem] px-3.5 py-2 rounded-[12px] flex-shrink-0 disabled:opacity-60">
            {ativando ? "Ativando…" : "Ativar"}
          </button>
        )}
      </Card>

      </div>
      </Recolhe>

      <Recolhe titulo="Conta" resumo="Redefinir senha" data-testid="perfil-conta">
        <RedefinirSenha />
      </Recolhe>
      <RodapeSistema className="mt-8 mb-2" />
    </div>
  );
}
