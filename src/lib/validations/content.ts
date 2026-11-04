import { z } from 'zod';

export const editorialStatusSchema = z.enum(['draft','pending_review','scheduled','published','unpublished','archived','disabled','trashed']);
export const slugSchema = z.string().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa letras minúsculas, números e hífen.');
export const textSchema = z.string().trim().max(100000).refine(value => !/<\s*\/?\s*(script|iframe|object|embed|style|html|svg)\b/i.test(value), 'Conteúdo HTML executável não é permitido.');
export const safeUrlSchema = z.string().max(2048).refine(value => {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}, 'Usa uma ligação HTTPS ou um caminho interno.');
export const nullableUrlSchema = safeUrlSchema.nullable().optional();
export const dateSchema = z.string().datetime({offset:true}).nullable().optional();
const blockItemSchema = z.object({title:textSchema.optional(),text:textSchema.optional(),description:textSchema.optional(),image_url:safeUrlSchema.optional(),alt:textSchema.optional(),href:safeUrlSchema.optional(),label:textSchema.optional(),value:z.union([z.string().max(100),z.number()]).optional(),question:textSchema.optional(),answer:textSchema.optional(),caption:textSchema.optional(),credit:textSchema.optional(),verified:z.boolean().optional()}).strict();
export const pageBlockContentSchema = z.object({eyebrow:textSchema.optional(),title:textSchema.optional(),subtitle:textSchema.optional(),text:textSchema.optional(),body:textSchema.optional(),description:textSchema.optional(),image_url:safeUrlSchema.optional(),image_alt:textSchema.optional(),image_caption:textSchema.optional(),alt:textSchema.optional(),href:safeUrlSchema.optional(),url:safeUrlSchema.optional(),label:textSchema.optional(),caption:textSchema.optional(),credit:textSchema.optional(),question:textSchema.optional(),answer:textSchema.optional(),footnote:textSchema.optional(),sticker:textSchema.optional(),verified:z.boolean().optional(),video_url:safeUrlSchema.optional(),button_label:textSchema.optional(),button_href:safeUrlSchema.optional(),secondary_label:textSchema.optional(),secondary_href:safeUrlSchema.optional(),link_label:textSchema.optional(),link_href:safeUrlSchema.optional(),items:z.array(blockItemSchema).max(40).optional(),limit:z.number().int().min(1).max(24).optional()}).strict();
export const pageBlockTypeSchema = z.enum(['hero','heading','text','image','video','gallery','cards','artists','events','projects','posts','opportunities','partners','cta','faq','statistics','divider','institutional']);
export const contactSchema = z.object({name:z.string().trim().min(2).max(160),email:z.string().trim().email().max(254),subject:z.string().trim().min(2).max(200),message:z.string().trim().min(10).max(10000),privacy_consent:z.literal(true),website:z.string().max(0).optional(),artist_id:z.uuid().optional()}).strict();

export const siteSettingsValueSchema = z.object({name:z.string().trim().min(2).max(120),tagline:textSchema,description:textSchema,logo_url:safeUrlSchema,alternate_logo_url:safeUrlSchema.optional(),favicon_url:safeUrlSchema.optional(),default_image_url:safeUrlSchema.optional(),email:z.union([z.string().email(),z.literal('')]).optional(),phone:z.string().max(60).optional(),address:z.string().max(500).optional(),footer_text:textSchema,seo_title:z.string().max(160).optional(),seo_description:z.string().max(320).optional(),maintenance_message:z.string().max(1000).optional(),colors:z.record(z.string().max(40),z.string().regex(/^#[a-fA-F0-9]{6}$/)).optional(),social_links:z.array(z.object({label:z.string().max(80),url:safeUrlSchema})).max(20).optional(),demo_mode:z.boolean().optional()}).strict();

export const contentFields = {slug:slugSchema,title:z.string().trim().min(2).max(200),summary:textSchema,body:textSchema,image_url:nullableUrlSchema,status:editorialStatusSchema,is_featured:z.boolean(),published_at:dateSchema,sort_order:z.number().int().min(-10000).max(10000),seo_title:z.string().max(160).nullable().optional(),seo_description:z.string().max(320).nullable().optional()};
export const artistSchema = z.object({slug:slugSchema,name:z.string().trim().min(2).max(160),biography:textSchema,specialty:z.string().max(160),location:z.string().max(200),image_url:nullableUrlSchema,cover_url:nullableUrlSchema,status:editorialStatusSchema,is_featured:z.boolean(),is_active:z.boolean(),public_consent:z.boolean(),owner_id:z.string().uuid().nullable().optional(),published_at:dateSchema,sort_order:z.number().int().min(-10000).max(10000)}).strict();
export const postSchema=z.object(contentFields).strict();
export const eventSchema=z.object({...contentFields,starts_at:dateSchema,ends_at:dateSchema,location:z.string().max(300),event_status:z.enum(['scheduled','ongoing','completed','cancelled']),participation_conditions:z.string().max(5000).optional(),participation_url:nullableUrlSchema}).strict();
export const projectSchema=z.object({...contentFields,project_status:z.enum(['planned','ongoing','completed'])}).strict();
export const opportunitySchema=z.object({...contentFields,deadline:dateSchema,promoter:z.string().max(200),application_url:nullableUrlSchema,location:z.string().max(300).optional(),eligibility:z.string().max(5000).optional(),participation_method:z.string().max(5000).optional(),applications_closed:z.boolean().optional()}).strict();

export function getFileKind(bytes: Uint8Array): {mime:string;extension:string}|null {
  const header=Array.from(bytes.slice(0,16));
  if(header[0]===0xff && header[1]===0xd8 && header[2]===0xff) return {mime:'image/jpeg',extension:'jpg'};
  if(header.slice(0,8).join(',')==='137,80,78,71,13,10,26,10') return {mime:'image/png',extension:'png'};
  if(String.fromCharCode(...header.slice(0,4))==='RIFF' && String.fromCharCode(...header.slice(8,12))==='WEBP') return {mime:'image/webp',extension:'webp'};
  if(String.fromCharCode(...header.slice(4,8))==='ftyp' && ['avif','avis'].includes(String.fromCharCode(...header.slice(8,12)))) return {mime:'image/avif',extension:'avif'};
  if(String.fromCharCode(...header.slice(0,5))==='%PDF-') return {mime:'application/pdf',extension:'pdf'};
  return null;
}
