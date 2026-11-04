"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, CircleUserRound, FileText, Grid2X2, House, LogOut, Mail, Palette } from "lucide-react";
import { NotificationCenter } from "@/components/notifications/notification-center";
import "./artist.css";

const links = [
  { href: "/artista", label: "O meu espaço", icon: House },
  { href: "/artista/perfil", label: "Perfil artístico", icon: CircleUserRound },
  { href: "/artista/portfolio", label: "O meu portefólio", icon: Grid2X2 },
  { href: "/artista/pedidos", label: "Propostas e Mensagens", icon: Mail },
  { href: "/artista/declaracoes", label: "Extratos & Certificados", icon: FileText },
];
export function ArtistShell({ children, name, email, isStaff }: { children: React.ReactNode; name: string; email: string; isStaff: boolean }) {
  const pathname = usePathname();
  return <div className="ka-portal"><aside className="ka-portal-sidebar"><Link className="ka-portal-brand" href="/" aria-label="KAYALAMI — início"><img src="/images/kayalami-logo.jpeg" alt="KAYALAMI — Associação de Artistas de Moçambique" width={218} height={80}/></Link><div className="ka-portal-kind"><Palette size={18}/> PORTAL DO ARTISTA</div><nav aria-label="Menu do artista">{links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}><Icon size={19}/>{label}</Link>)}</nav><div className="ka-sidebar-bottom">{isStaff && <Link href="/admin">Administração <ArrowUpRight size={16}/></Link>}<Link href="/">Visitar o website <ArrowUpRight size={16}/></Link><form method="post" action="/auth/signout"><button><LogOut size={18}/> Terminar sessão</button></form></div><div className="ka-portal-user"><span>{name.charAt(0).toUpperCase()}</span><div><strong>{name}</strong><small>{email}</small></div></div></aside><div className="ka-portal-main"><header className="ka-portal-top"><span>O teu lugar na comunidade.</span><div style={{ display: 'flex', alignItems: 'center', gap: 14 }}><NotificationCenter /><span className="ka-portal-verified"><span/> Sessão segura</span></div></header><main id="main-content" className="ka-portal-content">{children}</main><footer className="ka-portal-footer"><span>KAYALAMI · Associação de Artistas de Moçambique</span><Link href="/privacidade">Privacidade e dados</Link></footer></div></div>;
}
