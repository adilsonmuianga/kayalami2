# Verificação da ligação à base de dados — 4 de novembro de 2026

Base mantida por decisão do proprietário: `ardlfomgqwtzpfoovoip`.
Website de produção: https://kayalami.vercel.app.
Projeto Vercel: `kayalami-publico`.

Publicação promovida para https://kayalami.vercel.app. O navegador confirmou a página inicial, os metadados de partilha, o canonical de produção, as cores vindas da base e o formulário administrativo autenticado.

Versão final: `dpl_2GRK5Q3vEYWkGk2hPrXBMKeo4iqg` (`READY`), incluindo o ajuste visual dos seletores. O domínio principal foi confirmado nessa versão após a promoção.

## Resultados verificados

- As 21 consultas públicas executadas contra a Data API responderam sem erros.
- O painel existente reconhece a conta indicada pelo proprietário com as funções `super_admin` e `admin`.
- A função pública de contactos inseriu uma mensagem sintética dentro de uma transação; o registo foi confirmado e a transação revertida. A aplicação deixou de apresentar sucesso quando a base recusa a mensagem.
- Criação e atualização de um registo sintético em cada um de 25 módulos passaram usando o papel `authenticated`, identidade administrativa e AAL2. Foram incluídos conteúdos editoriais, categorias, portefólios, relações de participantes, galerias e metadados de media, configurações, menus, parceiros e equipa. Todas as alterações foram revertidas.
- O teste real de upload foi concluído pelo formulário privado do portal, sem guardar alterações no perfil. A imagem técnica `kayalami-storage-check.png` foi recodificada para WebP de 46 bytes; o objeto e o catálogo existem em `media-private`, com `is_public=false`. A pré-visualização autenticada carregou com dimensões 1×1, e uma chamada sem sessão à referência devolveu 404. A fotografia original do perfil permaneceu igual.
- A conta administrativa tem um fator MFA verificado. Depois dessa confirmação, `private.can_write` foi restaurada para exigir AAL2, através do SQL Editor da base atual. A correção está versionada na migração `20261104131031_restore_staff_mfa.sql`; não foi inserido um registo manual no histórico de migrações.
- Os 25 testes SQL passaram contra a base já corrigida, incluindo a recusa de escrita administrativa AAL1 e de duas origens para a mesma obra. As contas e conteúdos sintéticos desta regressão ficaram numa transação revertida.
- Não permaneceram contas nem mensagens das verificações de permissões/contactos.

## Correções na aplicação

- Administração, APIs administrativas e pré-visualizações exigem AAL2.
- Contactos confirmam apenas operações realmente aceites pela base.
- Uploads administrativos aceitam imagens até 4 MB, com leitura limitada do corpo, validação de assinatura e recodificação; PDF não é apresentado como formato suportado.
- O editor de blocos guarda os campos usados pelo renderizador e mantém compatibilidade com conteúdos anteriores. FAQ, descrições, vídeos, limites e estatísticas verificadas têm tratamento explícito.
- Menus principal/cabeçalho/rodapé, equipa com consentimento e artistas participantes têm ligação às consultas públicas.
- Metadados SEO, favicon, imagem de partilha e cores configuradas são usados pelas páginas públicas.
- O QR de MFA aceita o SVG já prefixado pelo SDK Supabase, evitando a dupla codificação que impedia a imagem de aparecer.
- A fotografia do artista é carregada em privado, validada como pertencente à sua biblioteca e guardada com uma referência estável. A publicação do perfil pode publicar a imagem após consentimento, com verificação separada de permissões de media. Um publisher sem `media.edit` recebe uma indicação para revisão pela equipa de media.
- Os emails usam as rotas já presentes na allowlist, sem alterações à configuração Supabase: `/confirmar-email` e `/nova-palavra-passe`. Os testes verificam a troca de código e o encaminhamento interno; não confirmam entrega de emails.
- Os campos de imagem dos conteúdos, blocos, configurações, perfil e portefólio oferecem upload ou link. O navegador confirmou que trocar de opção oculta o outro controlo e apaga o valor anterior. A API e a restrição `artist_works_one_image_source` impedem novas escritas com duas origens. A restrição foi adicionada como `NOT VALID` para não reescrever nem eliminar obras antigas; continua a ser aplicada aos novos INSERT/UPDATE.

## Pendências para concluir a publicação e os fluxos reais

1. A conta administrativa já configurou o MFA e a versão publicada exige-o na interface, APIs e base de dados.
2. O proprietário decidiu manter os URLs do Supabase. As alterações preparadas no formulário de configuração foram descartadas. O Site URL permanece em `http://localhost:5173`, por isso os templates não devem depender dele para ligações de produção. A aplicação passou a usar as duas rotas de retorno já autorizadas.
3. O proprietário indicou que irá configurar o SMTP; no fim desta verificação, o painel ainda mostrava o SMTP próprio desativado. A entrega de confirmação de conta e recuperação de palavra-passe para utilizadores reais ainda precisa de configuração e validação.
4. O objeto técnico de 46 bytes permanece privado e identificado na biblioteca, conforme a autorização de teste. Não foi publicado nem associado ao perfil.
5. O percurso completo de registo e entrega de emails de uma nova conta ainda não foi certificado. MFA e upload privado foram verificados na base real; os testes automatizados não substituem a verificação da entrega de email.

## Validação local

128 testes Vitest passaram em 16 ficheiros; TypeScript e a compilação de produção passaram. ESLint terminou sem erros, com quatro avisos existentes. A consulta de logs da versão final promovida não devolveu registos `error`/`fatal` na janela de 10 minutos verificada.

O conector Supabase do Codex continuou sem acesso à base escolhida; as verificações SQL foram feitas no painel Supabase autenticado. Nenhuma chave privada, palavra-passe ou segredo TOTP foi recolhido.

## Revisão separada e participação — 4 de Novembro de 2026

Migração `20261104203707_artist_review_and_participation.sql`: rascunhos privados separados dos perfis aprovados, portefólio pendente, decisões com controlo de versão, comentários, notificações por utilizador, referência estruturada de artista em contactos e campos de participação.

Validação local isolada: 25 testes de RLS existentes e 43 novos testes transaccionais em `supabase/tests/artist_review.test.sql`. Os testes verificam preservação pública, privacidade dos rascunhos, impossibilidade de auto-aprovação, MFA, notificações, versões obsoletas, imagens privadas, aprovação e retirada de consentimento. O simulador usa PostgreSQL 17 e helpers locais de JWT/Storage; a verificação no projecto alojado é registada após execução.
