import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
export default function NotFound(){return <main className="error-screen"><p className="eyebrow" style={{justifyContent:'center'}}>404 · UM CAMINHO DIFERENTE</p><h1>Esta página saiu de cena.</h1><p>O endereço pode ter mudado ou o conteúdo ainda não está publicado. Há muito mais para descobrir.</p><Link className="button button-primary" href="/">Voltar ao início<ArrowUpRight size={18}/></Link></main>;}
