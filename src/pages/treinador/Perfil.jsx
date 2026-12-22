import React from "react";
import { Titulo } from "../../components/Campo";
import { Link, useOutletContext } from "react-router-dom";
import { Card, RodapeSistema, Recolhe } from "../../components/ui";
import IdentidadePersonal from "../../components/IdentidadePersonal";
import RedefinirSenha from "../../components/RedefinirSenha";
import IdentidadeMarca from "../../components/IdentidadeMarca";
import EditorVitrine from "../../components/EditorVitrine";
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
  if (!treinador) return null;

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

      <Link to="/treinador/contabilidade" className="block mt-3" data-testid="perfil-contabilidade">
        <Card className="flex items-center justify-between gap-3">
          <div>
            <div className="font-bold text-[0.78125rem]">Contabilidade</div>
            <div className="text-[0.75rem] text-muted mt-1">Quanto sobra da sua renda: pessoa física, Simples e CNPJ</div>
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

      <Recolhe titulo="Conta" resumo="Redefinir senha" data-testid="perfil-conta">
        <RedefinirSenha />
      </Recolhe>
      <RodapeSistema className="mt-8 mb-2" />
    </div>
  );
}
