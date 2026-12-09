import { getIdentity } from '@/lib/auth';
import { InboxManager, type CollaborationInquiry } from '@/components/artist/inbox-manager';
import { getServerLanguage } from '@/lib/i18n-server';
import Link from 'next/link';

export const metadata = { title: 'Propostas de Colaboração' };

export default async function ArtistInquiriesPage() {
  const identity = await getIdentity();
  if (!identity) return null;
  const isEn = (await getServerLanguage()) === 'en';

  const { data: artist } = await identity.supabase
    .from('artists')
    .select('id, name')
    .eq('owner_id', identity.user.id)
    .maybeSingle();

  if (!artist) {
    return (
      <div className="ka-portal-card" style={{ padding: 32, textAlign: 'center' }}>
        <h2>Perfil Artístico Não Encontrado</h2>
        <p style={{ margin: '12px 0 24px', color: '#697d73' }}>
          Para receber propostas de colaboração, primeiro crie e publique o seu perfil de artista.
        </p>
        <Link href="/artista/perfil" className="button button-primary">
          Criar o meu Perfil
        </Link>
      </div>
    );
  }

  const { data: inquiries } = await identity.supabase
    .from('contact_submissions')
    .select('id, name, email, subject, message, status, created_at')
    .eq('artist_id', artist.id)
    .order('created_at', { ascending: false });

  return (
    <>
      <div className="ka-portal-heading">
        <div>
          <span className="ka-eyebrow">{isEn ? 'MESSAGES & INVITES' : 'MENSAGENS & CONVITES'}</span>
          <h1>{isEn ? 'Collaboration Proposals' : 'Propostas de Colaboração'}</h1>
          <p>
            {isEn
              ? 'Messages sent by promoters, institutions, and audiences interested in your work.'
              : 'Mensagens enviadas por promotores, instituições e público interessado no seu trabalho.'}
          </p>
        </div>
      </div>

      <InboxManager inquiries={(inquiries || []) as CollaborationInquiry[]} />
    </>
  );
}
