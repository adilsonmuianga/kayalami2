# KAYALAMI — Revisão da aplicação e propostas de melhoria

> Data: 4 de Novembro de 2026  
> Revisão: Codex — produto, conteúdo e experiência de utilização  
> Site: https://kayalami.vercel.app  
> Âmbito: site público, portal do artista e administração. Propostas para discussão; nenhuma alteração ao produto foi feita nesta revisão.

## Resumo executivo

A prioridade é completar três percursos: descobrir um artista e propor uma colaboração; criar e manter um perfil; rever e publicar conteúdos. A aplicação já tem directório, agenda, gestão editorial, consentimento, MFA, permissões, histórico de versões e escolha exclusiva entre upload e link. O maior ganho agora vem de conteúdo real, instruções claras e menos passos nos formulários. Funcionalidades como chat, pagamentos e uma rede social podem esperar até existir uma necessidade demonstrada.

### Evidência e limites

Foram consultadas em produção as dez páginas públicas principais, três páginas de detalhe, o painel e formulário de perfil do artista e as áreas de visão geral, artistas e media da administração. Os restantes fluxos e módulos foram complementados pela leitura do código. Esta revisão é qualitativa: não inclui medições de desempenho, auditoria jurídica, certificação de acessibilidade, teste completo em dispositivos móveis ou envio de emails reais. A entrega de email continua pendente da configuração de SMTP anunciada pelo utilizador na verificação anterior.

Legenda: 🔴 **CRÍTICO** — resolver antes de promover amplamente a app; 🟡 **IMPORTANTE** — próxima fase; 🟢 **POSTERIOR** — acrescentar quando houver utilização que o justifique. Os níveis indicam prioridade de produto, sem implicar uma vulnerabilidade de segurança.

## Questões críticas

1. 🔴 **Retirar demonstrações da montra de produção.** A página inicial apresenta quatro perfis fictícios, três projectos de demonstração e outras peças editoriais de exemplo. A agenda inclui um festival com endereço terminado em `-teste`, sem local nem descrição desenvolvida. Rever cada registo e despublicar os exemplos; preservá-los num ambiente de demonstração. Não apagar dados automaticamente. Os avisos de demonstração são transparentes, mas uma montra pública deve representar actividade confirmada.
2. 🔴 **Concluir o percurso de email.** Configurar o SMTP e depois verificar registo, confirmação, recuperação de palavra-passe e ligações expiradas com contas de teste. Este é um requisito de funcionamento para abrir o registo a artistas reais. Respeitar a decisão já tomada de manter a configuração actual dos URLs e validar os callbacks adaptados a ela.
3. 🔴 **Validar informação institucional e de privacidade.** `/sobre` declara que a proposta editorial aguarda validação; `/privacidade` também se apresenta como provisória. Confirmar a missão, os serviços realmente disponíveis, a representação institucional, o contacto para pedidos de dados e os procedimentos de retenção e remoção com os responsáveis adequados. Não publicar promessas de serviços ainda indisponíveis.
4. 🔴 **Confirmar contactos e destinos externos.** O telefone apresentado é `+258 84 000 0000`, com aparência de exemplo. Confirmar também email e perfis sociais antes de os promover; esconder os destinos sem confirmação. A revisão não comprova a titularidade nem o funcionamento desses canais.

## Conteúdo e linguagem

🟡 Escolher um tratamento e mantê-lo em cada contexto. Sugestão: linguagem próxima com “tu” no portal do artista e tratamento institucional consistente no site e na administração. Actualmente a homepage combina “O SEU PRÓXIMO PASSO” com “O teu talento tem lugar aqui”. Alterar o primeiro para “O TEU PRÓXIMO PASSO” se essa for a voz escolhida.

🟡 Tornar os botões específicos:

| Actual | Proposta | Motivo |
|---|---|---|
| Fazer parte | Criar perfil de artista | O destino actual é o registo; não explica uma eventual admissão como associado. |
| Propor uma colaboração | Propor colaboração com [nome] | Levar o artista seleccionado para o formulário de contacto. |
| Conhecer a obra | Ver imagem / Ouvir obra / Ver vídeo | Distinguir o conteúdo e o destino da ligação. |
| Publicacoes, no percurso de navegação | Publicações | Mostrar nomes editoriais traduzidos em vez de derivar o texto directamente do endereço. |

