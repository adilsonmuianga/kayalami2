# Contas, autenticação e portal do artista

O registo público cria exclusivamente uma conta de artista. Não existe entrada de demonstração, palavra-passe pública ou possibilidade de escolher uma função administrativa. A atribuição de funções acontece na base de dados com privilégios de administração; `user_metadata` nunca decide permissões.

## Configuração

Definir `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no ambiente. Não utilizar `service_role` nem secret keys em variáveis públicas. Sem configuração, o formulário apresenta um aviso e impede operações; não simula uma sessão.

Configurar **Auth > URL Configuration** com o domínio de produção em Site URL e permitir exclusivamente os callbacks de ambientes autorizados: `https://DOMINIO/auth/callback`, `http://localhost:3000/auth/callback`. Manter **Confirm email** activo e definir uma política de palavra-passe com mínimo de 12 caracteres. Configurar SMTP institucional antes de utilização pública. As limitações de envio do SMTP incluído no Supabase não são adequadas para o lançamento.

O cliente SSR usa PKCE e cookies. A rota `/auth/callback` troca o `code` pela sessão. Para confirmação independente do navegador que iniciou o registo, configurar o template de confirmação com:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirmar conta</a>
```

O template de recuperação pode usar:

```html
<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Definir nova palavra-passe</a>
```

As ligações de recuperação dirigem a `/nova-palavra-passe`. A alteração termina todas as sessões e obriga a nova entrada. Uma ligação usada/expirada apresenta instruções para pedir outra. Respostas de recuperação são genéricas para não confirmar a existência de uma conta.

## Percurso do artista

1. Criar conta em `/registar` e confirmar o email.
2. Entrar em `/entrar` e abrir `/artista`.
3. Preencher nome artístico, biografia, área e localização geral em `/artista/perfil`.
4. Guardar rascunho; a operação só apresenta sucesso após persistência.
5. Em `/artista/portfolio`, adicionar imagens privadas ou ligações HTTPS a obras. Imagens devem ser JPEG, PNG ou WebP com extensão/MIME/assinatura correspondentes e até 4 MB. SVG e ficheiros executáveis são recusados.
6. Autorizar a publicação e submeter o perfil para revisão. O artista não se pode publicar, activar, destacar ou transferir a propriedade.
7. A equipa revê o perfil e publica os conteúdos autorizados. Alterações posteriores retiram o perfil da publicação e exigem nova revisão. A remoção de uma obra preserva o ficheiro na biblioteca.

Todos os endpoints do artista verificam a origem, consultam identidade no servidor e restringem operações à propriedade autenticada. A base de dados aplica novamente RLS e os guardas de publicação. A rota do portal não substitui as verificações nos endpoints.

## Acesso administrativo e MFA

`/admin/login` aceita apenas funções internas já atribuídas. Depois da palavra-passe, `/auth/mfa` exige uma aplicação autenticadora TOTP. A configuração apresenta o QR emitido pelo Supabase como imagem codificada, sem inserir SVG/HTML no documento. A confirmação usa `challengeAndVerify`; só uma sessão `aal2` acede à administração ou satisfaz `requireStaff()`.

O método `getIdentity()` consulta `auth.getUser()` e `get_my_roles()` para evitar autorizações baseadas no conteúdo editável do JWT. Não usa `getSession().user`. O Proxy de Next.js 16 renova os tokens com `getClaims()` e devolve os cookies no pedido e na resposta; não aplicar cache público a respostas autenticadas. Não retirar o Proxy sem substituir a renovação de sessões.

## Verificação e limitações

Os testes unitários cobrem redireccionamentos externos, consentimento, tentativa de atribuir campos privilegiados, ligações de portefólio executáveis e assinaturas de uploads. A validação de registo/email/MFA e persistência precisa de um projecto Supabase configurado e contas isoladas de teste. O comportamento do SMTP e a entrega efectiva das mensagens precisam de validação no domínio final.

A biblioteca limita a interface a 100 ficheiros por artista; esta contagem é uma defesa de aplicação e não uma quota atómica de armazenamento. Para um lançamento com tráfego significativo, aplicar quotas e limites de pedidos na infraestrutura e no banco. A validação verifica assinatura, MIME, extensão e tamanho; descodifica e recodifica com Sharp, elimina metadados e limita a 40 milhões de píxeis de entrada e 3840 píxeis por dimensão de saída e converte para WebP. Não substitui antivírus ou moderação de conteúdo. O limite de 4 MB mantém o pedido multipart abaixo dos [4,5 MB de Vercel Functions](https://vercel.com/docs/functions/limitations).

Referências verificadas: [SSR com Next.js](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs), [TOTP MFA](https://supabase.com/docs/guides/auth/auth-mfa/totp), [templates de email](https://supabase.com/docs/guides/auth/auth-email-templates).
