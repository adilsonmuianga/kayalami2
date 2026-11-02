import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Fingerprint, ShieldCheck } from "lucide-react";
import "./auth.css";

export function AuthShell({ children, title, intro, admin = false }: { children: React.ReactNode; title: string; intro: string; admin?: boolean }) {
  return <main className="ka-auth">
    <section className="ka-auth-story" aria-label="KAYALAMI, a arte que nos une">
      <Link className="ka-auth-brand" href="/" aria-label="KAYALAMI — início"><img src="/images/kayalami-logo-light.png" alt="KAYALAMI — Associação de Artistas de Moçambique" width={272} height={100}/></Link>
      <div className="ka-art-ring" aria-hidden="true"/>
      <div className="ka-auth-art" aria-hidden="true"><span className="ka-art-ring"/><span className="ka-art-dot"/><span className="ka-art-stem"/><span className="ka-art-line"/></div>
      <div className="ka-auth-story-copy"><span className="ka-eyebrow">A ARTE QUE NOS UNE</span><h1>O teu talento.<br/>A nossa <em>comunidade.</em></h1><p>Um espaço para a tua expressão, as tuas obras e as ligações que fazem a cultura acontecer.</p><Link href="/artistas">Conhece a comunidade <ArrowUpRight size={18}/></Link></div>
      <span className="ka-auth-caption">DE MOÇAMBIQUE. COM ARTE. PARA TODOS.</span>
    </section>
    <section className="ka-auth-panel">
      <Link className="ka-auth-mobile-brand" href="/" aria-label="KAYALAMI — início"><img src="/images/kayalami-logo-transparent.png" alt="KAYALAMI — Associação de Artistas de Moçambique" width={190} height={70}/></Link>
      <Link href="/" className="ka-back"><ArrowLeft size={16}/> Voltar ao website</Link>
      <div className="ka-auth-content"><div className="ka-auth-symbol">{admin ? <ShieldCheck size={26}/> : <Fingerprint size={28}/>}</div><span className="ka-eyebrow">{admin ? "ACESSO À EQUIPA" : "PORTAL DO ARTISTA"}</span><h2>{title}</h2><p className="ka-auth-intro">{intro}</p>{children}</div>
      <footer className="ka-auth-footer"><span>© {new Date().getFullYear()} KAYALAMI</span><Link href="/privacidade">Privacidade</Link></footer>
    </section>
  </main>;
}
