# Livro de migrações

É a resposta única para "quais migrações estão aplicadas no banco de produção?". Migração só é aplicada com pedido do dono, **antes** de publicar o código que depende dela, e quem aplica registra aqui na hora (estado `aplicada` + data). `node scripts/migracoes.mjs` confere este livro contra a pasta `supabase/migrations/` (roda no CI); `npm run deploy` roda `--deploy` antes e **não publica** se houver migração `aguardando`.

Fluxo: escrever o arquivo (aditivo) → registrar aqui como `aguardando` → o dono pede → aplicar (SQL Editor ou ferramenta) → trocar para `aplicada` com a data → só então publicar.

Checklist de cada migração nova: tabela com `enable row level security` e `revoke all ... from anon, authenticated`; coluna nova com valor padrão ou nula (o código antigo continua funcionando); nome no `functions/test/schema-real.json`.

As migrações 0001 a 0052 foram aplicadas à mão no SQL Editor antes deste livro existir: a data exata não foi guardada e consta como `antes do livro`.

Tabelas do sistema anterior (GO-ON), o expurgo (a tabela de erros do app, `erros_sistema`, virou a migração 0064 em 24/12/2026): `supabase/aguardando-autorizacao/`, fora desta pasta de propósito. O código funciona sem a tabela de erros: a captura não grava e a aba Erros do admin avisa que ainda não foi ativada.

| N | Arquivo | Estado | Aplicada em |
|---|---|---|---|
| 0001 | 0001_init.sql | aplicada | antes do livro |
| 0002 | 0002_hr_sessions.sql | aplicada | antes do livro |
| 0003 | 0003_curtidas.sql | aplicada | antes do livro |
| 0004 | 0004_treinador_singleton.sql | aplicada | antes do livro |
| 0005 | 0005_unificacao.sql | aplicada | antes do livro |
| 0006 | 0006_treino_registros.sql | aplicada | antes do livro |
| 0007 | 0007_lembretes_auto.sql | aplicada | antes do livro |
| 0008 | 0008_revisoes_video_arquivo.sql | aplicada | antes do livro |
| 0009 | 0009_assinatura_pix_valor.sql | aplicada | antes do livro |
| 0010 | 0010_anamneses.sql | aplicada | antes do livro |
| 0011 | 0011_conteudo_inicial.sql | aplicada | antes do livro |
| 0012 | 0012_programas_fotos.sql | aplicada | antes do livro |
| 0013 | 0013_conteudo_programas.sql | aplicada | antes do livro |
| 0014 | 0014_recados_video.sql | aplicada | antes do livro |
| 0015 | 0015_endurecer_acesso.sql | aplicada | antes do livro |
| 0016 | 0016_tolerancia_gamificacao_eventos.sql | aplicada | antes do livro |
| 0017 | 0017_cadastro_treinador.sql | aplicada | antes do livro |
| 0018 | 0018_biblioteca_avaliacoes_push.sql | aplicada | antes do livro |
| 0019 | 0019_avaliacoes_periodo.sql | aplicada | antes do livro |
| 0020 | 0020_cobranca_recorrente_automacoes.sql | aplicada | antes do livro |
| 0021 | 0021_avaliacao_personalizada_fotos.sql | aplicada | antes do livro |
| 0022 | 0022_cardio_zonas.sql | aplicada | antes do livro |
| 0023 | 0023_plano_treinador.sql | aplicada | antes do livro |
| 0024 | 0024_plataforma_config.sql | aplicada | antes do livro |
| 0025 | 0025_aulas.sql | aplicada | antes do livro |
| 0026 | 0026_treino_sessoes.sql | aplicada | antes do livro |
| 0027 | 0027_exercicio_catalogo_unico.sql | aplicada | antes do livro |
| 0028 | 0028_destino_vitrine.sql | aplicada | antes do livro |
| 0029 | 0029_fechar_acesso_publico.sql | aplicada | antes do livro |
| 0030 | 0030_atendimento_presencial.sql | aplicada | antes do livro |
| 0031 | 0031_agenda_presenca.sql | aplicada | antes do livro |
| 0032 | 0032_presenca_cheguei.sql | aplicada | antes do livro |
| 0033 | 0033_regras_combinados.sql | aplicada | antes do livro |
| 0034 | 0034_atencao_cuidado_progresso.sql | aplicada | antes do livro |
| 0035 | 0035_metas_cardio_treino.sql | aplicada | antes do livro |
| 0036 | 0036_pagina_publica.sql | aplicada | antes do livro |
| 0037 | 0037_planos_pagamento_logo.sql | aplicada | antes do livro |
| 0038 | 0038_aula_comando_iniciar.sql | aplicada | antes do livro |
| 0039 | 0039_cadastro_aluno_codigo.sql | aplicada | antes do livro |
| 0040 | 0040_agenda_tipos.sql | aplicada | antes do livro |
| 0041 | 0041_mensagens.sql | aplicada | antes do livro |
| 0042 | 0042_alunos_tags_notas.sql | aplicada | antes do livro |
| 0043 | 0043_rotina_aluno.sql | aplicada | antes do livro |
| 0044 | 0044_remarcacao_meta_peso.sql | aplicada | antes do livro |
| 0045 | 0045_registros_extras.sql | aplicada | antes do livro |
| 0046 | 0046_agenda_vagas.sql | aplicada | antes do livro |
| 0047 | 0047_ficha_saude.sql | aplicada | antes do livro |
| 0048 | 0048_checkins_diarios.sql | aplicada | antes do livro |
| 0049 | 0049_dicas_personal.sql | aplicada | antes do livro |
| 0050 | 0050_diagnostico_aluno.sql | aplicada | antes do livro |
| 0051 | 0051_dicas_novos_assuntos.sql | aplicada | antes do livro |
| 0052 | 0052_fechar_acesso_mensagens.sql | aplicada | antes do livro |
| 0053 | 0053_suporte.sql | aplicada | 2026-12-20 |
| 0054 | 0054_modalidades_ampliadas.sql | aplicada | 2026-12-20 |
| 0055 | 0055_testes_pedidos.sql | aplicada | 2026-12-20 |
| 0056 | 0056_corrida_referencia.sql | aplicada | 2026-12-20 |
| 0057 | 0057_corrida_motor_revisoes.sql | aplicada | 2026-12-20 |
| 0058 | 0058_admin_financeiro_auditoria.sql | aplicada | 2026-12-20 |
| 0059 | 0059_corrida_rascunho.sql | aplicada | 2026-12-21 |
| 0060 | 0060_vendas_avulsas.sql | aplicada | 2026-12-23 |
| 0061 | 0061_avaliacoes_avulsas.sql | aplicada | 2026-12-23 |
| 0062 | 0062_aviso_recusado.sql | aplicada | 2026-12-23 |
| 0063 | 0063_assinatura_provisoria.sql | aplicada | 2026-12-23 |
| 0064 | 0064_erros_sistema.sql | aplicada | 2026-12-24 |
| 0065 | 0065_tipos_de_aluno.sql | aplicada | 2026-12-24 |
