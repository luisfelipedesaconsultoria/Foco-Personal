import React from "react";
import { useNavigate } from "react-router-dom";
import { Logo } from "../components/ui";
import BotaoVoltar from "../components/BotaoVoltar";

// Política de privacidade pública (LGPD). Texto de partida em linguagem simples: precisa de revisão
// jurídica e do e-mail oficial de contato antes do lançamento (ver docs/historico/AVALIACAO_EXECUTIVA.md). Cada frase abaixo descreve o que o
// sistema faz de fato: ao mudar a exportação (functions/api/conta.js) ou a exclusão (functions/lib/excluir-aluno.js), reveja o texto.
// PENDENTE (decisão do dono): e-mail oficial do encarregado/suporte e prazo de guarda de cobranças para fins fiscais.
const SECOES = [
  {
    titulo: "Quem é quem",
    texto: [
      "O Foco Personal é uma plataforma que o seu personal trainer usa para montar seus treinos, acompanhar sua evolução e cobrar a mensalidade.",
      "O seu treinador decide quais dados pede e como usa. A plataforma guarda e protege esses dados, e só os mostra a você e a ele.",
    ],
  },
  {
    titulo: "Que dados guardamos",
    texto: [
      "Cadastro: nome, e-mail, telefone, idade, gênero e foto de perfil (opcional).",
      "Saúde: questionário de saúde e aceite do termo, peso, medidas, percentual de gordura e check-ins. São dados sensíveis.",
      "Treino: seus programas, séries, cargas e repetições registradas, sessões de cardio e vídeos que você enviar para o treinador corrigir.",
      "Cobrança: mensalidades, vencimentos e avisos de pagamento. Não guardamos número de cartão nem senha de banco.",
      "Contato pela página do personal: se você preencher o \"Quero treinar\" na página pública de um personal, guardamos nome, WhatsApp, e-mail (se informar), o serviço e a mensagem, só para ele falar com você. Só esse personal vê, e o contato é apagado em 90 dias.",
      "Uso do aparelho: o código do seu aparelho para enviar avisos (push) e eventos de uso do app, como primeiro acesso e primeiro treino, para melhorar o serviço.",
    ],
  },
  {
    titulo: "Para que usamos",
    texto: [
      "Para entregar o serviço: montar e acompanhar seu treino, mostrar sua evolução, enviar avisos e controlar a mensalidade.",
      "Seus dados de saúde são usados somente para o acompanhamento do seu treino, com a sua autorização (o termo que você aceita no primeiro acesso).",
      "Não vendemos seus dados e não usamos para publicidade.",
    ],
  },
  {
    titulo: "Quem vê seus dados",
    texto: [
      "Você e o seu treinador. A equipe da plataforma só acessa para dar suporte ou corrigir um problema.",
      "Usamos a infraestrutura do Google (Firebase) e do Supabase para guardar e processar os dados, sempre com acesso restrito. Vídeos enviados para correção e recados em arquivo só abrem por links temporários.",
      "Os vídeos que você envia para correção são apagados depois do prazo que o seu treinador escolheu (30, 60, 90 ou 180 dias; se ele não escolher, 90). A correção e o comentário continuam, só o arquivo some.",
      "A foto de perfil e os vídeos do YouTube indicados pelo treinador abrem para quem tiver o endereço, como em qualquer rede social.",
    ],
  },
  {
    titulo: "Seus direitos",
    texto: [
      "Dentro do app, em Perfil, você pode baixar os dados que guardamos sobre você (cadastro, saúde, treinos, registros, cobranças, mensagens, agenda e demais registros) e excluir sua conta e seus dados quando quiser. Fotos e vídeos são arquivos e não vêm dentro do arquivo baixado: o download traz a lista deles, e você pode pedi-los ao seu treinador ou ao suporte.",
      "Você também pode pedir correção de dados, informação sobre o uso deles e retirar a autorização dada no termo. Fale com o seu treinador ou com o suporte da plataforma.",
    ],
  },
  {
    titulo: "O que acontece quando você exclui",
    texto: [
      "A exclusão apaga cadastro, avaliações, treinos, registros, cobranças, mensagens, vídeos (os que você enviou e os recados em vídeo que o treinador gravou para você), fotos e o seu acesso.",
      "Se algum arquivo não puder ser apagado na hora, o app avisa e a equipe da plataforma o remove em seguida. Pedidos de contato e convites feitos em seu nome pelo treinador podem ficar com ele até você pedir a remoção a ele ou ao suporte.",
    ],
  },
  {
    titulo: "Por quanto tempo guardamos",
    texto: [
      "Enquanto sua conta existir. Se o treinador marcar você como inativo, os dados ficam guardados para o caso de você voltar, e você pode pedir a exclusão a qualquer momento.",
      "Cobranças podem ser mantidas pelo prazo exigido por lei para fins fiscais e contábeis.",
    ],
  },
  {
    titulo: "Segurança",
    texto: [
      "O acesso ao banco de dados é restrito ao servidor da plataforma, a conexão é criptografada e as regras de acesso impedem que um treinador veja alunos de outro. Nenhum sistema é totalmente imune, e avisaremos você e a autoridade competente se houver um incidente que afete seus dados.",
    ],
  },
];

export default function Privacidade() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen px-[18px] py-6 max-w-[640px] mx-auto page-enter">
      <BotaoVoltar onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}>Voltar</BotaoVoltar>
      <div className="mt-2">
        <Logo size={30} />
      </div>
      <h1 className="font-display text-titulo font-bold mt-5">Política de privacidade</h1>
      <p className="text-apoio text-texto-2 mt-2 leading-relaxed">Em linguagem simples: o que guardamos, para quê, quem vê e como você controla. Atualizada em dezembro de 2026.</p>

      {SECOES.map((s) => (
        <section key={s.titulo} className="mt-6">
          <h2 className="font-display font-bold text-secao">{s.titulo}</h2>
          <div className="mt-2 space-y-2.5">
            {s.texto.map((t, i) => (
              <p key={i} className="text-corpo text-texto-2 leading-relaxed">
                {t}
              </p>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
