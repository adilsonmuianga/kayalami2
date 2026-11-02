# KAYALAMI 360° — Plataforma Institucional e Sistema de Gestão Artística

Plataforma digital de produção da **KAYALAMI — Associação de Artistas de Moçambique**, desenvolvida com **Next.js (App Router)**, **TypeScript em modo estrito**, **Tailwind CSS**, **shadcn/ui / Radix UI** e **Supabase (PostgreSQL, Auth e Storage)**.

A plataforma integra um **Website Público Institucional**, um **Portal do Artista** (self-service para artistas membros) e um **Painel Administrativo CMS de Controlo Total** num *modular monolith* seguro, testável e gerido por dados reais.

---

## 1. Identidade e Lema

- **Nome Oficial:** KAYALAMI — Associação de Artistas de Moçambique
- **Lema Institucional:** *"A Arte que Nos Une"*
- **Paleta de Identidade Visual:**
  - Preto Profundo: `#101010`
  - Branco Puro: `#FFFFFF`
  - Amarelo Solar: `#F4B400`
  - Verde Cultural: `#137A39`
  - Vermelho de Destaque: `#D92332`
  - Cinzento Neutro / Creme: `#F6F5EF` e `#DEDFD8`

---

## 2. Arquitectura da Plataforma

A plataforma opera sob o padrão **CMS-Driven Modular Monolith**:

```
kayalami2/
├── src/
│   ├── app/
│   │   ├── (public)/          # Website público (Home, Sobre, Artistas, Eventos, Projectos, Notícias, Galeria, Contactos)
│   │   ├── (auth)/            # Autenticação segura (Entrar, Registar, Recuperar palavra-passe)
│   │   ├── artista/           # Portal do Artista (Dashboard, Perfil, Gestão de Portefólio e Obras)
│   │   ├── admin/             # Painel Administrativo CMS com RBAC (Super Admin, Admin, Editor, Media Manager, Viewer)
│   │   └── api/               # Route Handlers protegidos (Artista, Contactos, Admin CRUD, Upload, Auditoria)
│   ├── components/
│   │   ├── public/            # Componentes visuais do website institucional (Hero, Blocos CMS, Directório, Filtros)
│   │   ├── artist/            # Shell e formulários interactivos do Portal do Artista
│   │   ├── admin/             # Interface do painel de administração, gestor de definições e biblioteca multimédia
│   │   ├── auth/              # Formulários com validação Zod e suporte a MFA
│   │   └── ui/                # Primitivos acessíveis baseados em Radix UI
│   ├── lib/
│   │   ├── supabase/          # Clientes SSR e Browser do Supabase
│   │   ├── auth.ts            # Verificação de identidade e sessão no servidor (sem confiar em user_metadata)
│   │   ├── artist-api.ts      # Controlo de acesso específico para o espaço do artista
│   │   └── validations/       # Esquemas de validação de dados e ficheiros (Zod)
│   └── server/
│       ├── queries.ts         # Consultas de conteúdo público cacheadas via React cache()
│       ├── resources.ts       # Contratos declarativos e esquemas para todos os módulos administrativos
│       └── demo.ts            # Dados de demonstração tipados para execução offline e testes
├── supabase/
│   ├── migrations/            # Migrações PostgreSQL versionadas com RLS estrito e auditoria
│   └── seed.sql               # Seed de desenvolvimento com dados claramente identificados
└── tests/
    ├── unit/                  # Testes unitários de regras de negócio, autorização e contratos
    ├── integration/           # Testes de integração de esquemas e validações
    └── e2e/                   # Testes de ponta a ponta com Playwright e auditoria WCAG 2.2 AA (axe-core)
```

---

## 3. Funcionalidades Centrais

### 3.1 Portal do Artista (Funcionalidade Principal)
- **Registo e Onboarding:** Registo transparente via `/registar` e login em `/entrar`.
- **Área Pessoal (`/artista`):** Dashboard pessoal com progresso de preenchimento, estatísticas de obras e estado editorial.
- **Edição de Perfil (`/artista/perfil`):** Nome artístico, biografia, disciplinas artísticas, localização e consentimento informado para publicação.
- **Gestão de Portefólio (`/artista/portfolio`):** Carregamento de obras visuais, áudio, ligações de vídeo externo (YouTube/Vimeo) com metadados e créditos.
- **Privacidade e Protecção:** Perfis recém-criados ou editados entram em estado `draft` / `pending_review` e só passam a públicos após autorização expressa do artista e aprovação pela equipa editorial.

