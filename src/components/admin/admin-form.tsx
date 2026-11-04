'use client';

import { useForm, useWatch, Controller } from 'react-hook-form';
import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowDown, ArrowUp, LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { type AdminField, type AdminModule, type AdminRecord } from './config';
import { RichEditor } from './rich-editor';
import { ImageSourceField, isImageField } from '@/components/media/image-source-field';
import { mediaReference, referencedMediaId } from '@/lib/media-reference';

type FormValues = { fields: Record<string, unknown> };
type ContentItem = Record<string, Json>;
import type { Json, PageBlockType } from '@/lib/types';
import { blockFields, blockFieldLabels, normalizeBlockContent } from '@/lib/cms-blocks';

function ReferenceInput({ resource, value, onChange, id, disabled, required }: { resource: string; value: unknown; onChange: (value: string) => void; id: string; disabled: boolean; required?: boolean }) {
  const [search, setSearch] = useState('');
  const [options, setOptions] = useState<AdminRecord[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try { const response = await fetch(`/api/admin/${resource}?pageSize=100&search=${encodeURIComponent(search)}`, { signal: controller.signal, cache: 'no-store' }); const result = await response.json(); if (!response.ok) throw new Error(result.error ?? 'Não foi possível consultar as opções.'); setOptions(result.data); setError(''); } catch (error) { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Não foi possível consultar as opções.'); }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [resource, search]);
  const selected = String(value ?? '');
  return <div className="adm-reference-input"><input aria-label="Pesquisar opções" type="search" placeholder="Pesquisar por nome…" value={search} onChange={(event) => setSearch(event.target.value)} disabled={disabled} /><select id={id} value={selected} onChange={(event) => onChange(event.target.value)} disabled={disabled} aria-required={required}><option value="">Seleccione uma opção</option>{selected && !options.some((option) => option.id === selected) && <option value={selected}>Selecção actual</option>}{options.map((option) => <option key={option.id} value={option.id}>{String(option.name ?? option.title ?? option.original_name ?? option.id)}</option>)}</select>{error ? <p className="adm-field-error" role="alert">{error}</p> : <p className="adm-hint">São mostradas até 100 opções. Pesquise para encontrar um registo.</p>}</div>;
}

export function maputoInput(value: unknown) {
  if (!value || !Number.isFinite(Date.parse(String(value)))) return '';
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Maputo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(String(value))).replace(' ', 'T');
}

export function ContentBlockEditor({ value, onChange, type = 'text', disabled = false, onBusyChange }: { value: unknown; onChange: (value: Record<string, unknown>) => void; type?: PageBlockType; disabled?: boolean; onBusyChange?: (key: string, busy: boolean) => void }) {
  const content = normalizeBlockContent(type, value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, Json> : {});
  const items = Array.isArray(content.items) ? content.items as ContentItem[] : [];
  const itemLabels = type === 'faq' ? { question: 'Pergunta', answer: 'Resposta' } : type === 'statistics' ? { label: 'Descrição da estatística', value: 'Valor verificado' } : { title: 'Título', description: 'Descrição', image_url: 'Imagem', alt: 'Texto alternativo', href: 'Destino', label: 'Texto da ligação' };
  const hasItems = ['cards', 'faq', 'statistics'].includes(type);
  const hasLimit = ['artists', 'events', 'projects', 'posts', 'opportunities', 'gallery'].includes(type);
  function changeImage(key: string, next: string) { const updated = { ...content, [key]: next }; if (type === 'image' && key === 'url') delete updated.image_url; onChange(updated); }
  function changeItem(index: number, key: string, value: Json) { onChange({ ...content, items: items.map((item, i) => i === index ? { ...item, [key]: value } : item) }); }
  function moveItem(index: number, offset: number) { const next = [...items]; [next[index], next[index + offset]] = [next[index + offset], next[index]]; onChange({ ...content, items: next }); }
  return <fieldset className="adm-block-editor" disabled={disabled}>
    <legend className="adm-hint">Conteúdo do bloco</legend>
    <p className="adm-hint">As grelhas carregam conteúdos publicados. Os campos abaixo correspondem ao tipo de bloco escolhido.</p>
    <div className="adm-field-grid">{blockFields[type].map(key => (key === 'image_url' || (type === 'image' && key === 'url')) ? <ImageSourceField key={key} label={type === 'image' ? 'Imagem' : blockFieldLabels[key]} value={String(content[key] ?? '')} onChange={next => changeImage(key, next)} disabled={disabled} altText={String(content.image_alt ?? content.alt ?? content.title ?? 'Imagem')} onBusyChange={busy => onBusyChange?.(key, busy)} /> : <label className={['body', 'description'].includes(key) ? 'adm-field adm-field-wide' : 'adm-field'} key={key}><span>{blockFieldLabels[key]}</span>{['body', 'description'].includes(key) ? <textarea rows={4} value={String(content[key] ?? '')} onChange={event => onChange({ ...content, [key]: event.target.value })} /> : <input value={String(content[key] ?? '')} onChange={event => onChange({ ...content, [key]: event.target.value })} />}</label>)}
      {hasLimit && <label className="adm-field"><span>Máximo de cartões na grelha</span><input type="number" min={1} max={24} value={String(content.limit ?? 6)} onChange={event => onChange({ ...content, limit: Number(event.target.value) })} /></label>}
    </div>
    {hasItems && <><div className="adm-inline-heading"><h4>Itens do bloco</h4><button className="adm-button adm-button-small" type="button" disabled={items.length >= 24} onClick={() => onChange({ ...content, items: [...items, type === 'faq' ? { question: '', answer: '' } : type === 'statistics' ? { label: '', value: '', verified: false } : { title: '', description: '' }] })}><Plus size={16} aria-hidden="true" />Adicionar item</button></div>
      {items.map((item, index) => <div className="adm-block-item" key={index}><div className="adm-inline-heading"><strong>Item {index + 1}</strong><div className="adm-row-actions"><button className="adm-icon-button" type="button" aria-label={`Mover item ${index + 1} para cima`} disabled={index === 0} onClick={() => moveItem(index, -1)}><ArrowUp size={16} /></button><button className="adm-icon-button" type="button" aria-label={`Mover item ${index + 1} para baixo`} disabled={index === items.length - 1} onClick={() => moveItem(index, 1)}><ArrowDown size={16} /></button><button className="adm-icon-button adm-danger-text" type="button" aria-label={`Remover item ${index + 1}`} onClick={() => onChange({ ...content, items: items.filter((_, i) => i !== index) })}><Trash2 size={16} /></button></div></div><div className="adm-field-grid">{Object.entries(itemLabels).map(([key, label]) => key === 'image_url' ? <ImageSourceField key={key} label={label} value={String(item[key] ?? '')} onChange={next => changeItem(index, key, next)} disabled={disabled} altText={String(item.alt ?? item.title ?? 'Imagem')} onBusyChange={busy => onBusyChange?.(`item-${index}-${key}`, busy)} /> : <label className="adm-field" key={key}><span>{label}</span><input value={String(item[key] ?? '')} onChange={event => changeItem(index, key, event.target.value)} /></label>)}</div>{type === 'statistics' && <label className="adm-checkbox-label"><input type="checkbox" checked={item.verified === true} onChange={event => changeItem(index, 'verified', event.target.checked)} /><span>Confirmei este valor antes da publicação.</span></label>}</div>)}
    </>}
  </fieldset>;
}

export function LinksEditor({ value, onChange }: { value: unknown; onChange: (value: { label: string; url: string }[]) => void }) {
  const links = Array.isArray(value) ? value as { label: string; url: string }[] : [];
  return <div className="adm-links-editor">{links.map((link, index) => <div className="adm-link-row" key={index}><label className="adm-field"><span>Rede ou plataforma</span><input value={link.label} onChange={(event) => onChange(links.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} /></label><label className="adm-field"><span>Endereço HTTPS</span><input type="url" value={link.url} onChange={(event) => onChange(links.map((item, i) => i === index ? { ...item, url: event.target.value } : item))} /></label><button type="button" className="adm-icon-button adm-danger-text" aria-label={`Remover ligação ${index + 1}`} onClick={() => onChange(links.filter((_, i) => i !== index))}><Trash2 size={17} /></button></div>)}<button className="adm-button adm-button-small" type="button" onClick={() => onChange([...links, { label: '', url: '' }])}><Plus size={16} aria-hidden="true" />Adicionar ligação</button></div>;
}

function formSchema(fields: AdminField[]) {
  return z.object({ fields: z.record(z.string(), z.unknown()) }).superRefine(({ fields: values }, ctx) => {
    for (const field of fields) {
      const value = values[field.key];
      const text = typeof value === 'string' ? value.trim() : '';
      const issue = (message: string) => ctx.addIssue({ code: 'custom', path: ['fields', field.key], message });
      if (field.required && !text && typeof value !== 'number') issue('Preencha este campo.');
      if (text.length > 100000) issue('O conteúdo excede o limite de 100 000 caracteres.');
      if (field.key === 'slug' && text && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(text)) issue('Use letras minúsculas, números e hífen, sem espaços.');
      if (field.type === 'url' && text && !/^https?:\/\/[^\s]+$/i.test(text) && !/^\/[^/\s]/.test(text)) issue('Introduza um endereço HTTP(S) ou um caminho interno.');
      if (field.type === 'email' && text && !z.email().safeParse(text).success) issue('Introduza um e-mail válido.');
      if (field.type === 'datetime' && text && !Number.isFinite(Date.parse(`${text}+02:00`))) issue('Introduza uma data e hora válidas.');
      if (field.type === 'number' && value !== '' && value !== undefined && !Number.isFinite(Number(value))) issue('Introduza um número válido.');
    }
  });
}

export function RecordForm({ config, record, defaults = {}, saving, error, onSubmit, onCancel }: { config: AdminModule; record: AdminRecord | null; defaults?: Record<string, unknown>; saving: boolean; error: string; onSubmit: (values: Record<string, unknown>) => Promise<void>; onCancel: () => void }) {
  const initial = Object.fromEntries(config.fields.map((field) => {
    const value = config.resource === 'artist_works' && field.key === 'external_url' && record?.media_asset_id ? mediaReference(String(record.media_asset_id)) : record?.[field.key] ?? defaults[field.key];
    return [field.key, field.type === 'datetime' ? maputoInput(value) : value ?? (field.type === 'checkbox' ? field.key === 'is_active' : field.type === 'number' ? 0 : field.type === 'block' ? {} : field.type === 'select' ? field.options?.[0]?.value ?? '' : '')];
  }));
  const { register, control, handleSubmit, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(formSchema(config.fields)), defaultValues: { fields: initial } });
  const [imageUploads, setImageUploads] = useState<Record<string, boolean>>({});
  const anyUploads = Object.values(imageUploads).some(Boolean);
  const imageBusy = (key: string, busy: boolean) => setImageUploads(current => ({ ...current, [key]: busy }));
  const selectedBlockType = useWatch({ control, name: 'fields.type' });
  return <form className="adm-record-form" onSubmit={handleSubmit(async ({ fields }) => {
    if (anyUploads) return;
    const values = Object.fromEntries(config.fields.map((field) => {
      const value = fields[field.key];
      return [field.key, field.type === 'number' ? Number(value || 0) : field.type === 'datetime' ? value ? new Date(`${String(value)}+02:00`).toISOString() : null : field.type === 'url' ? String(value ?? '').trim() || null : field.type === 'reference' ? value || null : value];
    }));
    if (config.resource === 'artist_works') { const imageId = referencedMediaId(values.external_url); values.media_asset_id = imageId; if (imageId) values.external_url = null; }
    await onSubmit(config.resource === 'contact_submissions' ? { status: values.status } : values);
  })} noValidate><div className="adm-form-scroll"><div className="adm-field-grid">{config.fields.map((field) => {
    const message = errors.fields?.[field.key]?.message;
    const disabled = saving || anyUploads || (config.resource === 'contact_submissions' && field.key !== 'status');
    const inputId = `adm-field-${field.key}`;
    const photoField = isImageField(field.key) || (config.resource === 'artist_works' && field.key === 'external_url');
    return <div key={field.key} className={`adm-field ${['textarea','richtext','block','links'].includes(field.type ?? '') ? 'adm-field-wide' : ''}`}>{!photoField && <label htmlFor={inputId}>{field.label}{field.required && <span aria-hidden="true"> *</span>}</label>}{photoField ? <Controller control={control} name={`fields.${field.key}`} render={({ field: image }) => <ImageSourceField label={field.label} value={String(image.value ?? '')} onChange={image.onChange} disabled={disabled} altText={String(record?.name ?? record?.title ?? field.label)} previewLinks={config.resource !== 'artist_works'} linkLabel={config.resource === 'artist_works' ? 'Link da obra' : undefined} onBusyChange={busy => imageBusy(field.key, busy)} />} /> : field.type === 'reference' ? <Controller control={control} name={`fields.${field.key}`} render={({ field: formField }) => <ReferenceInput resource={field.resource!} value={formField.value} onChange={formField.onChange} id={inputId} disabled={disabled} required={field.required} />} /> : field.type === 'richtext' ? <Controller control={control} name={`fields.${field.key}`} render={({ field: formField }) => <RichEditor id={inputId} value={String(formField.value ?? '')} onChange={formField.onChange} disabled={disabled} />} /> : field.type === 'block' ? <Controller control={control} name={`fields.${field.key}`} render={({ field: formField }) => <ContentBlockEditor value={formField.value} onChange={formField.onChange} type={(selectedBlockType || 'text') as PageBlockType} disabled={disabled} onBusyChange={(key, busy) => imageBusy(`${field.key}-${key}`, busy)} />} /> : field.type === 'textarea' ? <textarea id={inputId} rows={5} disabled={disabled} aria-invalid={!!message} aria-describedby={message ? `${inputId}-error` : undefined} {...register(`fields.${field.key}`)} /> : field.type === 'checkbox' ? <Controller control={control} name={`fields.${field.key}`} render={({ field: formField }) => <div className="adm-checkbox-line"><input id={inputId} type="checkbox" checked={!!formField.value} disabled={disabled} onChange={(event) => formField.onChange(event.target.checked)} /><span>{formField.value ? 'Sim' : 'Não'}</span></div>} /> : field.type === 'select' ? <select id={inputId} disabled={disabled} aria-invalid={!!message} {...register(`fields.${field.key}`)}>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input id={inputId} type={field.type === 'datetime' ? 'datetime-local' : ['email','url','number'].includes(field.type ?? '') ? field.type : 'text'} disabled={disabled} aria-required={field.required} aria-invalid={!!message} aria-describedby={message ? `${inputId}-error` : field.hint ? `${inputId}-hint` : undefined} {...register(`fields.${field.key}`)} />}{field.hint && <p className="adm-hint" id={`${inputId}-hint`}>{field.hint}</p>}{message && <p className="adm-field-error" id={`${inputId}-error`} role="alert">{String(message)}</p>}</div>;
  })}</div>{config.editorial && <p className="adm-form-note">Guardar preserva o estado actual. Use as acções do registo para publicar, enviar para revisão ou agendar.</p>}{error && <p className="adm-error" role="alert">{error}</p>}</div><div className="adm-dialog-footer"><button className="adm-button" type="button" onClick={onCancel} disabled={saving || anyUploads}>Cancelar</button><button className="adm-button adm-button-primary" type="submit" disabled={saving || anyUploads}>{saving && <LoaderCircle size={17} className="adm-spin" aria-hidden="true" />}{saving ? 'A guardar…' : record ? 'Guardar alterações' : `Criar ${config.singular}`}</button></div></form>;
}
