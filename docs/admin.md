# Administração KAYALAMI

## Acesso

Abra `/admin/login` e entre com uma conta convidada pela associação. O registo público cria uma conta de artista e não atribui funções administrativas. O layout do painel e cada API administrativa verificam a identidade, as funções guardadas na base de dados e o nível AAL2 de autenticação. A verificação de dois factores é configurada em `/auth/mfa`.

Sem as variáveis públicas do Supabase, `/admin` apresenta uma mensagem de configuração. Não existe entrada de demonstração nem acesso administrativo sem autenticação.

## Trabalho editorial

1. Abra o módulo e escolha **Criar**. Preencha o título ou nome, o endereço e os restantes campos.
2. **Guardar alterações** confirma a escrita na base de dados antes de mostrar sucesso. Criar conteúdo mantém um rascunho.
3. No menu de cada registo, use **Enviar para revisão**, **Publicar**, **Agendar publicação** ou **Despublicar**, conforme as permissões da conta.
4. **Pré-visualização privada** abre o conteúdo para uma sessão administrativa autorizada.
5. **Histórico de versões** permite comparar os dados guardados e recuperar uma versão como rascunho. A recuperação não concede autorizações do artista nem muda o proprietário.

O filtro de estado e a pesquisa permanecem no endereço do navegador. A paginação usa a contagem devolvida pelo servidor. Os horários de eventos e de publicação são introduzidos e apresentados em Africa/Maputo.

Rascunho, revisão, agendado, publicado, despublicado, arquivado, desactivado e lixo são estados distintos. A data passada de um evento não muda automaticamente o seu estado de realização. As transições e as políticas RLS são verificadas pelo servidor.

O editor TipTap guarda uma árvore JSON serializada nos campos de conteúdo e biografia. O website interpreta apenas os nós e marcas permitidos, sem executar HTML. Texto antigo simples continua editável.

## Artistas, relações e galerias

O menu de cada artista abre **Gerir categorias do artista** e **Gerir obras e portefólio**. É possível escolher várias categorias através de várias associações. Os selectores pesquisam registos existentes, sem exigir a cópia manual de identificadores.

O menu de cada evento ou projecto permite gerir os artistas participantes. O menu de cada galeria permite adicionar ficheiros já existentes na biblioteca, definir legendas e ordenar os itens. Os registos de relação podem ser corrigidos ou removidos, com confirmação.

Desactivar um artista preserva o perfil e as relações históricas, mas retira-o da apresentação pública. O perfil público também depende da autorização do artista e do estado publicado. A interface distingue activar o artista de publicar o conteúdo.

## Páginas e navegação

Em **Páginas**, abra o menu do registo e escolha **Gerir blocos da página**. Os tipos permitidos incluem hero, títulos, texto, imagens, vídeo, cartões, grelhas de conteúdos, FAQ e chamadas para acção. Os campos são estruturados: não existe entrada de HTML, JavaScript ou código-fonte. Altere **Ordem de apresentação** para reordenar e **Mostrar este bloco** para ocultar um bloco. Os itens de um bloco têm botões para subir e descer.

Em **Menus**, use o identificador `header` para o cabeçalho ou `footer` para o rodapé. No menu do registo, escolha **Gerir ligações do menu**. Uma ligação pode estar inactiva sem ser eliminada. Os destinos devem ser caminhos internos ou ligações autorizadas.

**Configurações** guarda a identidade, os contactos, as cores, o rodapé e as redes sociais no registo global do CMS. **SEO do website** edita os valores padrão desse mesmo registo. O servidor invalida as páginas públicas após uma alteração confirmada.

## Biblioteca de media

O carregamento aceita imagens JPEG, PNG, WebP e AVIF até 4 MB, mantendo o pedido abaixo do limite de 4,5 MB das Functions do Vercel. O servidor verifica a assinatura, descodifica a imagem e cria uma nova versão WebP sem metadados. Imagens precisam de texto alternativo. Indique também os créditos.

Ficheiros são privados por defeito. A opção de carregamento público e a acção **Aprovar publicação do ficheiro** exigem que o responsável confirme a autorização do titular. Os ficheiros privados são consultados através de ligações temporárias autorizadas. A ligação pública só fica disponível depois da confirmação da publicação.

A eliminação física e a substituição destrutiva não estão expostas no painel. Os objectos são imutáveis; a limpeza de ficheiros sem referências e os processos de retenção exigem o procedimento operacional descrito na documentação de segurança. Esta restrição evita que uma fotografia em utilização desapareça de um perfil ou de uma galeria. PDF, áudio e vídeo directos precisam de uma cadeia adicional de validação e não são aceites nesta versão; o CMS permite ligações autorizadas a conteúdo externo onde o esquema o suporta.

## Mensagens, permissões e auditoria

As mensagens permitem consulta e actualização entre nova, em acompanhamento, respondida e arquivada. Marcar como respondida regista o acompanhamento; não envia um e-mail. Os dados pessoais não são apresentados publicamente.

A atribuição e a retirada de funções são exclusivas de Super Admin e exigem MFA. Não existe registo público de administradores. O servidor protege a atribuição de privilégios e o registo de auditoria é de consulta.

Os botões são ajustados à função da conta para facilitar o trabalho. As verificações de segurança são feitas novamente na API e nas políticas da base de dados. Os erros do servidor são apresentados e uma falha de escrita nunca é mostrada como sucesso.

## Validação e limites

`tests/unit/admin-contract.test.ts` verifica que todos os formulários editáveis correspondem aos esquemas da API e que os controlos de edição/publicação correspondem à matriz de permissões. Execute `npm test`, `npm run typecheck` e `npm run lint`.

As operações autenticadas precisam de ser verificadas num projecto Supabase configurado, com utilizadores de teste de cada função, MFA e migrações aplicadas. A existência da interface, por si só, não comprova que essa aceitação operacional foi concluída. Consulte o relatório de entrega para os testes efectivamente executados.

## Origem das imagens

Os campos de imagem dos conteúdos, perfil do artista, portefólio, blocos e configurações apresentam duas opções exclusivas: **Carregar ficheiro** e **Colocar link**. Ao trocar, o valor da opção anterior é limpo. A gravação fica impedida durante o carregamento. A mesma obra não aceita ficheiro e link em simultâneo na interface, API e novas escritas na base de dados.

Os uploads realizados nos campos administrativos ficam públicos; os do portal do artista ficam privados para revisão. A Biblioteca de media continua a permitir o carregamento técnico de ficheiros privados. Os registos antigos não são eliminados ao trocar a origem de uma imagem.

## Revisões dos artistas — Novembro de 2026

A fila `/admin/revisoes-artistas` compara o perfil aprovado com `artist_profile_drafts`. Publicadores aprovam uma versão específica; editores com MFA podem pedir alterações, obrigatoriamente com comentário. Uma decisão sobre uma versão entretanto alterada é recusada. Aprovar actualiza o perfil, publica obras novas e aplica remoções pedidas numa transacção. As fotografias privadas são publicadas pelo fluxo de media autorizado. Decisões criam notificações privadas no painel do artista; não foi configurado envio de email adicional.

Os pedidos de colaboração guardam `contact_submissions.artist_id` e mostram o artista no inbox. Eventos têm condições e ligação de participação; oportunidades têm local/formato, elegibilidade, instruções e encerramento manual. O encerramento por prazo é calculado automaticamente; datas dos eventos usam Africa/Maputo.