### 3.2 Website Público Institucional
- **Página Inicial:** Cabeçalho com logótipo oficial, navegação rápida, Hero dinâmico, artistas em destaque, agenda de eventos, projectos em curso, notícias e galeria.
- **Sobre a KAYALAMI (`/sobre`):** História, Missão, Visão, Valores, Estrutura Directiva e Áreas de Intervenção.
- **Directório de Artistas (`/artistas`):** Pesquisa instantânea, ordenação, filtros por área artística (Música, Dança, Teatro, Artes Plásticas, Literatura, Fotografia, Cinema, etc.) e perfis individuais (`/artistas/[slug]`).
- **Agenda Cultural (`/eventos`):** Lista e calendário mensal, fuso horário padrão de Maputo (`Africa/Maputo`), localização, cartaz e inscrição.
- **Projectos (`/projectos`):** Relação com artistas participantes, parceiros e resultados alcançados.
- **Notícias e Publicações (`/publicacoes`):** Artigos com editor rico e conteúdos relacionados.
- **Galeria Multimédia (`/galeria`):** Álbuns categorizados e lightbox acessível por teclado.
- **Oportunidades (`/oportunidades`):** Bolsas, residências, concursos e convocatórias abertas.
- **Contactos (`/contactos`):** Formulário com prevenção de spam (honeypot, hashing sem retenção de IPs brutos e rate limiting).

### 3.3 Painel Administrativo de Controlo Total (`/admin`)
- **Dashboard Operacional:** Indicadores em tempo real (artistas activos, eventos futuros, mensagens pendentes, rascunhos).
- **CRUD e Máquina de Estados:** Estados editoriais distintos (`draft`, `pending_review`, `scheduled`, `published`, `unpublished`, `archived`, `disabled`, `trashed`).
- **Segurança RBAC Real:** Perfis `super_admin`, `admin`, `editor`, `publisher`, `media_manager` e `viewer`, aplicados ao nível do PostgreSQL Row Level Security (RLS) e verificados em todas as mutações no servidor.
- **Gestão de Páginas por Blocos Estruturados:** Edição modular da homepage e secções sem injectar HTML/JS arbitrário.
- **Auditoria Completa:** Registo imutável de todas as alterações (`audit_logs`) e recuperação de versões anteriores (`content_revisions`).

---

## 4. Instalação e Execução

### Pré-requisitos
- Node.js 20+ ou 22+
- npm 10+
- Instância do Supabase (Cloud ou local CLI)

### Configuração de Variáveis de Ambiente
Crie o ficheiro `.env.local` a partir do modelo:

```bash
cp .env.example .env.local
```

Preencha as variáveis:
```ini
NEXT_PUBLIC_SUPABASE_URL=https://seu-projecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sua-chave-publicavel
NEXT_PUBLIC_SITE_URL=http://localhost:3000
DEMO_MODE=false
CONTACT_HASH_SECRET=chave-secreta-longa-para-rate-limiting-de-contactos
```

### Comandos de Desenvolvimento
```bash
# Instalar dependências
npm install

# Executar verificação de tipos TypeScript
npm run typecheck

# Executar testes unitários e de integração (Vitest)
npm test

# Executar testes end-to-end e auditoria de acessibilidade (Playwright)
npm run test:e2e

# Construir para produção
npm run build

# Iniciar servidor de produção
npm start
```

---

## 5. Garantia de Qualidade e Conformidade

- **TypeScript Strict Mode:** 100% livre de erros de tipagem.
- **Acessibilidade WCAG 2.2 AA:** Verificada automaticamente através do `axe-core` em viewports desktop e móvel.
- **Design Responsivo:** Adaptável a ecrãs de 360px a 4K, com navegação móvel e suporte a `prefers-reduced-motion`.
- **Prevenção de Vulnerabilidades:** Protecção contra CSRF/cross-origin, validação rigorosa de MIME type e cabeçalhos binários em uploads de ficheiros, e sanitização completa de rich text.
