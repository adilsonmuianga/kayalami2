import { getIdentity } from '@/lib/auth';
import { ArtistMemberships } from '@/components/admin/artist-memberships';
import { hasPermission } from '@/server/resources';

export const metadata = {
  title: 'Inscrições de Membros Musicais | KAYALAMI Admin',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function ArtistMembershipsPage() {
  const identity = await getIdentity();
  if (!identity || !hasPermission(identity.roles, 'content.edit')) {
    return (
      <div className="adm-panel">
        <p>Não tem permissão para aceder à gestão de inscrições de membros.</p>
      </div>
    );
  }
  return <ArtistMemberships roles={identity.roles} />;
}
