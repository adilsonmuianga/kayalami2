"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CircleUserRound,
  ClipboardCheck,
  FileText,
  Grid2X2,
  House,
  Lock,
  LogOut,
  Mail,
  Music,
} from "lucide-react";
import { NotificationCenter } from "@/components/notifications/notification-center";
import "./artist.css";

interface ArtistShellProps {
  children: React.ReactNode;
  name: string;
  email: string;
  isStaff: boolean;
  isComplete?: boolean;
  memberType?: "writer" | "publisher";
}

const baseLinks = [
  { href: "/artista/completar-perfil", label: "Ficha de Inscrição", icon: ClipboardCheck },
  { href: "/artista", label: "O meu espaço", icon: House },
  { href: "/artista/perfil", label: "Perfil artístico", icon: CircleUserRound },
  { href: "/artista/portfolio", label: "O meu portefólio", icon: Grid2X2 },
  { href: "/artista/pedidos", label: "Propostas e Mensagens", icon: Mail },
  { href: "/artista/declaracoes", label: "Extratos & Certificados", icon: FileText },
];

export function ArtistShell({
  children,
  name,
  email,
  isStaff,
  isComplete = true,
  memberType = "writer",
}: ArtistShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isComplete && pathname !== "/artista/completar-perfil") {
      router.replace("/artista/completar-perfil");
    }
  }, [isComplete, pathname, router]);

  return (
    <div className="ka-portal">
      <aside className="ka-portal-sidebar">
        <Link className="ka-portal-brand" href="/" aria-label="KAYALAMI — início">
          <img
            src="/images/kayalami-logo.jpeg"
            alt="KAYALAMI — Associação de Artistas de Moçambique"
            width={218}
            height={80}
          />
        </Link>
        <div className="ka-portal-kind">
          <Music size={18} /> PORTAL DO ARTISTA MUSICAL
        </div>

        <nav aria-label="Menu do artista">
          {baseLinks.map(({ href, label, icon: Icon }) => {
            const isLocked = !isComplete && href !== "/artista/completar-perfil";
            if (isLocked) {
              return (
                <span
                  key={href}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "14px 12px",
                    color: "#9ca897",
                    cursor: "not-allowed",
                    borderRadius: "5px",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                  title="Bloqueado até submissão da Ficha de Inscrição"
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 11 }}>
                    <Icon size={19} opacity={0.6} />
                    {label}
                  </span>
                  <Lock size={14} opacity={0.7} />
                </span>
              );
            }

            return (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                style={href === "/artista/completar-perfil" && !isComplete ? { background: "#e8f2e5", color: "#075941", fontWeight: 700 } : undefined}
              >
                <Icon size={19} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ka-sidebar-bottom">
          {isStaff && (
            <Link href="/admin">
              Administração <ArrowUpRight size={16} />
            </Link>
          )}
          <Link href="/">
            Visitar o website <ArrowUpRight size={16} />
          </Link>
          <form method="post" action="/auth/signout">
            <button>
              <LogOut size={18} /> Terminar sessão
            </button>
          </form>
        </div>

        <div className="ka-portal-user">
          <span>{name.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{name}</strong>
            <small>
              {memberType === "publisher" ? "Editor (Publisher)" : "Compositor (Writer)"}
              {!isComplete && " · Inscrição pendente"}
            </small>
          </div>
        </div>
      </aside>

      <div className="ka-portal-main">
        <header className="ka-portal-top">
          <span>
            {isComplete ? "O teu lugar na comunidade musical." : "Completar Inscrição Oficial de Membro"}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <NotificationCenter />
            <span className="ka-portal-verified">
              <span /> {isComplete ? "Membro Registado" : "Aguardando Inscrição"}
            </span>
          </div>
        </header>

        <main id="main-content" className="ka-portal-content">
          {children}
        </main>

        <footer className="ka-portal-footer">
          <span>KAYALAMI · Associação de Artistas de Moçambique</span>
          <Link href="/privacidade">Privacidade e dados</Link>
        </footer>
      </div>
    </div>
  );
}
