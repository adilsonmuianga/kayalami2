import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseUrl, supabaseKey } from "@/lib/env";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const normalize = (url: string) => url.replace("0.0.0.0", "localhost").replace("127.0.0.1", "localhost");
  if (origin && normalize(origin) !== normalize(request.nextUrl.origin)) return NextResponse.json({ error: "Origem não autorizada." }, { status: 403 });

  const host = request.headers.get("host") || "localhost:3000";
  const proto = request.headers.get("x-forwarded-proto") || "http";
  const nextParam = request.nextUrl.searchParams.get("next");
  const destination = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/entrar";
  const targetUrl = new URL(destination, `${proto}://${host}`);
  const response = NextResponse.redirect(targetUrl, 303);

  if (isSupabaseConfigured) {
    const cookieStore = await cookies();
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            try { cookieStore.set(name, value, options); } catch {}
            response.cookies.set(name, value, options);
          });
        },
      },
    });
    await supabase.auth.signOut();
  }
  return response;
}
