import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { getPublicData } from '@/server/queries';
import { ArtistDirectory } from '@/components/public/artist-directory';
import { Collection } from '@/components/public/collection';
import { ContactForm } from '@/components/public/contact-form';
import { PageBlocks } from '@/components/public/page-blocks';
import { RichText } from '@/components/public/rich-text';
import { EmptyState } from '@/components/public/cards';
import { safeHref } from '@/lib/utils';

const sections:Record<string,{title:string;eyebrow:string;description:string;resource?:'events'|'projects'|'posts'|'opportunities'}>={
 artistas:{title:'Talentos que nos inspiram.',eyebrow:'DIRECTÓRIO DE ARTISTAS',description:'Conheça percursos, descubra linguagens e encontre novas possibilidades de colaboração.'},
 eventos:{title:'A cultura tem encontro marcado.',eyebrow:'AGENDA CULTURAL',description:'Encontros, espectáculos, exposições e oficinas. Descubra o que se passa no universo artístico.',resource:'events'},
 projectos:{title:'Ideias que ganham forma.',eyebrow:'PROJECTOS E INICIATIVAS',description:'Processos criativos, encontros e iniciativas que aproximam artistas e comunidade.',resource:'projects'},
 publicacoes:{title:'Dentro da criação.',eyebrow:'NOTÍCIAS E HISTÓRIAS',description:'Novidades, conversas e perspectivas sobre as múltiplas expressões da nossa cultura.',resource:'posts'},
 oportunidades:{title:'O seu próximo passo criativo.',eyebrow:'OPORTUNIDADES',description:'Chamadas, residências, formação e outras possibilidades para desenvolver o seu percurso.',resource:'opportunities'},
 galeria:{title:'A arte, em imagens.',eyebrow:'GALERIA MULTIMÉDIA',description:'Olhares sobre processos, pessoas e momentos de criação.'},
 contactos:{title:'Vamos criar uma conversa.',eyebrow:'CONTACTOS',description:'Tem uma ideia, uma pergunta ou uma proposta de colaboração? Este é o ponto de partida.'},
};
export async function generateMetadata({params}:{params:Promise<{section:string}>}):Promise<Metadata>{ const {section}=await params;const data=await getPublicData();const page=data.pages.find(p=>p.slug===section);return {title:page?.seo_title||page?.title||sections[section]?.title||(section==='privacidade'?'Privacidade':'Página não encontrada'),description:page?.seo_description||page?.summary||sections[section]?.description,alternates:{canonical:`/${section}`}}; }
export default async function SectionPage({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const [{section},search,data]=await Promise.all([params,searchParams,getPublicData()]);
 const page=data.pages.find(p=>p.slug===section);const config=sections[section];
 if(!config&&!page&&section!=='privacidade')notFound();
 const title=page?.title||config?.title||'Informação de privacidade';
 return <><section className="page-intro"><div className="container"><nav className="breadcrumb" aria-label="Localização"><Link href="/">Início</Link><ChevronRight size={12}/><span>{page?.title||config?.eyebrow||'Privacidade'}</span></nav><div className="intro-row"><div><p className="eyebrow"><span/>{config?.eyebrow||'KAYALAMI'}</p><h1>{title}</h1><p>{page?.summary||config?.description}</p></div><span className="intro-decoration" aria-hidden="true">✳</span></div></div></section>
 {section==='artistas'?<section className="container"><ArtistDirectory artists={data.artists} categories={data.categories} initialCategory={typeof search.categoria==='string'?search.categoria:''}/><div className="join-banner"><div><p className="eyebrow">TAMBÉM É ARTISTA?</p><h2>O seu percurso merece ser visto.</h2><p>Crie a sua conta, apresente o seu trabalho e submeta o seu perfil para revisão.</p><Link className="button button-dark" href="/registar">Criar a minha conta<ArrowUpRight size={18}/></Link></div></div></section>:
 config?.resource?<section className="container collection-section"><Collection items={data[config.resource]} base={section} isEvents={section==='eventos'}/></section>:
 section==='contactos'?<section className="container contact-grid"><div className="contact-info"><h2>Estamos à escuta.</h2><p>Para propostas artísticas, parcerias e informações sobre a associação, envie-nos uma mensagem.</p>{data.settings.email&&<div className="contact-detail"><p>E-mail</p><a href={`mailto:${data.settings.email}`}>{data.settings.email}</a></div>}{data.settings.phone&&<div className="contact-detail"><p>Telefone</p><a href={`tel:${data.settings.phone}`}>{data.settings.phone}</a></div>}{data.settings.address&&<div className="contact-detail"><p>Onde estamos</p><span>{data.settings.address}</span></div>}{!data.settings.email&&!data.settings.phone&&<div className="contact-detail"><p>Contactos oficiais</p><span>Os contactos serão disponibilizados após confirmação institucional.</span></div>}<div className="contact-detail"><p>Já tem uma conta de artista?</p><Link className="text-link" href="/entrar">Entrar na área do artista<ArrowUpRight size={17}/></Link></div></div><ContactForm/></section>:
 section==='galeria'?<section className="container section"><div className="gallery-grid">{data.galleries.map(g=><Link href={`/galeria/${g.slug}`} key={g.id}>{g.image_url&&<img src={safeHref(g.image_url)} alt={g.title} width="700" height="500" loading="lazy"/>}<h3>{g.title}</h3><p>{g.description}</p></Link>)}</div>{!data.galleries.length&&<EmptyState/>}</section>:
 section==='privacidade'?<Privacy/>:
 page?<>{page.is_demo&&<div className="container demo-banner">Proposta editorial de demonstração. O conteúdo institucional aguarda validação pela KAYALAMI.</div>}{page.sections?.length?<PageBlocks sections={page.sections} data={data}/>:<section className="container section"><div className="cms-text"><RichText value={page.body}/></div></section>}</>:null}
 </>;
}
function Privacy(){return <article className="container cms-text section"><div className="demo-banner">Informação provisória de funcionamento da plataforma. A política institucional, os prazos de retenção e o responsável pelo tratamento devem ser validados antes da abertura ao público.</div><div className="prose"><h2>Os seus dados e a sua conta</h2><p>O registo de artista utiliza o seu e-mail e uma palavra-passe para criar uma conta segura. O seu perfil começa como rascunho. A apresentação pública depende do consentimento indicado no perfil e da revisão pela equipa autorizada.</p><h2>Mensagens de contacto</h2><p>O nome, o e-mail, o assunto e a mensagem são guardados para permitir uma resposta. A mensagem fica acessível apenas à equipa autorizada. Não envie documentos de identificação ou outros dados sensíveis através deste formulário.</p><h2>Fotografias e obras</h2><p>Carregue apenas conteúdos que tem autorização para partilhar. Os carregamentos do artista são privados até à revisão. Pode solicitar a correcção ou remoção de conteúdos através do formulário de contacto.</p><h2>Sessões e cookies</h2><p>A plataforma utiliza cookies necessários à autenticação e à manutenção da sessão. Não foram integrados serviços de publicidade ou de análise de comportamento.</p><h2>Direitos e pedidos</h2><p>Para corrigir informações, retirar a autorização de publicação ou solicitar a remoção de dados, <Link href="/contactos">contacte a associação</Link>. A validação legal e institucional desta informação está pendente.</p></div></article>;}
