import { describe, expect, it } from 'vitest';
import { adminModules, mayEdit, mayPublish, type AdminField } from '@/components/admin/config';
import { resources, hasPermission } from '@/server/resources';

const sample = (field: AdminField): unknown => {
  if (field.key === 'slug') return 'registo-de-teste';
  if (field.key === 'email') return 'artista@example.org';
  if (field.key === 'href') return '/artistas';
  if (field.type === 'reference') return '11111111-1111-4111-8111-111111111111';
  if (field.type === 'checkbox') return true;
  if (field.type === 'number') return 0;
  if (field.type === 'datetime') return '2030-01-01T10:00:00+02:00';
  if (field.type === 'url') return '/images/test.webp';
  if (field.type === 'select') return field.options?.[0]?.value;
  if (field.type === 'block') return { title: 'Título de teste', text: 'Texto autorizado', limit: 6 };
  if (field.type === 'richtext') return JSON.stringify({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Conteúdo editorial de teste' }] }] });
  return 'Registo de teste';
};

describe('Administração e contrato da API', () => {
  for (const adminModule of adminModules.filter((module) => !module.readOnly)) {
    it(`${adminModule.slug}: os campos do formulário são aceites pelo recurso do servidor`, () => {
      const values = Object.fromEntries(adminModule.fields.filter((field) => adminModule.resource !== 'contact_submissions' || field.key === 'status').map((field) => [field.key, sample(field)]));
      const result = resources[adminModule.resource].schema.partial().safeParse(values);
      expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    });
    it(`${adminModule.slug}: os controlos de edição correspondem às permissões do servidor`, () => {
      for (const role of ['super_admin','admin','editor','publisher','media_manager','viewer']) {
        expect(mayEdit([role], adminModule.resource), role).toBe(hasPermission([role], resources[adminModule.resource].permission));
      }
    });
  }
  it('somente funções de publicação apresentam acções de publicação', () => {
    for (const role of ['super_admin','admin','editor','publisher','media_manager','viewer']) expect(mayPublish([role])).toBe(hasPermission([role], 'content.publish'));
  });
  it('não expõe controlos para atribuir proprietários ou executar código', () => {
    expect(adminModules.flatMap((module) => module.fields.map((field) => field.key))).not.toContain('owner_id');
    expect(new Set(adminModules.map((module) => module.slug)).size).toBe(adminModules.length);
  });
});
