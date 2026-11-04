export function mfaQrSource(value: string): string {
  // supabase-js prefixes the SVG with a data URI; do not encode that prefix
  // as part of the SVG document. Also accept raw SVG from compatible clients.
  const prefix = /^data:image\/svg\+xml(?:;(?:charset=)?utf-8)?,/i;
  let svg = value.replace(prefix, '');
  if (prefix.test(value) && !svg.trimStart().startsWith('<')) {
    try { svg = decodeURIComponent(svg); } catch { return ''; }
  }
  if (!/^<svg(?:\s|>)/i.test(svg.trimStart())) return '';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
