import {z} from 'zod';
import {artistSchema,eventSchema,postSchema,projectSchema,opportunitySchema,slugSchema,textSchema,nullableUrlSchema,pageBlockTypeSchema,pageBlockContentSchema,siteSettingsValueSchema} from '@/lib/validations/content';

const uuid=z.string().uuid();
const order=z.number().int().min(-10000).max(10000);
const title=z.string().trim().min(2).max(200);
interface Resource {table:string; schema:z.ZodObject; permission:string; search?:string; softDelete?:boolean; readonly?:boolean; composite?:boolean}
export const resources:Record<string,Resource> = {
 artists:{table:'artists',schema:artistSchema,permission:'content.edit',search:'name',softDelete:true},
 events:{table:'events',schema:eventSchema,permission:'content.edit',search:'title',softDelete:true},
 projects:{table:'projects',schema:projectSchema,permission:'content.edit',search:'title',softDelete:true},
 posts:{table:'posts',schema:postSchema,permission:'content.edit',search:'title',softDelete:true},
 opportunities:{table:'opportunities',schema:opportunitySchema,permission:'content.edit',search:'title',softDelete:true},
 pages:{table:'pages',schema:postSchema,permission:'content.edit',search:'title',softDelete:true},
 artistic_categories:{table:'artistic_categories',schema:z.object({name:title,slug:slugSchema,sort_order:order}).strict(),permission:'content.edit',search:'name'},
 artist_categories:{table:'artist_categories',schema:z.object({artist_id:uuid,category_id:uuid}).strict(),permission:'content.edit'},
 event_artists:{table:'event_artists',schema:z.object({event_id:uuid,artist_id:uuid}).strict(),permission:'content.edit'},
 project_artists:{table:'project_artists',schema:z.object({project_id:uuid,artist_id:uuid}).strict(),permission:'content.edit'},
 gallery_items:{table:'gallery_items',schema:z.object({gallery_id:uuid,media_asset_id:uuid,caption:textSchema,sort_order:order}).strict(),permission:'media.edit'},
 artist_works:{table:'artist_works',schema:z.object({artist_id:uuid,title,description:textSchema,media_asset_id:uuid.nullable().optional(),external_url:nullableUrlSchema,sort_order:order}).strict(),permission:'content.edit'},
 page_sections:{table:'page_sections',schema:z.object({page_id:uuid,type:pageBlockTypeSchema,content:pageBlockContentSchema,sort_order:order,is_active:z.boolean()}).strict(),permission:'content.edit'},
 site_settings:{table:'site_settings',schema:z.object({key:z.literal('global'),value:siteSettingsValueSchema}).strict(),permission:'settings.edit',search:'key'},
 navigation_menus:{table:'navigation_menus',schema:z.object({name:title,slug:slugSchema,is_active:z.boolean()}).strict(),permission:'settings.edit',search:'name'},
 navigation_items:{table:'navigation_items',schema:z.object({menu_id:uuid,parent_id:uuid.nullable().optional(),label:title,href:z.string().max(2048).refine(v=>/^\/(?!\/)/.test(v)||/^https:\/\//.test(v)||/^mailto:[^\s@]+@[^\s@]+$/.test(v)||/^tel:[+0-9 -]+$/.test(v)),sort_order:order,is_active:z.boolean()}).strict(),permission:'settings.edit',search:'label'},
 galleries:{table:'galleries',schema:z.object({title,slug:slugSchema,description:textSchema,image_url:nullableUrlSchema,status:postSchema.shape.status,published_at:postSchema.shape.published_at}).strict(),permission:'media.edit',search:'title',softDelete:true},
 partners:{table:'partners',schema:z.object({name:title,description:textSchema,image_url:nullableUrlSchema,website_url:nullableUrlSchema,is_active:z.boolean(),sort_order:order}).strict(),permission:'content.edit',search:'name'},
 team_members:{table:'team_members',schema:z.object({name:title,position:title,biography:textSchema,image_url:nullableUrlSchema,is_active:z.boolean(),public_consent:z.boolean(),sort_order:order}).strict(),permission:'content.edit',search:'name'},
 social_links:{table:'social_links',schema:z.object({label:title,url:nullableUrlSchema,is_active:z.boolean(),sort_order:order}).strict(),permission:'content.edit',search:'label'},
 contact_submissions:{table:'contact_submissions',schema:z.object({status:z.enum(['new','in_progress','answered','archived'])}).strict(),permission:'messages.edit',search:'name'},
 media_assets:{table:'media_assets',schema:z.object({alt_text:textSchema,credit:textSchema}).strict(),permission:'media.edit',search:'original_name'},
 users:{table:'profiles',schema:z.object({}).strict(),permission:'users.manage',readonly:true,search:'full_name'},
 audit_logs:{table:'audit_logs',schema:z.object({}).strict(),permission:'audit.read',readonly:true},
 content_revisions:{table:'content_revisions',schema:z.object({}).strict(),permission:'content.edit',readonly:true},
 page_revisions:{table:'page_revisions',schema:z.object({}).strict(),permission:'content.edit',readonly:true},
};
export const permissionRoles:Record<string,string[]> = {
 'admin.read':['super_admin','admin','editor','publisher','media_manager','viewer'],
 'content.edit':['super_admin','admin','editor','publisher'],
 'content.publish':['super_admin','admin','publisher'],
 'settings.edit':['super_admin','admin'],
 'media.edit':['super_admin','admin','media_manager'],
 'messages.read':['super_admin','admin'],'messages.edit':['super_admin','admin'],
 'users.manage':['super_admin'],'audit.read':['super_admin','admin'],
};
export const hasPermission=(roles:string[],permission:string)=>roles.some(role=>permissionRoles[permission]?.includes(role));
