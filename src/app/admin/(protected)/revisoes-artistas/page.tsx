import {getIdentity} from '@/lib/auth';
import {ArtistReviews} from '@/components/admin/artist-reviews';
import {hasPermission} from '@/server/resources';
export default async function ArtistReviewsPage(){
  const identity=await getIdentity();
  if(!identity||!hasPermission(identity.roles,'content.edit'))return <p>Não tem permissão para rever perfis.</p>;
  return <ArtistReviews roles={identity.roles}/>;
}
