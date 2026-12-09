'use client';

import { useId, useState } from 'react';
import { useLanguage } from '@/components/i18n/language-context';
import { mediaReference, referencedMediaId } from '@/lib/media-reference';
import './image-source-field.css';

type Props = {
  label: string; value: string; onChange: (value: string) => void;
  disabled?: boolean; artist?: boolean; altText?: string;
  onBusyChange?: (busy: boolean) => void; previewLinks?: boolean; linkLabel?: string;
};
export function ImageSourceField({ label, value, onChange, disabled = false, artist = false, altText, onBusyChange, previewLinks = true, linkLabel }: Props) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const resolvedLinkLabel = linkLabel ?? (isEn ? 'Image link' : 'Link da imagem');
  const id = useId();
  const [selection, setSelection] = useState<'upload' | 'link' | null>(null);
  const [busy, setBusy] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const source = selection ?? (value && !referencedMediaId(value) ? 'link' : 'upload');
  let preview = '';
  if (/^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) preview = value;
  else { try { const url = new URL(value); if (url.protocol === 'https:' && !url.username && !url.password) preview = value; } catch { /* Wait for a complete image URL. */ } }
  function choose(next: 'upload' | 'link') {
    if (next === source) return;
    setSelection(next); onChange(''); setError('');
  }
  async function upload(file?: File) {
    if (!file) return;
    setError('');
    if (!file.size || file.size > 4 * 1024 * 1024) { setError(isEn ? 'Choose an image up to 4 MB.' : 'Escolhe uma imagem até 4 MB.'); return; }
    setBusy(true); onBusyChange?.(true);
    try {
      const body = new FormData(); body.set('file', file);
      body.set('alt_text', description.trim() || altText || label);
      if (!artist) body.set('is_public', 'true');
      const response = await fetch(artist ? '/api/artist/upload' : '/api/admin/media', { method: 'POST', body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || (isEn ? 'Could not upload the image.' : 'Não foi possível carregar a imagem.'));
      const assetId = artist ? result.id : result.data?.id;
      onChange(mediaReference(assetId));
    } catch (reason) { setError(reason instanceof Error ? reason.message : (isEn ? 'Connection failed. Please try again.' : 'A ligação falhou. Volta a tentar.')); }
    finally { setBusy(false); onBusyChange?.(false); }
  }
  return <fieldset className="image-source-field" disabled={disabled || busy} aria-busy={busy}>
    <legend>{label}</legend>
    <div className="image-source-choices">
      <label><input type="radio" name={`${id}-source`} checked={source === 'upload'} onChange={() => choose('upload')} />{isEn ? 'Upload file' : 'Carregar ficheiro'}</label>
      <label><input type="radio" name={`${id}-source`} checked={source === 'link'} onChange={() => choose('link')} />{isEn ? 'Paste link' : 'Colocar link'}</label>
    </div>
    {source === 'upload' ? <div className="image-source-inputs">
      <p>{artist ? (isEn ? 'The image remains private until approved by the team.' : 'A imagem fica privada até à aprovação pela equipa.') : (isEn ? 'The image becomes publicly available after upload.' : 'A imagem fica disponível publicamente após o carregamento.')} {isEn ? 'Up to 4 MB.' : 'Até 4 MB.'}</p>
      <label htmlFor={`${id}-description`}>{isEn ? 'Image description' : 'Descrição da imagem'}<input id={`${id}-description`} value={description} placeholder={altText || label} onChange={event => setDescription(event.target.value)} /></label>
      <label htmlFor={`${id}-file`}>{isEn ? 'Image file' : 'Ficheiro de imagem'}<input id={`${id}-file`} type="file" accept={artist ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,image/avif'} onChange={event => { void upload(event.target.files?.[0]); event.target.value = ''; }} /></label>
      {busy && <p role="status">{isEn ? 'Uploading image…' : 'A carregar imagem…'}</p>}
      {!busy && value && <p role="status">{isEn ? 'Image uploaded.' : 'Imagem carregada.'}</p>}
    </div> : <label className="image-source-link" htmlFor={`${id}-link`}>{resolvedLinkLabel}<input id={`${id}-link`} type="url" value={value} placeholder="https://…" onChange={event => { setError(''); onChange(event.target.value); }} /></label>}
    {preview && (source === 'upload' || previewLinks) && <img className="image-source-preview" src={preview} alt={altText || label} width={240} height={150} />}
    {value && <button className="image-source-clear" type="button" onClick={() => { onChange(''); setError(''); }}>{isEn ? 'Remove image' : 'Remover imagem'}</button>}
    {error && <p className="image-source-error" role="alert">{error}</p>}
  </fieldset>;
}

export const isImageField = (key: string) => ['image_url', 'cover_url', 'logo_url', 'alternate_logo_url', 'favicon_url', 'default_image_url'].includes(key);
