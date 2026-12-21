import React from "react";
import { useNavigate } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { IconVideo, IconSettings, IconList, IconInfo } from "../../icons";

// Mais (admin): o que não precisa de você todo dia.
export default function AdminMais() {
  const navigate = useNavigate();
  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Mais</Titulo>
      <ListaLinhas className="mt-2">
        <LinhaLink icon={IconVideo} titulo="Biblioteca" sub="Exercícios compartilhados com todos os treinadores" onClick={() => navigate("/admin/biblioteca")} />
        <LinhaLink icon={IconSettings} titulo="Configurações" sub="Preço, teste e carência do plano; chave Pix" onClick={() => navigate("/admin/configuracoes")} />
        <LinhaLink icon={IconList} titulo="Registro de ações" sub="Quem mexeu em pagamento, plano e regras, e quando" onClick={() => navigate("/admin/registro")} />
        <LinhaLink icon={IconInfo} titulo="Como usar" sub="O que cada tela da administração faz" onClick={() => navigate("/admin/tutorial")} />
      </ListaLinhas>
    </div>
  );
}
