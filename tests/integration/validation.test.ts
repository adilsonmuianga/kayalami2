import {describe,it,expect} from 'vitest';
import {contactSchema,pageBlockContentSchema,safeUrlSchema,getFileKind} from '../../src/lib/validations/content';
import {hasPermission,resources} from '../../src/server/resources';
describe('domain security boundaries',()=>{
 it('refuses unknown CMS columns and scripts',()=>{
  expect(resources.artists.schema.partial().safeParse({name:'Artista',owner_id:'bad',is_super_admin:true}).success).toBe(false);
  expect(pageBlockContentSchema.safeParse({title:'Seguro',javascript:'alert(1)'}).success).toBe(false);
  expect(pageBlockContentSchema.safeParse({text:'<script>alert(1)</script>'}).success).toBe(false);
 });
 it('allows internal links and HTTPS but blocks executable or protocol-relative links',()=>{
  for(const value of ['/artistas','https://example.org/art'])expect(safeUrlSchema.safeParse(value).success).toBe(true);
  for(const value of ['javascript:alert(1)','data:text/html,test','//example.org','/\\example.org'])expect(safeUrlSchema.safeParse(value).success).toBe(false);
 });
 it('requires consent, valid email and meaningful contact message',()=>{
  const message={name:'Visitante',email:'visitor@example.test',subject:'Contacto',message:'Gostaria de saber mais.',privacy_consent:true};
  expect(contactSchema.safeParse(message).success).toBe(true);
  expect(contactSchema.safeParse({...message,privacy_consent:false}).success).toBe(false);
  expect(contactSchema.safeParse({...message,website:'spam'}).success).toBe(false);
 });
 it('keeps role assignment separate from editing and requires explicit publication permission',()=>{
  expect(hasPermission(['editor'],'content.edit')).toBe(true);
  expect(hasPermission(['editor'],'content.publish')).toBe(false);
  expect(hasPermission(['editor'],'users.manage')).toBe(false);
  expect(hasPermission(['publisher'],'content.publish')).toBe(true);
  expect(hasPermission(['viewer'],'content.edit')).toBe(false);
 });
 it('recognizes actual file signatures, not filename claims',()=>{
  expect(getFileKind(new Uint8Array([0xff,0xd8,0xff,0x00]))?.mime).toBe('image/jpeg');
  expect(getFileKind(new TextEncoder().encode('<svg onload="alert(1)">'))).toBeNull();
  expect(getFileKind(new TextEncoder().encode('MZ executable pretending to be jpg'))).toBeNull();
 });
});
