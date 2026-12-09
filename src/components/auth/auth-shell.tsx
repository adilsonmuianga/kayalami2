'use client';

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Fingerprint, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-context";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { translateCmsText } from "@/lib/i18n";
import "./auth.css";

export function AuthShell({ children, title, intro, admin = false }: { children: React.ReactNode; title: string; intro: string; admin?: boolean }) {
  const { t, language } = useLanguage();
  const isEn = language === 'en';

  return (
    <main className="ka-auth">
      <section className="ka-auth-story" aria-label={isEn ? "KAYALAMI, the art that unites us" : "KAYALAMI, a arte que nos une"}>
        <Link className="ka-auth-brand" href="/" aria-label="KAYALAMI">
          <img src="/images/kayalami-logo-light.png" alt="KAYALAMI — Associação de Artistas de Moçambique" width={272} height={100} />
        </Link>
        <div className="ka-art-ring" aria-hidden="true" />
        <div className="ka-auth-art" aria-hidden="true">
          <span className="ka-art-ring" />
          <span className="ka-art-dot" />
          <span className="ka-art-stem" />
          <span className="ka-art-line" />
        </div>
        <div className="ka-auth-story-copy">
          <span className="ka-eyebrow">{isEn ? "THE ART THAT UNITES US" : "A ARTE QUE NOS UNE"}</span>
          <h1>
            {isEn ? (
              <>Your talent.<br />Our <em>community.</em></>
            ) : (
              <>O teu talento.<br />A nossa <em>comunidade.</em></>
            )}
          </h1>
          <p>
            {isEn
              ? "A space for your expression, your musical works, and the connections that make culture happen."
              : "Um espaço para a tua expressão, as tuas obras e as ligações que fazem a cultura acontecer."}
          </p>
          <Link href="/artistas">
            {isEn ? "Meet the community" : "Conhece a comunidade"} <ArrowUpRight size={18} />
          </Link>
        </div>
        <span className="ka-auth-caption">
          {isEn ? "FROM MOZAMBIQUE. WITH ART. FOR ALL." : "DE MOÇAMBIQUE. COM ARTE. PARA TODOS."}
        </span>
      </section>
      <section className="ka-auth-panel">
        <Link className="ka-auth-mobile-brand" href="/" aria-label="KAYALAMI">
          <img src="/images/kayalami-logo-transparent.png" alt="KAYALAMI — Associação de Artistas de Moçambique" width={190} height={70} />
        </Link>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <Link href="/" className="ka-back">
            <ArrowLeft size={16} /> {t('auth.backToWebsite', 'Voltar ao website')}
          </Link>
          <LanguageToggle />
        </div>
        <div className="ka-auth-content">
          <div className="ka-auth-symbol">{admin ? <ShieldCheck size={26} /> : <Fingerprint size={28} />}</div>
          <span className="ka-eyebrow">{admin ? t('auth.adminEyebrow', 'ACESSO À EQUIPA') : t('auth.artistEyebrow', 'PORTAL DO ARTISTA')}</span>
          <h2>{translateCmsText(title, language)}</h2>
          <p className="ka-auth-intro">{translateCmsText(intro, language)}</p>
          {children}
        </div>
        <footer className="ka-auth-footer">
          <span>© {new Date().getFullYear()} KAYALAMI</span>
          <Link href="/privacidade">{t('nav.privacy', 'Privacidade')}</Link>
        </footer>
      </section>
    </main>
  );
}