⚠️ Na publicação “Encontro de artes”, uma revisão possível do corpo é: “A KAYALAMI — Associação de Artistas de Moçambique está a organizar um encontro aberto a artistas de diferentes áreas e fases de carreira.” Confirmar a informação do evento antes de acrescentar data, local e forma de participação.

🟡 Trocar fotografias de referência por registos reais autorizados. Associar créditos, autorizações e descrições úteis às imagens. Os campos de créditos e texto alternativo já existem na biblioteca; aproximá-los do ponto em que a imagem é escolhida.

## Experiência e estrutura

### O que pode sair ou ficar menos visível

- **Exemplos, testes e contactos não confirmados** da apresentação pública.
- **Secções sem conteúdo real** da homepage. Projectos, oportunidades e galeria podem aparecer quando houver conteúdo confirmado; as rotas e a capacidade de gestão podem continuar disponíveis.
- **Carrosséis repetidos sem necessidade.** A homepage usa vários. Com apenas duas ou três peças, uma grelha simples mostra melhor o conjunto. Manter o carrossel quando houver conteúdo suficiente e uma vantagem clara.
- **Campos avançados à primeira vista.** SEO, ordenação e opções de publicação podem ficar em grupos recolhíveis, com valores iniciais sensatos.
- **Estados editoriais redundantes na vista diária.** Mostrar sobretudo Rascunho, Em revisão, Publicado e Arquivado; apresentar agendamento, desactivação e lixo quando forem relevantes. Preservar as diferenças e regras na base de dados.
- **A ligação “Gestão” do rodapé público**, se a equipa preferir um rodapé mais simples. É uma escolha de organização; esconder o link não constitui uma protecção de acesso.

### O que mudar nos fluxos existentes

1. **Manter a última versão aprovada durante alterações.** Hoje guardar um perfil publicado retira-o temporariamente da montra. Criar uma versão de trabalho privada e substituir a versão pública apenas após aprovação. Retirar o consentimento ou pedir despublicação deve continuar a ocultar o perfil imediatamente.
2. **Permitir rascunhos incompletos.** O botão “Guardar rascunho” do artista exige actualmente nome, área e biografia com os mesmos mínimos do envio para revisão. Guardar o progresso com requisitos mínimos e exigir os restantes campos na submissão.
3. **Editar e ordenar obras no portal.** O artista pode adicionar e remover obras, mas o formulário actual não oferece edição de uma obra existente. Acrescentar edição de título, descrição e fonte, além de ordenação acessível.
4. **Juntar conteúdos e relações no mesmo editor.** Gerir categorias e obras dentro do artista; participantes dentro do evento/projecto; fotografias dentro da galeria; blocos dentro da página. Já existem atalhos para módulos relacionados, mas ainda obrigam a mudar de contexto.
5. **Proteger o trabalho por guardar.** Avisar antes de fechar um editor com alterações; oferecer gravação de rascunho e indicação da última gravação. Evitar perda de texto numa ligação instável.
6. **Aproximar erros dos campos.** O perfil mostra apenas a primeira falha de validação numa mensagem geral. Mostrar erros junto dos campos e um resumo com ligações para os campos inválidos, acessível por teclado.

## Conversão e participação

🟡 **Explicar “como funciona” antes do registo.** Acrescentar uma explicação curta: criar conta → preparar perfil/obras → autorizar e enviar → revisão da equipa → publicação. Explicar quem pode participar, o que é gratuito e se existem condições de associação, apenas com informação confirmada. O indicador de três passos já existe no painel; antecipar essa orientação no site.

🟡 **Dar contexto aos pedidos de colaboração.** Ao partir de um artista ou evento, preencher o assunto e guardar a referência do conteúdo no pedido. Permitir escolher “colaboração artística”, “parceria”, “informação” ou “apoio à conta”. Manter contactos pessoais dos artistas privados, salvo escolha explícita do próprio.

🟡 **Transformar a moderação numa conversa acompanhável.** Acrescentar “Precisa de alterações”, comentário da equipa, data da submissão e histórico de decisões legível pelo artista. Depois de o SMTP funcionar, enviar notificações transaccionais de pedido de correcção e aprovação. Não prometer um prazo de resposta que a equipa ainda não consiga cumprir.

