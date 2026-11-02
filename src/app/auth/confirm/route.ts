import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirect } from "@/lib/auth-helpers";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(request: NextRequest) {
  const token_hash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (token_hash && (type === "email" || type === "recovery" || type === "invite" || type === "signup") && isSupabaseConfigured) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(new URL(type === "recovery" ? "/nova-palavra-passe" : safeRedirect(request.nextUrl.searchParams.get("next")), request.url));
  }
  return NextResponse.redirect(new URL("/entrar?erro=confirmacao", request.url));
}
