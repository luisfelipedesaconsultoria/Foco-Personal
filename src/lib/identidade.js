// Identidade visual que aparece dentro do app: a do personal (logo, foto e nome da marca). Vale para o aluno e para o
// próprio personal. O sistema (Foco Personal) só aparece em rodapés, no admin e nas telas antes de saber de quem é a conta.
export function identidadeDoPerfil(profile, { treinador, aluno } = {}) {
  const t = treinador || profile?.treinador;
  const a = aluno || profile?.aluno;
  if (t && (t.marca || t.nome)) return { nome: t.marca || t.nome, logo: t.logoUrl || null, foto: t.fotoUrl || null };
  if (a && (a.marca || a.treinadorNome)) return { nome: a.marca || a.treinadorNome, logo: a.treinadorLogoUrl || null, foto: a.treinadorFotoUrl || null };
  return null;
}
