import { z } from 'zod';

// Stable application URLs survive signed URL expiry and storage publication.
export function mediaReference(id: string) { return `/api/media/${z.uuid().parse(id)}`; }
export function referencedMediaId(url: unknown): string | null {
  if (typeof url !== 'string' || !url.startsWith('/api/media/')) return null;
  const parsed = z.uuid().safeParse(url.slice('/api/media/'.length));
  return parsed.success ? parsed.data : null;
}
