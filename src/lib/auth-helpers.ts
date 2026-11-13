import { z } from "zod";

/** Only a same-site path can be used after an authentication operation. */
export function safeRedirect(value: string | null | undefined, fallback = "/artista"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const url = new URL(value, "https://kayalami.invalid");
    return url.origin === "https://kayalami.invalid" ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}

export const passwordSchema = z.string().min(12, "Use pelo menos 12 caracteres.").max(128, "Use até 128 caracteres.");
export const loginSchema = z.object({ email: z.email("Introduza um email válido."), password: z.string().min(1, "Introduza a palavra-passe.") });
export const registrationSchema = z.object({
  name: z.string().trim().min(2, "Introduza o seu nome completo.").max(120),
  email: z.email("Introduza um email válido."),
  password: passwordSchema,
  member_type: z.enum(["writer", "publisher"]).default("writer"),
  accepted: z.literal(true, { error: "Aceite a política de privacidade para continuar." }),
});

export function artistSlug(name: string, userId: string) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "artista";
  return `${base}-${userId.slice(0, 8)}`;
}
