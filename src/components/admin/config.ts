export type AdminRecord = Record<string, unknown> & { id: string };
export type FieldKind = 'text' | 'textarea' | 'email' | 'url' | 'number' | 'datetime' | 'checkbox' | 'select' | 'richtext' | 'block' | 'links' | 'reference';
export type AdminField = {
  key: string;
  label: string;
  type?: FieldKind;
  required?: boolean;
  hint?: string;
  resource?: string;
  options?: { value: string; label: string }[];
};
export type AdminModule = {
  slug: string;
  resource: string;
  title: string;
  singular: string;
  description: string;
  group: 'Conteúdos' | 'Website' | 'Administração';
  fields: AdminField[];
  columns: { key: string; label: string }[];
  readOnly?: boolean;
  editorial?: boolean;
  preview?: string;
};

export const statusOptions = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'pending_review', label: 'Em revisão' },
  { value: 'scheduled', label: 'Agendado' },
  { value: 'published', label: 'Publicado' },
  { value: 'unpublished', label: 'Despublicado' },
  { value: 'archived', label: 'Arquivado' },
  { value: 'disabled', label: 'Desactivado' },
  { value: 'trashed', label: 'No lixo' },
];
export const statusLabel = (status: unknown) => statusOptions.find((option) => option.value === status)?.label ?? ({ new: 'Nova', in_progress: 'Em acompanhamento', answered: 'Respondida' }[String(status)] ?? String(status ?? '—'));
const name: AdminField = { key: 'name', label: 'Nome', required: true };
const title: AdminField = { key: 'title', label: 'Título', required: true };
const slug: AdminField = { key: 'slug', label: 'Endereço (slug)', required: true, hint: 'Apenas letras minúsculas, números e hífen. Exemplo: encontro-das-artes.' };
const description: AdminField = { key: 'description', label: 'Descrição', type: 'textarea' };
const body: AdminField = { key: 'body', label: 'Conteúdo', type: 'richtext' };
const image: AdminField = { key: 'image_url', label: 'Imagem principal', type: 'url', hint: 'Escolha carregar uma imagem ou colocar um link.' };
const featured: AdminField = { key: 'is_featured', label: 'Apresentar em destaque', type: 'checkbox' };
const order: AdminField = { key: 'sort_order', label: 'Ordem de apresentação', type: 'number' };
const seo: AdminField[] = [
  { key: 'seo_title', label: 'Título para motores de pesquisa' },
  { key: 'seo_description', label: 'Descrição para motores de pesquisa', type: 'textarea' },
];
const columns = [{ key: 'title', label: 'Título' }, { key: 'status', label: 'Estado' }, { key: 'updated_at', label: 'Actualizado' }];

