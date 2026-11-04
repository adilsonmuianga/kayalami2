export type Language = 'pt' | 'en';

export const translations = {
  pt: {
    // Navigation
    'nav.home': 'Início',
    'nav.artists': 'Artistas',
    'nav.events': 'Eventos',
    'nav.projects': 'Projectos',
    'nav.news': 'Notícias',
    'nav.opportunities': 'Oportunidades',
    'nav.gallery': 'Galeria',
    'nav.about': 'Sobre',
    'nav.contact': 'Contactos',
    'nav.artistArea': 'Área do artista',
    'nav.openMenu': 'Abrir menu',
    'nav.closeMenu': 'Fechar menu',

    // Utility bar
    'utility.tagline': 'CULTURA. COMUNIDADE. MOÇAMBIQUE.',
    'utility.oppsLink': 'Oportunidades para criar',

    // Common actions & tags
    'action.explore': 'Explorar',
    'action.listen': 'Ouvir repertório',
    'action.proposeCollab': 'Propor uma colaboração',
    'action.viewProfile': 'Ver perfil',
    'action.contactAssociation': 'Contactar a associação',
    'action.letsTalk': 'Vamos conversar',
    'action.search': 'Pesquisar',
    'action.all': 'Todos',

    // Headings & details
    'detail.verifiedMember': 'Membro Verificado',
    'detail.participatingArtists': 'Artistas participantes',
    'detail.worksAndPortfolio': 'Obras e portefólio',
    'detail.trajectory': 'O percurso por trás da arte.',

    // Footer
    'footer.invite': 'A cultura faz-se em conjunto.',
    'footer.association': 'ASSOCIAÇÃO',
    'footer.aboutKayalami': 'Sobre a KAYALAMI',
    'footer.ourProjects': 'Os nossos projectos',
    'footer.contacts': 'Contactos',
    'footer.explore': 'EXPLORAR',
    'footer.artistsDirectory': 'Directório de artistas',
    'footer.culturalAgenda': 'Agenda cultural',
    'footer.newsStories': 'Notícias e histórias',
    'footer.gallery': 'Galeria',
    'footer.forArtists': 'PARA ARTISTAS',
    'footer.createAccount': 'Criar conta de artista',
    'footer.signIn': 'Entrar na minha conta',
    'footer.findOpportunities': 'Encontrar oportunidades',
    'footer.stayClose': 'FIQUE POR PERTO',
    'footer.contactViaForm': 'Fale connosco pelo formulário',
    'footer.privacy': 'Privacidade',
    'footer.management': 'Gestão',
  },
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.artists': 'Artists',
    'nav.events': 'Events',
    'nav.projects': 'Projects',
    'nav.news': 'News',
    'nav.opportunities': 'Opportunities',
    'nav.gallery': 'Gallery',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.artistArea': 'Artist Portal',
    'nav.openMenu': 'Open menu',
    'nav.closeMenu': 'Close menu',

    // Utility bar
    'utility.tagline': 'CULTURE. COMMUNITY. MOZAMBIQUE.',
    'utility.oppsLink': 'Opportunities to create',

    // Common actions & tags
    'action.explore': 'Explore',
    'action.listen': 'Listen to catalog',
    'action.proposeCollab': 'Propose collaboration',
    'action.viewProfile': 'View profile',
    'action.contactAssociation': 'Contact the association',
    'action.letsTalk': "Let's talk",
    'action.search': 'Search',
    'action.all': 'All',

    // Headings & details
    'detail.verifiedMember': 'Verified Member',
    'detail.participatingArtists': 'Participating artists',
    'detail.worksAndPortfolio': 'Works & portfolio',
    'detail.trajectory': 'The journey behind the art.',

    // Footer
    'footer.invite': 'Culture is made together.',
    'footer.association': 'ASSOCIATION',
    'footer.aboutKayalami': 'About KAYALAMI',
    'footer.ourProjects': 'Our projects',
    'footer.contacts': 'Contact us',
    'footer.explore': 'EXPLORE',
    'footer.artistsDirectory': 'Artists directory',
    'footer.culturalAgenda': 'Cultural events',
    'footer.newsStories': 'News & stories',
    'footer.gallery': 'Gallery',
    'footer.forArtists': 'FOR ARTISTS',
    'footer.createAccount': 'Join as an artist',
    'footer.signIn': 'Sign in to my account',
    'footer.findOpportunities': 'Find opportunities',
    'footer.stayClose': 'STAY IN TOUCH',
    'footer.contactViaForm': 'Send us a message',
    'footer.privacy': 'Privacy',
    'footer.management': 'Admin',
  },
} as const;

export type TranslationKey = keyof typeof translations.pt;
