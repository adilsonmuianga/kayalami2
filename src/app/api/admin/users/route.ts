import { NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { apiIdentity, apiFailure, checkOrigin, databaseFailure, readJson } from '@/server/api';
import { supabaseUrl, supabaseKey } from '@/lib/supabase/env';

const ROLE_ENUM = z.enum(['super_admin', 'admin', 'editor', 'publisher', 'media_manager', 'viewer']);

const roleSchema = z
  .object({
    user_id: z.string().uuid(),
    role: ROLE_ENUM,
    action: z.enum(['grant', 'revoke']),
  })
  .strict();

const updateRolesSchema = z
  .object({
    user_id: z.string().uuid(),
    roles: z.array(ROLE_ENUM).min(1, 'Selecione pelo menos um privilégio administrativo.'),
  })
  .strict();

const createAdminSchema = z.discriminatedUnion('mode', [
  z
    .object({
      mode: z.literal('create'),
      full_name: z.string().trim().min(2, 'O nome completo é obrigatório.').max(160),
      email: z.string().trim().email('Indique um email válido.').max(254),
      password: z.string().min(12, 'A palavra-passe inicial deve ter pelo menos 12 caracteres.').max(128),
      roles: z.array(ROLE_ENUM).min(1, 'Selecione pelo menos um privilégio.'),
    })
    .strict(),
  z
    .object({
      mode: z.literal('promote'),
      user_id: z.string().uuid('Selecione um utilizador válido.'),
      roles: z.array(ROLE_ENUM).min(1, 'Selecione pelo menos um privilégio.'),
    })
    .strict(),
]);

const deleteAdminSchema = z
  .object({
    user_id: z.string().uuid(),
  })
  .strict();

function extractRoleNames(rows: Array<{ user_id: string; roles: unknown }>, userId: string): string[] {
  return rows
    .filter((r) => r.user_id === userId)
    .flatMap((r) => {
      const related = r.roles as { name: string } | { name: string }[] | null;
      if (!related) return [];
      return Array.isArray(related) ? related.map((x) => x.name) : [related.name];
    });
}

export async function GET(request: Request) {
  try {
    const { supabase } = await apiIdentity('users.manage');
    const params = new URL(request.url).searchParams;
    const search = params.get('search')?.trim().toLowerCase().slice(0, 120) || '';
    const roleFilter = params.get('role')?.trim() || 'all';
    const includeCandidates = params.get('candidates') === '1';

    // Fetch all user_roles first so we only list administrators / privileged accounts
    const allRolesRes = await supabase.from('user_roles').select('user_id, created_at, roles(name)');
    databaseFailure(allRolesRes.error);
    const roleRows = allRolesRes.data ?? [];

    const adminUserIds = Array.from(new Set(roleRows.map((r) => r.user_id)));

    let admins: Array<{ id: string; full_name: string; created_at: string; roles: string[] }> = [];

    if (adminUserIds.length > 0) {
      const profilesRes = await supabase
        .from('profiles')
        .select('id, full_name, created_at')
        .in('id', adminUserIds)
        .order('created_at', { ascending: false });
      databaseFailure(profilesRes.error);

      admins = (profilesRes.data ?? []).map((profile) => ({
        id: profile.id,
        full_name: profile.full_name || 'Administrador sem nome',
        created_at: profile.created_at,
        roles: extractRoleNames(roleRows, profile.id),
      }));
    }

    const filteredAdmins = admins.filter((adm) => {
      if (roleFilter !== 'all' && !adm.roles.includes(roleFilter)) return false;
      if (search) {
        const matchName = adm.full_name.toLowerCase().includes(search);
        const matchId = adm.id.toLowerCase().includes(search);
        const matchRole = adm.roles.some((r) => r.toLowerCase().includes(search));
        return matchName || matchId || matchRole;
      }
      return true;
    });

    let candidates: Array<{ id: string; full_name: string; created_at: string }> = [];
    if (includeCandidates) {
      const candRes = await supabase
        .from('profiles')
        .select('id, full_name, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      databaseFailure(candRes.error);
      const adminSet = new Set(adminUserIds);
      candidates = (candRes.data ?? [])
        .filter((p) => !adminSet.has(p.id))
        .map((p) => ({
          id: p.id,
          full_name: p.full_name || 'Utilizador sem nome',
          created_at: p.created_at,
        }));
    }

    return NextResponse.json({
      data: filteredAdmins,
      count: filteredAdmins.length,
      totalAdmins: admins.length,
      candidates,
    });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const { supabase, user } = await apiIdentity('users.manage', true);
    const body = createAdminSchema.parse(await readJson(request));

    let targetUserId = '';
    let targetName = '';

    if (body.mode === 'create') {
      const statelessAuth = createSupabaseClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });

      const { data: signUpData, error: signUpError } = await statelessAuth.auth.signUp({
        email: body.email,
        password: body.password,
        options: {
          data: {
            full_name: body.full_name,
          },
        },
      });

      if (signUpError) {
        return NextResponse.json(
          { error: signUpError.message || 'Não foi possível criar a conta administrativa.' },
          { status: 400 }
        );
      }

      if (!signUpData.user?.id) {
        return NextResponse.json(
          { error: 'A conta não pôde ser criada. Verifique se o email já se encontra registado.' },
          { status: 400 }
        );
      }

      targetUserId = signUpData.user.id;
      targetName = body.full_name;
    } else {
      targetUserId = body.user_id;
      if (targetUserId === user.id) {
        return NextResponse.json(
          { error: 'Não é permitido alterar os seus próprios privilégios administrativos.' },
          { status: 403 }
        );
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('id', targetUserId)
        .maybeSingle();
      if (!profile) {
        return NextResponse.json({ error: 'Utilizador não encontrado.' }, { status: 404 });
      }
      targetName = profile.full_name || targetUserId;
    }

    for (const role of body.roles) {
      const { error } = await supabase.rpc('assign_user_role', {
        target_user: targetUserId,
        requested_role: role,
        revoke_role: false,
      });
      databaseFailure(error);
    }

    return NextResponse.json({
      data: { id: targetUserId, full_name: targetName, roles: body.roles },
      message:
        body.mode === 'create'
          ? `Administrador "${targetName}" criado com sucesso (${body.roles.join(', ')}).`
          : `Privilégios atribuídos com sucesso a "${targetName}".`,
    });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function PUT(request: Request) {
  try {
    checkOrigin(request);
    const { supabase, user } = await apiIdentity('users.manage', true);
    const body = updateRolesSchema.parse(await readJson(request));

    if (body.user_id === user.id) {
      return NextResponse.json(
        { error: 'Por segurança, não pode alterar os seus próprios privilégios.' },
        { status: 403 }
      );
    }

    const existingRes = await supabase
      .from('user_roles')
      .select('user_id, roles(name)')
      .eq('user_id', body.user_id);
    databaseFailure(existingRes.error);

    const currentRoles = new Set(extractRoleNames(existingRes.data ?? [], body.user_id));
    const desiredRoles = new Set<string>(body.roles);

    for (const role of desiredRoles) {
      if (!currentRoles.has(role)) {
        const { error } = await supabase.rpc('assign_user_role', {
          target_user: body.user_id,
          requested_role: role,
          revoke_role: false,
        });
        databaseFailure(error);
      }
    }

    for (const role of currentRoles) {
      if (!desiredRoles.has(role)) {
        const { error } = await supabase.rpc('assign_user_role', {
          target_user: body.user_id,
          requested_role: role,
          revoke_role: true,
        });
        databaseFailure(error);
      }
    }

    return NextResponse.json({
      data: { user_id: body.user_id, roles: body.roles },
      message: 'Privilégios do administrador actualizados com sucesso.',
    });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const { supabase } = await apiIdentity('users.manage', true);
    const body = roleSchema.parse(await readJson(request));
    const { error } = await supabase.rpc('assign_user_role', {
      target_user: body.user_id,
      requested_role: body.role,
      revoke_role: body.action === 'revoke',
    });
    databaseFailure(error);
    return NextResponse.json({ data: { user_id: body.user_id, role: body.role, action: body.action } });
  } catch (error) {
    return apiFailure(error);
  }
}

export async function DELETE(request: Request) {
  try {
    checkOrigin(request);
    const { supabase, user } = await apiIdentity('users.manage', true);
    const url = new URL(request.url);
    const queryUserId = url.searchParams.get('user_id');
    const body = queryUserId ? deleteAdminSchema.parse({ user_id: queryUserId }) : deleteAdminSchema.parse(await readJson(request));

    if (body.user_id === user.id) {
      return NextResponse.json(
        { error: 'Não pode remover os seus próprios privilégios administrativos.' },
        { status: 403 }
      );
    }

    const existingRes = await supabase
      .from('user_roles')
      .select('user_id, roles(name)')
      .eq('user_id', body.user_id);
    databaseFailure(existingRes.error);

    const currentRoles = extractRoleNames(existingRes.data ?? [], body.user_id);
    if (currentRoles.length === 0) {
      return NextResponse.json({ error: 'Este utilizador já não possui privilégios administrativos.' }, { status: 404 });
    }

    for (const role of currentRoles) {
      const { error } = await supabase.rpc('assign_user_role', {
        target_user: body.user_id,
        requested_role: role,
        revoke_role: true,
      });
      databaseFailure(error);
    }

    return NextResponse.json({
      data: { user_id: body.user_id, revoked: currentRoles },
      message: 'Todos os privilégios administrativos foram revogados com sucesso.',
    });
  } catch (error) {
    return apiFailure(error);
  }
}