export const adminModules: AdminModule[] = [
  { slug: 'categorias-artistas', resource: 'artist_categories', title: 'Categorias dos artistas', singular: 'associação de categoria', description: 'Associe cada artista a uma ou mais áreas artísticas.', group: 'Conteúdos', columns: [{ key: 'artist', label: 'Artista' }, { key: 'category', label: 'Categoria' }], fields: [{ key: 'artist_id', label: 'Artista', type: 'reference', resource: 'artists', required: true }, { key: 'category_id', label: 'Categoria', type: 'reference', resource: 'artistic_categories', required: true }] },
  { slug: 'artistas-eventos', resource: 'event_artists', title: 'Artistas dos eventos', singular: 'participação', description: 'Associe artistas aos eventos em que participam.', group: 'Conteúdos', columns: [{ key: 'event', label: 'Evento' }, { key: 'artist', label: 'Artista' }], fields: [{ key: 'event_id', label: 'Evento', type: 'reference', resource: 'events', required: true }, { key: 'artist_id', label: 'Artista', type: 'reference', resource: 'artists', required: true }] },
  { slug: 'artistas-projectos', resource: 'project_artists', title: 'Artistas dos projectos', singular: 'participação', description: 'Relacione os projectos com os artistas envolvidos.', group: 'Conteúdos', columns: [{ key: 'project', label: 'Projecto' }, { key: 'artist', label: 'Artista' }], fields: [{ key: 'project_id', label: 'Projecto', type: 'reference', resource: 'projects', required: true }, { key: 'artist_id', label: 'Artista', type: 'reference', resource: 'artists', required: true }] },
  { slug: 'itens-galeria', resource: 'gallery_items', title: 'Itens da galeria', singular: 'item de galeria', description: 'Adicione ficheiros da biblioteca às galerias e organize a sua ordem.', group: 'Conteúdos', columns: [{ key: 'gallery', label: 'Galeria' }, { key: 'media', label: 'Ficheiro' }, { key: 'caption', label: 'Legenda' }, { key: 'sort_order', label: 'Ordem' }], fields: [{ key: 'gallery_id', label: 'Galeria', type: 'reference', resource: 'galleries', required: true }, { key: 'media_asset_id', label: 'Ficheiro', type: 'reference', resource: 'media_assets', required: true }, { key: 'caption', label: 'Legenda', type: 'textarea' }, order] },
  { slug: 'obras', resource: 'artist_works', title: 'Obras e portefólios', singular: 'obra', description: 'Ligue obras e registos de portefólio aos respectivos artistas.', group: 'Conteúdos', columns: [{ key: 'title', label: 'Obra' }, { key: 'artist', label: 'Artista' }, { key: 'sort_order', label: 'Ordem' }], fields: [{ key: 'artist_id', label: 'Artista', type: 'reference', resource: 'artists', required: true }, title, description, { key: 'external_url', label: 'Imagem ou ligação da obra', type: 'url' }, order] },

  { slug: 'artistas', resource: 'artists', title: 'Artistas', singular: 'artista', description: 'Perfis, biografias e presença pública da comunidade artística.', group: 'Conteúdos', editorial: true, preview: '/artistas/', columns: [{ key: 'name', label: 'Artista' }, { key: 'specialty', label: 'Especialidade' }, ...columns.slice(1)], fields: [
    { key: 'name', label: 'Nome artístico', required: true }, slug,
    { key: 'specialty', label: 'Especialidade' }, { key: 'biography', label: 'Biografia', type: 'richtext' },
    { key: 'image_url', label: 'Fotografia de perfil', type: 'url' }, { key: 'cover_url', label: 'Fotografia de capa', type: 'url' },
    { key: 'location', label: 'Localidade' }, { key: 'is_active', label: 'Artista activo', type: 'checkbox' }, { key: 'public_consent', label: 'O artista autorizou a publicação do perfil', type: 'checkbox' },
    featured, order,
  ] },
  { slug: 'categorias', resource: 'artistic_categories', title: 'Categorias artísticas', singular: 'categoria', description: 'Organize as áreas e disciplinas do directório de artistas.', group: 'Conteúdos', columns: [{ key: 'name', label: 'Nome' }, { key: 'slug', label: 'Endereço' }, { key: 'sort_order', label: 'Ordem' }], fields: [name, slug, order] },
  { slug: 'eventos', resource: 'events', title: 'Eventos', singular: 'evento', description: 'Encontros, espectáculos e actividades. Horários no fuso Africa/Maputo.', group: 'Conteúdos', editorial: true, preview: '/eventos/', columns: [{ key: 'title', label: 'Evento' }, { key: 'starts_at', label: 'Início' }, { key: 'event_status', label: 'Realização' }, ...columns.slice(1)], fields: [title, slug, { key: 'summary', label: 'Resumo', type: 'textarea' }, body, image,
    { key: 'starts_at', label: 'Data e hora de início (Maputo)', type: 'datetime', required: true }, { key: 'ends_at', label: 'Data e hora de fim (Maputo)', type: 'datetime' },
    { key: 'location', label: 'Local' }, { key: 'participation_conditions', label: 'Condições de participação e acesso', type: 'textarea', hint: 'Indique preço ou gratuitidade, público, acessibilidade e requisitos confirmados.' }, { key: 'participation_url', label: 'Ligação de inscrição ou participação', type: 'url' }, 
    { key: 'event_status', label: 'Estado de realização', type: 'select', options: [{ value: 'scheduled', label: 'Programado' }, { value: 'ongoing', label: 'Em curso' }, { value: 'cancelled', label: 'Cancelado' }, { value: 'completed', label: 'Concluído' }] }, featured, ...seo] },
  { slug: 'projectos', resource: 'projects', title: 'Projectos', singular: 'projecto', description: 'Iniciativas, actividades e resultados da associação.', group: 'Conteúdos', editorial: true, preview: '/projectos/', columns, fields: [title, slug, { key: 'summary', label: 'Resumo', type: 'textarea' }, body, image, { key: 'project_status', label: 'Estado do projecto', type: 'select', options: [{ value: 'planned', label: 'Planeado' }, { value: 'ongoing', label: 'Em curso' }, { value: 'completed', label: 'Concluído' }] }, featured, ...seo] },
  { slug: 'publicacoes', resource: 'posts', title: 'Publicações', singular: 'publicação', description: 'Notícias, entrevistas, comunicados e histórias da comunidade.', group: 'Conteúdos', editorial: true, preview: '/noticias/', columns, fields: [title, slug, { key: 'summary', label: 'Resumo', type: 'textarea' }, body, image, featured, ...seo] },
  { slug: 'oportunidades', resource: 'opportunities', title: 'Oportunidades', singular: 'oportunidade', description: 'Chamadas, bolsas, formações e candidaturas para artistas.', group: 'Conteúdos', editorial: true, preview: '/oportunidades/', columns: [{ key: 'title', label: 'Oportunidade' }, { key: 'deadline', label: 'Prazo' }, ...columns.slice(1)], fields: [title, slug, { key: 'summary', label: 'Resumo', type: 'textarea' }, body, image, { key: 'promoter', label: 'Entidade promotora' }, { key: 'deadline', label: 'Prazo de candidatura (Maputo)', type: 'datetime' }, { key: 'application_url', label: 'Ligação de candidatura', type: 'url' }, { key: 'location', label: 'Local ou formato' }, { key: 'eligibility', label: 'Quem pode candidatar-se e condições', type: 'textarea' }, { key: 'participation_method', label: 'Como participar', type: 'textarea' }, { key: 'applications_closed', label: 'Candidaturas encerradas', type: 'checkbox' }, featured, ...seo] },
  { slug: 'galeria', resource: 'galleries', title: 'Galerias', singular: 'galeria', description: 'Álbuns e memórias visuais com créditos e autorizações.', group: 'Conteúdos', editorial: true, preview: '/galeria/', columns, fields: [title, slug, description, { key: 'image_url', label: 'Imagem de capa', type: 'url' }] },
  { slug: 'parceiros', resource: 'partners', title: 'Parceiros', singular: 'parceiro', description: 'Entidades que colaboram com a KAYALAMI.', group: 'Conteúdos', columns: [{ key: 'name', label: 'Parceiro' }, { key: 'website_url', label: 'Website' }, { key: 'is_active', label: 'Activo' }], fields: [name, description, { key: 'image_url', label: 'Logótipo', type: 'url' }, { key: 'website_url', label: 'Website', type: 'url' }, { key: 'is_active', label: 'Parceiro activo', type: 'checkbox' }, order] },
  { slug: 'media', resource: 'media_assets', title: 'Biblioteca de media', singular: 'ficheiro', description: 'Ficheiros, texto alternativo e créditos, num só lugar.', group: 'Conteúdos', columns: [{ key: 'original_name', label: 'Ficheiro' }, { key: 'mime_type', label: 'Formato' }, { key: 'alt_text', label: 'Texto alternativo' }, { key: 'created_at', label: 'Carregado' }], fields: [{ key: 'alt_text', label: 'Texto alternativo', hint: 'Descreva o conteúdo visual para pessoas que usam leitores de ecrã.' }, { key: 'credit', label: 'Créditos e autoria' }] },
  { slug: 'paginas', resource: 'pages', title: 'Páginas', singular: 'página', description: 'Conteúdo institucional e páginas compostas por blocos.', group: 'Website', editorial: true, preview: '/', columns, fields: [title, slug, { key: 'summary', label: 'Resumo', type: 'textarea' }, body, image, ...seo] },
  { slug: 'blocos', resource: 'page_sections', title: 'Blocos de página', singular: 'bloco', description: 'Reordene os blocos através do campo Ordem. Apenas componentes permitidos são publicados.', group: 'Website', columns: [{ key: 'content', label: 'Conteúdo' }, { key: 'type', label: 'Tipo' }, { key: 'sort_order', label: 'Ordem' }, { key: 'is_active', label: 'Visível' }], fields: [{ key: 'page_id', label: 'Página', type: 'reference', resource: 'pages', required: true }, { key: 'type', label: 'Tipo de bloco', type: 'select', required: true, options: ['hero','heading','text','image','video','gallery','cards','artists','events','projects','posts','opportunities','partners','cta','faq','statistics','divider','institutional'].map((value, index) => ({ value, label: ['Apresentação principal','Título','Texto','Imagem','Vídeo','Galeria','Lista de cartões','Grelha de artistas','Grelha de eventos','Grelha de projectos','Publicações recentes','Oportunidades','Parceiros','Chamada para acção','Perguntas frequentes','Estatísticas verificadas','Separador','Conteúdo institucional'][index] })) }, { key: 'content', label: 'Conteúdo do bloco', type: 'block' }, { key: 'is_active', label: 'Mostrar este bloco', type: 'checkbox' }, order] },
  { slug: 'menus', resource: 'navigation_menus', title: 'Menus', singular: 'menu', description: 'Menus do website e respectivas localizações.', group: 'Website', columns: [{ key: 'name', label: 'Menu' }, { key: 'slug', label: 'Identificador' }], fields: [name, { ...slug, hint: 'Use header para o cabeçalho e footer para o rodapé.' }, { key: 'is_active', label: 'Menu activo', type: 'checkbox' }] },
  { slug: 'links-menu', resource: 'navigation_items', title: 'Ligações de menu', singular: 'ligação', description: 'Edite os destinos e a ordem das ligações do website.', group: 'Website', columns: [{ key: 'label', label: 'Texto' }, { key: 'href', label: 'Destino' }, { key: 'sort_order', label: 'Ordem' }], fields: [{ key: 'menu_id', label: 'Menu', type: 'reference', resource: 'navigation_menus', required: true }, { key: 'label', label: 'Texto da ligação', required: true }, { key: 'href', label: 'Destino', required: true, hint: 'Caminho interno (/artistas) ou endereço HTTPS.' }, { key: 'is_active', label: 'Ligação activa', type: 'checkbox' }, order] },
  { slug: 'equipa', resource: 'team_members', title: 'Direcção e equipa', singular: 'membro', description: 'Publique apenas nomes, cargos e fotografias confirmados pela associação.', group: 'Website', columns: [{ key: 'name', label: 'Nome' }, { key: 'position', label: 'Cargo' }, { key: 'is_active', label: 'Visível' }], fields: [name, { key: 'position', label: 'Cargo', required: true }, { key: 'biography', label: 'Biografia', type: 'textarea' }, { key: 'image_url', label: 'Fotografia autorizada', type: 'url' }, { key: 'is_active', label: 'Membro visível', type: 'checkbox' }, { key: 'public_consent', label: 'Publicação autorizada pelo membro', type: 'checkbox' }, order] },
  { slug: 'mensagens', resource: 'contact_submissions', title: 'Mensagens de contacto', singular: 'mensagem', description: 'Consulte pedidos e acompanhe as respostas da associação.', group: 'Administração', columns: [{ key: 'name', label: 'Remetente' }, { key: 'subject', label: 'Assunto' }, { key: 'artist_name', label: 'Artista do pedido' }, { key: 'status', label: 'Estado' }, { key: 'created_at', label: 'Recebida' }], fields: [{ key: 'name', label: 'Remetente' }, { key: 'email', label: 'E-mail', type: 'email' }, { key: 'subject', label: 'Assunto' }, { key: 'artist_name', label: 'Artista do pedido' }, { key: 'message', label: 'Mensagem', type: 'textarea' }, { key: 'status', label: 'Estado', type: 'select', options: [{ value: 'new', label: 'Nova' }, { value: 'in_progress', label: 'Em acompanhamento' }, { value: 'answered', label: 'Respondida' }, { value: 'archived', label: 'Arquivada' }] }] },
  { slug: 'utilizadores', resource: 'users', title: 'Utilizadores e permissões', singular: 'utilizador', description: 'Consulte contas e atribua funções administrativas com privilégios mínimos.', group: 'Administração', readOnly: true, columns: [{ key: 'full_name', label: 'Nome' }, { key: 'id', label: 'Identificador' }, { key: 'roles', label: 'Funções' }, { key: 'created_at', label: 'Registo' }], fields: [] },
  { slug: 'auditoria', resource: 'audit_logs', title: 'Auditoria', singular: 'registo', description: 'Histórico de operações registadas pelo servidor. Os registos não podem ser editados.', group: 'Administração', readOnly: true, columns: [{ key: 'action', label: 'Acção' }, { key: 'table_name', label: 'Recurso' }, { key: 'actor_id', label: 'Responsável' }, { key: 'created_at', label: 'Data' }], fields: [] },
];

export function moduleBySlug(slug: string) { return adminModules.find((item) => item.slug === slug); }
export function recordTitle(record: AdminRecord) { return String(record.title ?? record.name ?? record.label ?? record.original_name ?? record.full_name ?? record.action ?? record.id); }
export function mayEdit(roles: string[], resource: string) {
  if (roles.includes('super_admin') || roles.includes('admin')) return true;
  if (roles.includes('editor') || roles.includes('publisher')) return !['users','audit_logs','site_settings','contact_submissions','media_assets','galleries','gallery_items','navigation_menus','navigation_items'].includes(resource);
  return roles.includes('media_manager') && ['media_assets','galleries','gallery_items'].includes(resource);
}
export function mayPublish(roles: string[]) { return roles.includes('super_admin') || roles.includes('admin') || roles.includes('publisher'); }
