import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ error: "Origem não autorizada." }, { status: 403 });
  if (isSupabaseConfigured) {
    const { error } = await (await createClient()).auth.signOut();
    if (error) return NextResponse.json({ error: "Não foi possível terminar a sessão. Tente novamente." }, { status: 503 });
  }
  return NextResponse.redirect(new URL("/entrar", request.url), 303);
}
