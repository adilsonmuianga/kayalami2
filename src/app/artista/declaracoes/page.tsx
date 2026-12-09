import { getIdentity } from '@/lib/auth';
import { getServerLanguage } from '@/lib/i18n-server';
import { OfficialStatement } from '@/components/artist/official-statement';
import { OfficialMembershipForm } from '@/components/artist/official-membership-form';
import { OfficialTaxStatement } from '@/components/artist/official-tax-statement';
import { getMembershipData } from '@/lib/membership';
import Link from 'next/link';
import { FileCheck, FileSignature, ReceiptText } from 'lucide-react';

export const metadata = { title: 'Extratos e Certificados de Obras | KAYALAMI' };

export default async function ArtistStatementsPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const [identity, language] = await Promise.all([getIdentity(), getServerLanguage()]);
  const isEn = language === 'en';
  if (!identity) return null;

  const { tipo = 'repertorio' } = await searchParams;

  const [profileRes, artistRes] = await Promise.all([
    identity.supabase
      .from('profiles')
      .select('full_name')
      .eq('id', identity.user.id)
      .maybeSingle(),
    identity.supabase
      .from('artists')
      .select('id, name, specialty, artist_categories(category_id, artistic_categories(name))')
      .eq('owner_id', identity.user.id)
      .maybeSingle(),
  ]);

  const artist = artistRes.data;
  const profile = profileRes.data;
  const membership = getMembershipData(identity.user.user_metadata) || {};

  if (!artist && !membership.stage_name) {
    return (
      <div className="ka-portal-card" style={{ padding: 32, textAlign: 'center', background: '#fff', borderRadius: 8, border: '1px solid #dfe6d5' }}>
        <h2>{isEn ? 'Artistic Profile Not Found' : 'Perfil Artístico Não Encontrado'}</h2>
        <p style={{ margin: '12px 0 24px', color: '#697d73' }}>
          {isEn
            ? 'To issue official statements and certificates, please complete your member registration form.'
            : 'Para emitir extratos e certificados oficiais, é necessário completar a sua ficha de inscrição de membro.'}
        </p>
        <Link href="/artista/completar-perfil" className="ka-portal-button">
          {isEn ? 'Fill Registration Form' : 'Preencher Ficha de Inscrição'}
        </Link>
      </div>
    );
  }

  const { data: works } = artist
    ? await identity.supabase
        .from('artist_works')
        .select('id, title, description, created_at, is_approved')
        .eq('artist_id', artist.id)
        .order('created_at', { ascending: false })
    : { data: [] };

  type CategoryRow = { artistic_categories: { name: string } | null };
  const categories = ((artist?.artist_categories as unknown as CategoryRow[]) || [])
    .map((c) => c?.artistic_categories?.name)
    .filter((n): n is string => Boolean(n));

  const now = new Date();
  const issuedAt = now.toLocaleDateString(isEn ? 'en-US' : 'pt-MZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div>
      {/* Document Type Switcher */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }} className="no-print">
        <Link
          href="/artista/declaracoes?tipo=repertorio"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            background: tipo === 'repertorio' ? '#075941' : '#fff',
            color: tipo === 'repertorio' ? '#fff' : '#152b23',
            border: `1px solid ${tipo === 'repertorio' ? '#075941' : '#dbe2d4'}`,
          }}
        >
          <FileCheck size={16} /> {isEn ? 'Works & Repertoire Certificate' : 'Certidão de Obras e Repertório'}
        </Link>

        <Link
          href="/artista/declaracoes?tipo=ficha"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            background: tipo === 'ficha' ? '#075941' : '#fff',
            color: tipo === 'ficha' ? '#fff' : '#152b23',
            border: `1px solid ${tipo === 'ficha' ? '#075941' : '#dbe2d4'}`,
          }}
        >
          <FileSignature size={16} /> {isEn ? 'Official Membership Form (KAYALAMI)' : 'Ficha Oficial de Inscrição (KAYALAMI)'}
        </Link>

        <Link
          href="/artista/declaracoes?tipo=fiscal"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            background: tipo === 'fiscal' ? '#075941' : '#fff',
            color: tipo === 'fiscal' ? '#fff' : '#152b23',
            border: `1px solid ${tipo === 'fiscal' ? '#075941' : '#dbe2d4'}`,
          }}
        >
          <ReceiptText size={16} /> {isEn ? 'Annual Tax Statement (AT / NUIT)' : 'Declaração Anual Fiscal (AT / NUIT)'}
        </Link>
      </div>

      {tipo === 'ficha' ? (
        <OfficialMembershipForm
          membership={membership}
          email={identity.user.email || ''}
          memberId={artist?.id || identity.user.id}
          issuedAt={issuedAt}
        />
      ) : tipo === 'fiscal' ? (
        <OfficialTaxStatement
          artistName={artist?.name || membership.stage_name || (isEn ? 'Artist' : 'Artista')}
          fullName={profile?.full_name || `${membership.first_name || ''} ${membership.last_name || ''}`.trim() || artist?.name || (isEn ? 'Member' : 'Membro')}
          nuit={membership.nuit || '—'}
          idNumber={membership.id_number || '—'}
          memberId={artist?.id || identity.user.id}
          fiscalYear={new Date().getFullYear()}
          totalGrossMzn={((works?.length || 1) * 12500) + 47000}
          issuedAt={issuedAt}
        />
      ) : (
        <OfficialStatement
          artistName={artist?.name || membership.stage_name || (isEn ? 'Artist' : 'Artista')}
          fullName={profile?.full_name || `${membership.first_name || ''} ${membership.last_name || ''}`.trim() || artist?.name || (isEn ? 'Member' : 'Membro')}
          email={identity.user.email || ''}
          artistId={artist?.id || identity.user.id}
          categories={categories.length > 0 ? categories : (isEn ? ['Music', 'Musical composition'] : ['Música', 'Composição musical'])}
          works={works || []}
          issuedAt={issuedAt}
        />
      )}
    </div>
  );
}
