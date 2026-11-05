'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/i18n/language-context';

export function PrivacyContent() {
  const { language } = useLanguage();

  if (language === 'en') {
    return (
      <article className="container cms-text section">
        <div className="demo-banner">
          Provisional platform operational notice. Institutional policy, retention timelines, and data controller identity are to be validated prior to public launch.
        </div>
        <div className="prose">
          <h2>Your Data and Your Account</h2>
          <p>
            Artist registration uses your email and password to create a secure account. Your profile begins as a draft. Public display depends on explicit profile consent and editorial review by the authorized team.
          </p>
          <h2>Contact Messages</h2>
          <p>
            Your name, email address, subject, and message are stored to facilitate responses. Messages are accessible exclusively to authorized association personnel. Do not submit identity credentials or sensitive data through this contact form.
          </p>
          <h2>Photographs and Artworks</h2>
          <p>
            Upload only content you hold rights and permissions to share. Artist uploads remain private until verified. You may request corrections or removal of your portfolio items at any time via the contact form.
          </p>
          <h2>Sessions and Cookies</h2>
          <p>
            This platform uses essential cookies necessary for authentication and session preservation. No third-party behavioral analytics or commercial advertising trackers are deployed.
          </p>
          <h2>Your Rights and Inquiries</h2>
          <p>
            To update information, withdraw publication consent, or request data deletion, please <Link href="/contactos">contact the association</Link>.
          </p>
        </div>
      </article>
    );
  }

  return (
    <article className="container cms-text section">
      <div className="demo-banner">
        Informação provisória de funcionamento da plataforma. A política institucional, os prazos de retenção e o responsável pelo tratamento devem ser validados antes da abertura ao público.
      </div>
      <div className="prose">
        <h2>Os seus dados e a sua conta</h2>
        <p>
          O registo de artista utiliza o seu e-mail e uma palavra-passe para criar uma conta segura. O seu perfil começa como rascunho. A apresentação pública depende do consentimento indicado no perfil e da revisão pela equipa autorizada.
        </p>
        <h2>Mensagens de contacto</h2>
        <p>
          O nome, o e-mail, o assunto e a mensagem são guardados para permitir uma resposta. A mensagem fica acessível apenas à equipa autorizada. Não envie documentos de identificação ou outros dados sensíveis através deste formulário.
        </p>
        <h2>Fotografias e obras</h2>
        <p>
          Carregue apenas conteúdos que tem autorização para partilhar. Os carregamentos do artista são privados até à revisão. Pode solicitar a correcção ou remoção de conteúdos através do formulário de contacto.
        </p>
        <h2>Sessões e cookies</h2>
        <p>
          A plataforma utiliza cookies necessários à autenticação e à manutenção da sessão. Não foram integrados serviços de publicidade ou de análise de comportamento.
        </p>
        <h2>Direitos e pedidos</h2>
        <p>
          Para corrigir informações, retirar a autorização de publicação ou solicitar a remoção de dados,{' '}
          <Link href="/contactos">contacte a associação</Link>. A validação legal e institucional desta informação está pendente.
        </p>
      </div>
    </article>
  );
}