🟢 **Medir resultados úteis.** Acompanhar perfis submetidos/aprovados, pedidos de colaboração e participação em oportunidades. Definir primeiro a pergunta de produto e o tratamento de dados; não acrescentar rastreio ou banners sem necessidade.

## Melhorias por área

| Área | Retirar ou simplificar | Acrescentar ou mudar |
|---|---|---|
| Página inicial | Demonstrações e repetição de chamadas | Artistas reais, próximo evento confirmado e explicação curta do registo. |
| Associação | Texto provisório e promessas não validadas | Benefícios concretos, critérios de participação, equipa e parceiros confirmados. |
| Directório | Categorias vazias sem orientação | Filtros de província/cidade quando houver dimensão; categorias múltiplas consistentes; guardar filtros na URL. A pesquisa textual já considera localização. |
| Perfil público | Repetição de contactos genéricos | Pedido contextualizado, portefólio melhor apresentado e ligações profissionais autorizadas. Resolver a capa: o admin recolhe `cover_url`, mas o perfil público actual não a apresenta. |
| Agenda | Eventos de teste na montra | Separar próximos/passados; local, acesso, preço ou gratuitidade, inscrição quando aplicável; adicionar ao calendário e partilha. O calendário mensal já existe. |
| Projectos | Projectos fictícios | Objectivos, fase, datas, participantes, resultados e documentos públicos adequados. |
| Publicações | Peças de demonstração e textos incompletos | Revisão editorial, autoria/créditos e conteúdos relacionados. Usar “Publicações” de forma consistente no admin. |
| Oportunidades | Chamadas fictícias ou encerradas misturadas com abertas | Elegibilidade, local/formato, entidade confirmada e indicação automática de prazo encerrado. |
| Galeria | Álbuns de referência apresentados como actividade | Fotografias reais, legendas, créditos e associação a eventos/projectos. |
| Contactos | Telefone e canais não confirmados | Assuntos orientados, referência ao artista/evento e expectativa de resposta confirmada pela equipa. |
| Conta e entrada | Mensagens vagas em falhas e esperas | Reenvio de confirmação com intervalo, instruções para spam/ligação expirada e distinção clara entre conta e perfil público. |
| Portal do artista | Cartão promocional dominante depois de concluída a configuração | Mostrar primeiro o estado do perfil, pendências e próxima acção. Manter o indicador de preparação existente. |
| Portefólio | Remover e recriar como única forma de corrigir | Edição, ordenação e pré-visualização adequada para imagem, áudio ou vídeo. Preservar uma única fonte: upload OU link. |
| Administração | Opções avançadas e módulos irrelevantes para cada função | Navegação adequada à função, editor por tarefa e fila de revisão com contexto e responsável. |
| Visão geral | Totais pouco accionáveis e tarefas com destinos genéricos | Ligar cada contador ao filtro certo. O total de rascunhos/revisões agrega conteúdos, mas aponta apenas para publicações. |
| Biblioteca | Uploads duplicados e imagens sem descrição | Seleccionar uma imagem existente, recorte com pré-visualização, uso por conteúdo, créditos e revisão de ficheiros não utilizados. |
| Páginas e menus | Gestão separada de demasiadas relações | Pré-visualização do resultado, ordenação de blocos e edição das ligações no próprio menu. |
| Mensagens | Marcar “Respondida” sem registar o acompanhamento | Atribuição a um responsável, notas internas e registo de quando/por que canal houve resposta. Integração de envio só numa fase própria. |
| Utilizadores e segurança | Acções que a função não pode executar | Explicação simples das funções e orientação de MFA. Preservar os controlos já aplicados. |

## Questões técnicas e de qualidade

