import React, { useState } from "react";
import { NoCampo, Titulo } from "../../components/Campo";
import { useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { apiPost } from "../../lib/api";
import { useApiPost } from "../../hooks/useData";
import { useToast } from "../../components/Toast";
import { useAuth } from "../../hooks/useAuth";
import { PrimaryButton, OutlineButton, Card, Campo, Spinner, Recolhe, inputCls, BotaoPequeno } from "../../components/ui";
import LinkConvite from "../../components/LinkConvite";
import AcessoAluno from "../../components/AcessoAluno";
import { NascimentoEFc, RotinaSemanal, textoDaRotina } from "../../components/FichaSaude";
import { idadeDe } from "../../lib/idade";
import { IconCheck } from "../../icons";
import BotaoVoltar from "../../components/BotaoVoltar";
import SeletorFormato from "../../components/SeletorFormato";
import { formatoDe, tipoDoConvite, tipoDeConvite } from "../../lib/formatoAtendimento";
import { origemDoApp } from "../../lib/endereco";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VAZIO = { nome: "", email: "", telefone: "", formato: "consultoria_musculacao", genero: "", dataNascimento: "", rotina: [] };

// Cadastrar aluno: uma tela, um botão. O sistema cria o acesso na hora (e-mail + senha provisória) e o personal só manda
// pelo WhatsApp. O aluno troca a senha no primeiro acesso. Ele também pode concluir sozinho: pelo site, digitando o e-mail
// ("Primeiro acesso"), ou com o código do personal. O link de acesso continua disponível, como alternativa.
export default function ComunidadeNovo() {
  const navigate = useNavigate();
  const { isDemo, profile } = useAuth();
  const post = useApiPost();
  const { treinador } = useOutletContext() || {};
  const toast = useToast();
  const [ofertaFalta, setOfertaFalta] = useState(""); // "" | "ligada" | "recusada"
  // Vindo de "Quem pediu para treinar": nome, telefone e e-mail já preenchidos.
  // Vindo de "Quem ainda não é aluno" (Financeiro > Vendas): a ficha da pessoa preenche o cadastro.
  const { interessado = null, avaliado = null } = useLocation().state || {};
  const origem = interessado || avaliado;
  const [form, setForm] = useState({ ...VAZIO, nome: origem?.nome || "", email: origem?.email || "", telefone: origem?.telefone || "" });
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(null); // { alunoId, nome, email, telefone, senhaProvisoria, appUrl, jaTemSenha, link }
  const [gerandoLink, setGerandoLink] = useState(false);
  const [pulados, setPulados] = useState([]); // próximos passos que o personal escolheu deixar para depois
  const [maisDetalhes, setMaisDetalhes] = useState(false);

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));

  const validar = () => {
    if (form.nome.trim().length < 2) return "Digite o nome completo do aluno.";
    if (!form.email.trim()) return "Digite o e-mail do aluno.";
    if (!EMAIL.test(form.email.trim())) return "Esse e-mail não parece certo. Confira e tente de novo.";
    if (form.dataNascimento) {
      const idade = idadeDe(form.dataNascimento);
      if (idade === null || idade < 10 || idade > 100) return "Confira a data de nascimento: a idade deve ficar entre 10 e 100 anos.";
    }
    if (form.formato === "presencial" && form.rotina.some((r) => !r.hora)) return "Informe o horário de cada dia de treino.";
    return "";
  };

  // Salva a ficha e entrega o acesso: `acesso` = "senha" (senha provisória) ou "link" (link de acesso).
  const cadastrar = async (acesso) => {
    const dados = {
      nome: form.nome.trim(),
      email: form.email.trim().toLowerCase(),
      telefone: form.telefone.trim(),
      tipo: tipoDoConvite(formatoDe(form.formato).tipo),
      ...(formatoDe(form.formato).modalidade ? { modalidade: formatoDe(form.formato).modalidade } : {}),
      acesso,
      gerarLink: acesso === "link",
      ...(form.genero ? { genero: form.genero } : {}),
      ...(form.dataNascimento ? { dataNascimento: form.dataNascimento } : {}),
      ...(form.rotina.length ? { rotina: form.rotina } : {}),
    };
    if (isDemo) {
      const { demoAlunos } = await import("../../lib/demoData");
      if (!demoAlunos.some((a) => a.email === dados.email)) {
        demoAlunos.push({ id: `demo-novo-${Date.now()}`, treinadorId: "demo-treinador", nome: dados.nome, email: dados.email, telefone: dados.telefone || null, tipo: tipoDeConvite(dados.tipo), modalidade: dados.modalidade || null, status: "convite_enviado", comTreino: false, diasSemTreinar: null, genero: dados.genero || null, dataNascimento: dados.dataNascimento || null, idade: dados.dataNascimento ? idadeDe(dados.dataNascimento) : null, rotina: dados.rotina || [], metaSemanal: dados.rotina?.length || 3 });
      }
      const id = demoAlunos.find((a) => a.email === dados.email).id;
      return { alunoId: id, link: acesso === "link" ? `${origemDoApp()}/confirmando?demo=1` : null, senhaProvisoria: acesso === "senha" ? "K7M2-9QXA" : null, jaTemSenha: false, appUrl: origemDoApp() };
    }
    const res = await apiPost("/api/invite-student", dados);
    if (interessado) await apiPost("/api/pagina-publica?acao=interessado", { id: interessado.id, status: "aluno" }).catch(() => {});
    return { alunoId: res.alunoId, link: res.link || null, senhaProvisoria: res.senhaProvisoria || null, jaTemSenha: !!res.jaTemSenha, appUrl: res.appUrl || origemDoApp() };
  };

  const enviar = async () => {
    const msg = validar();
    setErro(msg);
    if (msg) return;
    setEnviando(true);
    try {
      const r = await cadastrar("senha");
      setFeito({ ...r, nome: form.nome.trim(), email: form.email.trim().toLowerCase(), telefone: form.telefone, rotina: form.rotina, presencial: form.formato === "presencial" });
    } catch (err) {
      setErro(err.message || "Não foi possível cadastrar agora. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  };

  // Alternativa à senha: gera o link de acesso do aluno recém-cadastrado.
  const gerarLink = async () => {
    setGerandoLink(true);
    setErro("");
    try {
      const r = await cadastrar("link");
      setFeito((f) => ({ ...f, link: r.link }));
    } catch (err) {
      setErro(err.message || "Não foi possível gerar o link agora.");
    } finally {
      setGerandoLink(false);
    }
  };

  const outro = () => {
    setFeito(null);
    setForm(VAZIO);
    setPulados([]);
    setMaisDetalhes(false);
    setErro("");
  };

  // Um passo de cada vez: primeiro a mensalidade (sem ela não há cobrança nem bloqueio), depois o treino. Pular passa para o seguinte.
  const PASSOS = [
    { chave: "mensalidade", aba: "cobranca", titulo: "Definir a mensalidade", texto: "Sem valor combinado, o sistema não cobra nem lembra o aluno de pagar.", acao: "Definir mensalidade" },
    { chave: "treino", aba: "treino", titulo: "Montar o primeiro treino", texto: "Assim ele abre o app e já encontra o que fazer.", acao: "Montar treino" },
  ];
  const proximoPasso = PASSOS.find((p) => !pulados.includes(p.chave));
  // Primeiro aluno presencial com a regra de falta desligada: oferece ligar (o personal ainda decide, e pode desligar em Regras e combinados).
  const faltaDesligada = treinador?.regras?.falta?.ativo === false;
  const ligarFalta = async () => {
    try {
      await post("/api/config-treinador", { regras: { falta: { ativo: true } } });
      if (treinador?.regras) treinador.regras = { ...treinador.regras, falta: { ...treinador.regras.falta, ativo: true } };
      setOfertaFalta("ligada");
      toast("Faltas e reposição ligadas.", "ok");
    } catch (err) {
      toast(err.message || "Não foi possível ligar agora.");
    }
  };

  if (feito) {
    return (
      <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="aluno-cadastrado">
        <BotaoVoltar onClick={() => navigate("/treinador/alunos")}>Alunos</BotaoVoltar>
        <div className="flex items-center gap-3 mt-2">
          <div className="w-11 h-11 rounded-controle bg-marca-fraca text-marca-texto flex items-center justify-center flex-shrink-0" aria-hidden="true">
            <IconCheck size={22} />
          </div>
          <div className="min-w-0">
            <Titulo>Aluno cadastrado</Titulo>
            <div className="text-apoio text-texto-2 break-words">{feito.nome}</div>
          </div>
        </div>
        {feito.rotina?.length > 0 && (
          <div data-testid="rotina-cadastrada" className="mt-4 rounded-cartao bg-superficie-2 px-4 py-3 text-apoio leading-relaxed">
            <span className="font-bold">Rotina:</span> {textoDaRotina(feito.rotina)}
            {feito.presencial && <span className="text-texto-2"> · já está na sua agenda, toda semana.</span>}
          </div>
        )}

        <Card className="mt-5">
          {feito.jaTemSenha ? (
            <div data-testid="ja-tem-senha" className="text-apoio leading-relaxed">
              <div className="font-bold text-corpo">Ele já tem acesso</div>
              <div className="text-texto-2 mt-1">{String(feito.nome).split(" ")[0]} já criou a própria senha, então ela não é trocada. Se ele esqueceu, é só tocar em "Esqueci minha senha" na tela de entrada.</div>
            </div>
          ) : feito.link ? (
            <div>
              <div className="font-bold text-corpo mb-2">Link de acesso</div>
              <LinkConvite link={feito.link} nome={feito.nome} telefone={feito.telefone} />
            </div>
          ) : (
            <div>
              <div className="font-bold text-corpo mb-2.5">Acesso pronto para mandar</div>
              <AcessoAluno nome={feito.nome} email={feito.email} telefone={feito.telefone} senha={feito.senhaProvisoria} appUrl={feito.appUrl} marca={profile?.treinador?.marca} />
            </div>
          )}
          {!feito.jaTemSenha && !feito.link && (
            <BotaoPequeno type="button" onClick={gerarLink} disabled={gerandoLink} data-testid="gerar-link-depois" className="mt-3">
              {gerandoLink ? "Gerando…" : "Prefere mandar um link em vez da senha?"}
            </BotaoPequeno>
          )}
        </Card>
        {proximoPasso && (
          <section data-testid="proximo-passo" aria-label="Próximo passo" className="mt-4 rounded-cartao bg-superficie p-4">
            <div className="text-legenda font-extrabold uppercase tracking-wider text-texto-2">Próximo passo</div>
            <div className="font-bold text-corpo mt-1">{proximoPasso.titulo}</div>
            <div className="text-apoio text-texto-2 mt-0.5 leading-snug">{proximoPasso.texto}</div>
            <PrimaryButton type="button" onClick={() => navigate(`/treinador/alunos/${feito.alunoId}?aba=${proximoPasso.aba}`)} data-testid="proximo-passo-ir" className="!mt-3">{proximoPasso.acao}</PrimaryButton>
            <BotaoPequeno type="button" onClick={() => setPulados((p) => [...p, proximoPasso.chave])} data-testid="proximo-passo-pular" className="w-full mt-1">Deixar para depois</BotaoPequeno>
          </section>
        )}
        {feito.presencial && (faltaDesligada || ofertaFalta === "ligada") && ofertaFalta !== "recusada" && (
          <section data-testid="oferta-falta" className="mt-3 rounded-cartao border border-linha p-4">
            <div className="font-bold text-corpo">Faltas e reposição</div>
            {ofertaFalta === "ligada" ? (
              <div className="text-apoio text-texto-2 mt-1 leading-snug">Ligado. {String(feito.nome).split(" ")[0]} avisa pelo app quando não puder ir e sugere outro horário. Os prazos ficam em Regras e combinados.</div>
            ) : (
              <>
                <div className="text-apoio text-texto-2 mt-1 leading-snug">Quem treina com hora marcada às vezes falta. Ligando, o aluno avisa pelo app e sugere outro horário, e você aceita com um toque.</div>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  <BotaoPequeno type="button" onClick={ligarFalta} data-testid="oferta-falta-ligar">Ligar faltas e reposição</BotaoPequeno>
                  <BotaoPequeno type="button" onClick={() => setOfertaFalta("recusada")}>Agora não</BotaoPequeno>
                </div>
              </>
            )}
          </section>
        )}
        <div className="text-legenda text-texto-2 mt-3 leading-relaxed">
          Ele também pode concluir sozinho: na tela de entrada do app, digita o e-mail e toca em "Primeiro acesso". Ele vira "Ativo" no primeiro acesso.
        </div>
        {erro && (
          <div role="alert" className="text-apoio text-erro mt-3 leading-relaxed">
            {erro}
          </div>
        )}

        <OutlineButton type="button" onClick={() => navigate(`/treinador/alunos/${feito.alunoId}`)} data-testid="ver-aluno-cadastrado">
          Ver o aluno
        </OutlineButton>
        <BotaoPequeno type="button" onClick={outro} className="w-full mt-1" data-testid="cadastrar-outro">
          Cadastrar outro aluno
        </BotaoPequeno>
      </div>
    );
  }

  return (
    <div className="px-[18px] pt-6 pb-8 page-enter" data-testid="cadastrar-aluno">
      <NoCampo><BotaoVoltar onClick={() => navigate(-1)} sobreCampo>Voltar</BotaoVoltar></NoCampo>
      <Titulo>Cadastrar aluno</Titulo>
      <div className="text-apoio text-texto-2 mt-1 mb-5 leading-relaxed">Ao concluir, o acesso do aluno já fica pronto (e-mail e senha provisória) para você mandar pelo WhatsApp.</div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
      >
        <Campo rotulo="Nome completo" className="mb-3.5">
          <input name="nome" className={inputCls} placeholder="Nome do aluno" value={form.nome} onChange={set("nome")} autoComplete="off" maxLength={120} />
        </Campo>
        <Campo rotulo="E-mail" dica="É com ele que o aluno entra no app." className="mb-3.5">
          <input name="email" type="email" inputMode="email" autoCapitalize="none" className={inputCls} placeholder="email@exemplo.com" value={form.email} onChange={set("email")} autoComplete="off" />
        </Campo>
        <Campo rotulo="WhatsApp" dica="Opcional. Com DDD (ex.: 11 98888-7777), o acesso já abre a conversa com ele." className="mb-3.5">
          <input name="telefone" type="tel" inputMode="tel" className={inputCls} placeholder="(11) 98888-7777" value={form.telefone} onChange={set("telefone")} autoComplete="off" />
        </Campo>
        <Campo rotulo="Como o aluno treina" dica="Define o tipo de atendimento e a modalidade da ficha. Você ajusta depois, se precisar." className="mb-3.5">
          <SeletorFormato valor={form.formato} onChange={(v) => setForm((f) => ({ ...f, formato: v }))} rotulo="Como o aluno treina" />
        </Campo>
        <Recolhe titulo="Mais detalhes" resumo="Gênero e data de nascimento (opcionais)" aberto={maisDetalhes} onToggle={() => setMaisDetalhes((v) => !v)} semMargem className="mb-4" data-testid="mais-detalhes">
          <Campo rotulo="Gênero" dica="Entra no cálculo de calorias." className="mb-3.5">
            <select name="genero" className={inputCls} value={form.genero} onChange={set("genero")}>
              <option value="">Não informar</option>
              <option value="feminino">Feminino</option>
              <option value="masculino">Masculino</option>
            </select>
          </Campo>
          <NascimentoEFc nascimento={form.dataNascimento} onNascimento={(v) => setForm((f) => ({ ...f, dataNascimento: v }))} />
        </Recolhe>
        {form.formato !== "avulso" && (
          <div className="mb-1">
            <RotinaSemanal rotina={form.rotina} presencial={form.formato === "presencial"} onChange={(r) => setForm((f) => ({ ...f, rotina: r }))} />
          </div>
        )}

        {erro && (
          <div role="alert" className="text-apoio text-erro mt-3 leading-relaxed" data-testid="erro-cadastro">
            {erro}
          </div>
        )}

        <PrimaryButton type="submit" disabled={enviando} data-testid="concluir-cadastro">
          {enviando ? <Spinner size={16} color="rgb(var(--cor-on-marca))" /> : "Cadastrar aluno"}
        </PrimaryButton>
      </form>
    </div>
  );
}
