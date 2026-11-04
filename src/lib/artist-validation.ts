import { z } from "zod";

export const artistProfileSchema = z.object({
  name: z.string().trim().min(2, "Introduza o seu nome artístico.").max(120),
  biography: z.string().trim().min(20, "Conte-nos um pouco mais: pelo menos 20 caracteres.").max(10000),
  specialty: z.string().trim().min(2, "Indique a sua área artística.").max(120),
  location: z.string().trim().max(160),
  image_url: z.string().trim().max(1000).optional().nullable(),
  public_consent: z.boolean(),
  submit: z.boolean().default(false),
}).strict().superRefine((data, context) => {
  if (data.submit && !data.public_consent) context.addIssue({ code: "custom", path: ["public_consent"], message: "Autorize a publicação do perfil antes de o submeter." });
});

export const artistWorkSchema = z.object({
  title: z.string().trim().min(2, "Dê um título à sua obra.").max(200),
  description: z.string().trim().max(2000),
  media_asset_id: z.uuid().nullable(),
  external_url: z.union([z.literal(""), z.url().refine((value) => new URL(value).protocol === "https:", "Use uma ligação HTTPS.")]),
}).strict().refine((value) => value.media_asset_id || value.external_url, { message: "Adicione uma imagem ou uma ligação HTTPS." });

export function inspectImage(bytes: Uint8Array): { mime: string; extension: string } | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", extension: "jpg" };
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, index) => bytes[index] === byte)) return { mime: "image/png", extension: "png" };
  const ascii = (start: number, length: number) => String.fromCharCode(...bytes.slice(start, start + length));
  if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return { mime: "image/webp", extension: "webp" };
  return null;
}
