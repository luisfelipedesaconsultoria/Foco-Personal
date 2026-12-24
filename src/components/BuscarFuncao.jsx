import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sheet, inputCls, ListaLinhas, LinhaLink } from "./ui";
import EscolherAluno from "./EscolherAluno";
import { IconSearch } from "../icons";
import { ICONES_FUNCAO } from "../lib/iconesFuncao";
import { FUNCOES_TREINADOR, FUNCOES_ALUNO, GRUPOS_FUNCOES, buscarFuncoes } from "../lib/navegacao";
import { vendasLigadas } from "../lib/regras";

const SUGESTOES = "vídeo, avaliação, Pix, relatório, vender";

// Buscar função: a lista inteira do que o sistema faz, com o nome que ensina e uma linha do que cada função resolve. Escrever uma palavra
// (vídeo, gravar, avaliação, biblioteca, contabilidade, vender, pacote, periodização, bracelete, relatório, Pix) filtra na hora; tocar leva à
// casa da função, já no contexto (o aluno escolhido, o formato certo). Não é uma tela nem um menu a mais: é uma busca que aponta para a casa.
// `papel`: "treinador" | "aluno". `regras`: o que o personal ligou/desligou (Vender). `onAcao(id)`: ações do aluno que abrem uma folha (cheguei, falar, técnica).
export default function BuscarFuncao({ papel = "treinador", regras = null, onClose, onAcao = null, inicial = "" }) {
  const navigate = useNavigate();
  const [texto, setTexto] = useState(inicial);
  const [escolhendo, setEscolhendo] = useState(null);
  const catalogo = papel === "aluno" ? FUNCOES_ALUNO : FUNCOES_TREINADOR;
  const achadas = buscarFuncoes(catalogo, texto);
  const filtrando = texto.trim().length > 0;
  const ir = (rota) => {
    onClose();
    navigate(rota);
  };
  const desligada = (f) => f.recurso === "vendas" && !vendasLigadas(regras);
  const abrir = (f) => {
    if (desligada(f)) return ir("/treinador/regras");
    if (f.acao && onAcao && papel === "aluno" && ["cheguei", "falar"].includes(f.acao)) {
      onClose();
      return onAcao(f.acao);
    }
    if (f.id === "tecnica" && onAcao) {
      onClose();
      return onAcao("tecnica");
    }
    if (f.aluno) return setEscolhendo(f);
    return ir(f.destino);
  };

  if (escolhendo) {
    const f = escolhendo;
    return (
      <Sheet title={`${f.nome}: para quem?`} onClose={onClose}>
        <EscolherAluno
          onVoltar={() => setEscolhendo(null)}
          onEscolher={(al) => ir(f.destino(al.id))}
          geral={f.geral ? { rotulo: "Para todos os alunos", onClick: () => ir(f.geral) } : null}
        />
      </Sheet>
    );
  }

  const linha = (f) => {
    const off = desligada(f);
    const Icone = ICONES_FUNCAO[f.icone];
    return (
      <LinhaLink
        key={f.id}
        icon={Icone}
        titulo={f.nome}
        sub={off ? "Desligado. Toque para ligar em Regras e combinados." : f.detalhe}
        onClick={() => abrir(f)}
        data-testid={`funcao-${f.id}`}
        className={off ? "opacity-60" : undefined}
      />
    );
  };

  return (
    <Sheet title="Buscar função" onClose={onClose}>
      <div className="relative" data-testid="buscar-funcao">
        <IconSearch size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-texto-2" />
        <input
          type="search"
          className={`${inputCls} !pl-11`}
          placeholder={`Ex.: ${SUGESTOES}`}
          aria-label="Buscar função"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          autoFocus
          enterKeyHint="search"
        />
      </div>
      {filtrando ? (
        achadas.length ? (
          <ListaLinhas className="mt-3">{achadas.slice(0, 8).map(linha)}</ListaLinhas>
        ) : (
          <div className="text-apoio text-texto-2 mt-4" data-testid="funcao-nenhuma">Nenhuma função com essa palavra. Tente: {SUGESTOES}.</div>
        )
      ) : (
        GRUPOS_FUNCOES.map((g) => {
          const doGrupo = catalogo.filter((f) => f.grupo === g);
          if (!doGrupo.length) return null;
          return (
            <section key={g} aria-label={g} className="mt-4">
              <div className="text-legenda font-extrabold tracking-wider uppercase text-texto-2 mb-1.5">{g}</div>
              <ListaLinhas>{doGrupo.map(linha)}</ListaLinhas>
            </section>
          );
        })
      )}
    </Sheet>
  );
}
