export const reviewStateLabel: Record<string, string> = {
  draft: 'Rascunho', pending_review: 'Em revisão', changes_requested: 'Precisa de alterações', approved: 'Aprovado',
};
export type ArtistDraft = {
  id: string; artist_id: string; owner_id: string | null; name: string; biography: string;
  specialty: string; location: string; image_url: string | null; cover_url: string | null;
  public_consent: boolean; state: string; review_comment: string; updated_at: string; version: number;
};