- 🟡 **Imagens de rascunhos administrativos:** o upload inline dos formulários admin disponibiliza a imagem publicamente e apresenta esse aviso. Recomendo alinhar com o artista: privado durante preparação e publicação explícita após aprovação. Não confundir “não aparece numa página” com “ficheiro privado”.
- 🟡 **Imagens por ligação externa:** validar formato e mostrar falha de carregamento de forma clara. Distinguir imagem directa de página de vídeo/áudio. Para serviços externos incorporados, considerar o consentimento e a política de privacidade antes da integração. Manter sempre a escolha exclusiva da fonte.
- 🟡 **Comparação de versões:** já existe histórico e recuperação; substituir a comparação em JSON por diferenças legíveis de título, texto, imagem e estado. Não duplicar uma funcionalidade que já existe.
- 🟡 **Legibilidade e acesso:** aumentar textos auxiliares demasiado pequenos e verificar contraste, foco, teclado, leitor de ecrã e ampliação. Validar os três espaços em telemóveis reais. A inspecção visual desktop e do CSS não permite declarar conformidade nem ausência de problemas móveis.
- 🟡 **Desempenho conforme crescimento:** `getPublicData()` consulta vários conjuntos em todas as páginas públicas; pesquisa e paginação do directório são locais. Medir antes de optimizar e passar a consultas por página, filtros e paginação no servidor quando o catálogo crescer. Não há aqui uma medição que prove lentidão actual.
- 🟡 **Operação:** documentar cópias de segurança, testar recuperação, definir alertas de falha e um responsável por incidentes. O histórico editorial não substitui a recuperação da base de dados e dos ficheiros.
- 🟢 **Estrutura e pesquisa externa:** sitemap e robots já existem. Após limpar o conteúdo, validar metadados partilhados e considerar dados estruturados de eventos e organização. Evitar indexar conteúdo de teste.
- 🟢 **Base de dados legada:** mapear tabelas antigas, dependências e dados antes de qualquer consolidação. A existência de nomes duplicados não autoriza apagar tabelas.

## Plano prioritário

| Prioridade | Acção | Tipo | Resultado observável |
|---|---|---|---|
| P0 | Rever demonstrações, testes, contactos e texto institucional/privacidade | Conteúdo | A montra representa apenas informação confirmada. |
| P0 | Concluir SMTP e verificar os percursos de email | Funcionamento | Um artista consegue confirmar a conta e recuperar acesso. |
| P1 | Criar versão privada de alterações a perfil publicado | Fluxo | A versão aprovada mantém-se visível até substituição autorizada. |
| P1 | Permitir rascunho incompleto e proteger alterações por guardar | Formulários | O artista consegue preparar o perfil por etapas sem perder trabalho. |
| P1 | Pedir correcções com comentário e contexto | Moderação | Artista e equipa sabem o que falta para aprovar. |
| P1 | Integrar categorias/participantes/fotografias nos editores | Administração | A tarefa principal pode ser concluída sem saltar entre módulos. |
| P1 | Contextualizar pedidos de colaboração | Participação | A mensagem identifica o artista ou actividade de origem. |
| P2 | Editar/ordenar obras e melhorar imagens e pré-visualizações | Conteúdo | O portefólio pode ser corrigido e apresentado com qualidade. |
| P2 | Melhorar agenda, oportunidades, pesquisa e legibilidade móvel | Descoberta | O visitante encontra informação útil e consegue agir. |
| P2 | Validar recuperação, alertas e desempenho medido | Operação | A equipa detecta e recupera falhas com um procedimento testado. |
| P3 | Favoritos, alertas opt-in e indicadores de utilização | Expansão | Só avançar com necessidade e tratamento de dados definidos. |

## Manter e evitar nesta fase

**Manter:** identidade visual verde/amarela, fotografias em destaque, consentimento, revisão antes da publicação, MFA administrativo, permissões, auditoria, histórico editorial e upload/link exclusivos.

**Adiar:** chat em tempo real, feed social, pagamentos, loja e aplicação móvel nativa. Podem fazer sentido mais tarde; agora exigiriam operação adicional sem resolver os principais problemas observados. Primeiro completar os percursos existentes e observar a utilização real.

## Referências da implementação consultada

- `src/app/(public)/[section]/[slug]/page.tsx`: perfil, capa, portefólio e pedidos de colaboração.
- `src/components/artist/profile-form.tsx` e `src/lib/artist-validation.ts`: revisão de alterações, gravação e validação do perfil.
- `src/components/artist/portfolio-manager.tsx`: adição/remoção e apresentação das obras.
- `src/components/admin/config.ts`, `admin-form.tsx`, `resource-manager.tsx` e `dashboard.tsx`: módulos, relações, estados, histórico e tarefas.
- `src/server/queries.ts`, `src/app/sitemap.ts` e `src/app/robots.ts`: consultas públicas e descoberta por motores de pesquisa.
- `src/components/media/image-source-field.tsx`: escolha de fonte e carregamento de imagens.

