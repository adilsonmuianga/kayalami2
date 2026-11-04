import { getIdentity } from '@/lib/auth';
import { OfficialStatement } from '@/components/artist/official-statement';
import Link from 'next/link';

export const metadata = { title: 'Extratos e Certificados de Obras' };

export default async function ArtistStatementsPage() {
  const identity = await getIdentity();
  if (!identity) return null;

  const { data: profile } = await identity.supabase
    .from('profiles')
    .select('full_name')
    .eq('id', identity.user.id)
    .maybeSingle();

  const { data: artist } = await identity.supabase
    .from('artists')
    .select('id, name, specialty, artist_categories(category_id, artistic_categories(name))')
    .eq('owner_id', identity.user.id)
    .maybeSingle();

  if (!artist) {
    return (
      <div className="ka-portal-card" style={{ padding: 32, textAlign: 'center' }}>
        <h2>Perfil Artístico Não Encontrado</h2>
        <p style={{ margin: '12px 0 24px', color: '#697d73' }}>
          Para emitir extratos e certificados oficiais, é necessário completar e publicar o seu perfil de artista.
        </p>
        <Link href="/artista/perfil" className="button button-primary">
          Criar o meu Perfil
        </Link>
      </div>
    );
  }

  const { data: works } = await identity.supabase
    .from('artist_works')
    .select('id, title, description, created_at, is_approved')
    .eq('artist_id', artist.id)
    .order('created_at', { ascending: false });

  // Extract category names
  type CategoryRow = { artistic_categories: { name: string } | null };
  const categories = ((artist.artist_categories as unknown as CategoryRow[]) || [])
    .map((c) => c?.artistic_categories?.name)
    .filter((n): n is string => Boolean(n));

  const now = new Date();
  const issuedAt = now.toLocaleDateString('pt-MZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <OfficialStatement
      artistName={artist.name}
      fullName={profile?.full_name || artist.name}
      email={identity.user.email || ''}
      artistId={artist.id}
      categories={categories}
      works={works || []}
      issuedAt={issuedAt}
    />
  );
}
