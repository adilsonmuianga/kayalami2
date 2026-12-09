"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CircleUserRound,
  ClipboardCheck,
  Disc,
  FileText,
  Grid2X2,
  House,
  LogOut,
  Mail,
  Mic2,
  Music,
  Wallet,
} from "lucide-react";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { LogoutConfirmModal } from "@/components/common/logout-confirm-modal";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { useLanguage } from "@/components/i18n/language-context";
import "./artist.css";

interface ArtistShellProps {
  children: React.ReactNode;
  name: string;
  email: string;
  isStaff: boolean;
  isComplete?: boolean;
  memberType?: "writer" | "publisher";
}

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
  const [logoutOpen, setLogoutOpen] = useState(false);
  const { t, language } = useLanguage();
  const isEn = language === 'en';

  useEffect(() => {
    if (
      !isComplete &&
      pathname !== "/artista" &&
      pathname !== "/artista/completar-perfil" &&
      pathname !== "/artista/declaracoes"
    ) {
      router.replace("/artista");
    }
  }, [isComplete, pathname, router]);

  const navLinks = isComplete
    ? [
        { href: "/artista", label: t('artist.nav.home', 'O meu espaço'), icon: House },
        { href: "/artista/obras", label: t('artist.nav.works', 'Obras Musicais'), icon: Disc },
        { href: "/artista/concertos", label: t('artist.nav.concerts', 'Concertos & Setlists'), icon: Mic2 },
        { href: "/artista/royalties", label: t('artist.nav.royalties', 'Direitos & Royalties'), icon: Wallet },
        { href: "/artista/perfil", label: t('artist.nav.profile', 'Perfil artístico'), icon: CircleUserRound },
        { href: "/artista/portfolio", label: t('artist.nav.portfolio', 'O meu portefólio'), icon: Grid2X2 },
        { href: "/artista/pedidos", label: t('artist.nav.inbox', 'Propostas e Mensagens'), icon: Mail },
        { href: "/artista/declaracoes", label: t('artist.nav.statements', 'Extratos & Certificados'), icon: FileText },
        { href: "/artista/completar-perfil", label: t('artist.nav.membership', 'Ficha de Inscrição'), icon: ClipboardCheck },
      ]
    : [
        { href: "/artista", label: t('artist.nav.membership', 'Ficha de Inscrição'), icon: ClipboardCheck },
      ];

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
          <Music size={18} /> {t('artist.portalKind', 'PORTAL DO ARTISTA MUSICAL')}
        </div>

        <nav aria-label="Menu do artista">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="ka-sidebar-bottom">
          <Link href="/">
            {t('artist.visitWebsite', 'Visitar o website')} <ArrowUpRight size={16} />
          </Link>
          <button type="button" onClick={() => setLogoutOpen(true)}>
            <LogOut size={18} /> {t('artist.logout', 'Terminar sessão')}
          </button>
        </div>

        <div className="ka-portal-user">
          <span>{name.charAt(0).toUpperCase()}</span>
          <div>
            <strong>{name}</strong>
            <small>
              {memberType === "publisher" ? (isEn ? "Publisher" : "Editor (Publisher)") : (isEn ? "Composer / Writer" : "Compositor (Writer)")}
              {!isComplete && (isEn ? " · Registration pending" : " · Inscrição pendente")}
            </small>
          </div>
        </div>
      </aside>

      <div className="ka-portal-main">
        <header className="ka-portal-top">
          <span>
            {isComplete ? t('artist.topGreeting', 'O teu lugar na comunidade musical.') : t('artist.topPending', 'Completar Inscrição Oficial de Membro')}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <LanguageToggle />
            <NotificationCenter />
            <span className="ka-portal-verified">
              <span /> {isComplete ? t('artist.verifiedBadge', 'Membro Registado') : t('artist.pendingBadge', 'Aguardando Inscrição')}
            </span>
          </div>
        </header>

        <main id="main-content" className="ka-portal-content">
          {children}
        </main>

        <footer className="ka-portal-footer">
          <span>{t('artist.footerOrg', 'KAYALAMI · Associação de Artistas de Moçambique')}</span>
          <Link href="/privacidade">{t('artist.footerPrivacy', 'Privacidade e dados')}</Link>
        </footer>
      </div>

      <LogoutConfirmModal
        open={logoutOpen}
        onCancel={() => setLogoutOpen(false)}
        actionUrl="/auth/signout"
        portalLabel={isEn ? "the Artist Portal" : "Portal do Artista"}
        accountLabel={name}
      />
    </div>
  );
}
