# Verificação da ligação à base de dados — 4 de novembro de 2026

Base mantida por decisão do proprietário: `ardlfomgqwtzpfoovoip`.
Website de produção: https://kayalami.vercel.app.
Projeto Vercel: `kayalami-publico`.

Versão preparada: https://kayalami-publico-feaaq34xo-adilsonmuiangas-projects.vercel.app
(`dpl_F86waxoeD7CrvRsmwhns3ydhzWRY`, estado `READY`, ambiente de produção sem promoção do domínio).
O navegador confirmou a página inicial, os metadados de partilha, o canonical de produção e as cores vindas da base nesta versão.

## Resultados verificados

- As 21 consultas públicas executadas contra a Data API responderam sem erros.
- O painel existente reconhece a conta indicada pelo proprietário com as funções `super_admin` e `admin`.
- A função pública de contactos inseriu uma mensagem sintética dentro de uma transação; o registo foi confirmado e a transação revertida. A aplicação deixou de apresentar sucesso quando a base recusa a mensagem.
- Criação e atualização de um registo sintético em cada um de 25 módulos passaram usando o papel `authenticated`, identidade administrativa e AAL2. Foram incluídos conteúdos editoriais, categorias, portefólios, relações de participantes, galerias e metadados de media, configurações, menus, parceiros e equipa. Todas as alterações foram revertidas.
- Os buckets `media-public` e `media-private` existem e têm as visibilidades esperadas. Isto não equivale a um upload real de ponta a ponta.
- Os testes de RLS passaram em 21 de 22 casos contra a configuração atual. O caso que falha permite escrita administrativa sem MFA.
- A restauração de `private.can_write` para exigir AAL2 passou nos 22 casos, dentro de uma transação revertida. A migração `20261104131031_restore_staff_mfa.sql` guarda essa correção; ainda não foi aplicada permanentemente.
- Não permaneceram contas nem mensagens das verificações de permissões/contactos.

## Correções na aplicação

- Administração, APIs administrativas e pré-visualizações exigem AAL2.
- Contactos confirmam apenas operações realmente aceites pela base.
- Uploads administrativos aceitam imagens até 4 MB, com leitura limitada do corpo, validação de assinatura e recodificação; PDF não é apresentado como formato suportado.
- O editor de blocos guarda os campos usados pelo renderizador e mantém compatibilidade com conteúdos anteriores. FAQ, descrições, vídeos, limites e estatísticas verificadas têm tratamento explícito.
- Menus principal/cabeçalho/rodapé, equipa com consentimento e artistas participantes têm ligação às consultas públicas.
- Metadados SEO, favicon, imagem de partilha e cores configuradas são usados pelas páginas públicas.

## Pendências para concluir a publicação e os fluxos reais

1. A conta administrativa ainda não tem um fator MFA verificado. O proprietário deve configurar o autenticador em `/auth/mfa?next=/admin`. Só depois será ativada a restrição na base e promovida a versão preparada, evitando perda de acesso ao painel.
2. O Site URL do Supabase permanece em `http://localhost:5173`; os quatro callbacks existentes pertencem às rotas antigas. Foram preparados o domínio de produção e seis callbacks exatos para produção/localhost:3000, aguardando a confirmação pedida antes de guardar.
3. O SMTP próprio está desativado. A entrega de confirmação de conta e recuperação de palavra-passe para utilizadores reais ainda precisa de configuração e validação.
4. O upload real de uma imagem sintética privada aguarda a confirmação pedida. Os testes automatizados validam o processamento e o contrato da API, mas usam um adaptador de armazenamento simulado.
5. O percurso completo de uma nova conta de artista, email e MFA não foi certificado nesta verificação. Não se deve interpretar a passagem dos testes unitários ou SQL como essa certificação.

## Validação local

93 testes Vitest passaram em 10 ficheiros; TypeScript e a compilação de produção passaram. ESLint terminou sem erros, com quatro avisos existentes.

O conector Supabase do Codex continuou sem acesso à base escolhida; as verificações SQL foram feitas no painel Supabase autenticado. Nenhuma chave privada, palavra-passe ou segredo TOTP foi recolhido.
