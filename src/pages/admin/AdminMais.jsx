import React from "react";
import { useNavigate } from "react-router-dom";
import { Titulo } from "../../components/Campo";
import { ListaLinhas, LinhaLink } from "../../components/ui";
import { IconVideo, IconSettings } from "../../icons";

// Mais (admin): o que não precisa de você todo dia.
export default function AdminMais() {
  const navigate = useNavigate();
  return (
    <div className="px-[18px] pt-5 pb-4 page-enter">
      <Titulo>Mais</Titulo>
      <ListaLinhas className="mt-2">
        <LinhaLink icon={IconVideo} titulo="Biblioteca" sub="Exercícios compartilhados com todos os treinadores" onClick={() => navigate("/admin/biblioteca")} />
        <LinhaLink icon={IconSettings} titulo="Configurações" sub="Trial e planos padrão" onClick={() => navigate("/admin/configuracoes")} />
      </ListaLinhas>
    </div>
  );
}
