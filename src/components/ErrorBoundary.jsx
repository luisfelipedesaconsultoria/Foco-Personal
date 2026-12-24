import React from "react";
import { relatarErro } from "../lib/erros";

// Evita a tela em branco quando algum componente quebra e manda o erro para a captura (lib/erros.js).
// `area`: "app" (tela cheia, a raiz) ou "aluno" | "treinador" | "admin" (só o miolo de dentro do layout: topo e menu continuam de pé).
// Num layout a tela se recupera sozinha ao trocar de rota (`chave`) e tem o botão "Tentar de novo".
export default class ErrorBoundary extends React.Component {
  state = { erro: false, atualizou: false, chave: this.props.chave };
  static getDerivedStateFromError(erro) {
    // Depois de uma versão nova, uma aba que já estava aberta pede um arquivo antigo que não existe mais: não é defeito, só falta recarregar.
    const msg = String((erro && erro.message) || "");
    return { erro: true, atualizou: /dynamically imported module|Importing a module script failed|Loading chunk|Unexpected token '<'/i.test(msg) };
  }
  static getDerivedStateFromProps(props, state) {
    return props.chave !== state.chave ? { erro: false, atualizou: false, chave: props.chave } : null;
  }
  componentDidCatch(erro) {
    relatarErro(erro, { origem: "tela", area: this.props.area || "app" });
  }
  render() {
    if (!this.state.erro) return this.props.children;
    const { atualizou } = this.state;
    const titulo = atualizou ? "O app foi atualizado" : "Algo deu errado";
    const texto = atualizou ? "Toque em recarregar para abrir a versão nova." : "Toque para tentar de novo. Se continuar, avise seu treinador.";
    const miolo = this.props.area && this.props.area !== "app";
    return (
      <div className={`${miolo ? "min-h-[50vh]" : "min-h-screen"} flex flex-col items-center justify-center gap-4 px-7 text-center`} role="alert">
        <div className="font-display font-bold text-secao">{titulo}</div>
        <div className="text-legenda text-texto-2">{texto}</div>
        <button onClick={() => (miolo && !atualizou ? this.setState({ erro: false }) : window.location.assign("/"))} className="bg-marca text-sobre-marca font-extrabold text-apoio px-6 min-h-[48px] rounded-cartao">
          {miolo && !atualizou ? "Tentar de novo" : "Recarregar"}
        </button>
      </div>
    );
  }
}
