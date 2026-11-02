import { describe, expect, it } from "vitest";
import { artistSlug, passwordSchema, registrationSchema, safeRedirect } from "../../src/lib/auth-helpers";
import { artistProfileSchema, artistWorkSchema, inspectImage } from "../../src/lib/artist-validation";

describe("authentication redirects", () => {
  it.each(["https://evil.test", "//evil.test/path", "/\\evil.test", "/\nevil.test", "javascript:alert(1)", "", null, undefined])("rejects external or ambiguous destination %s", (value) => {
    expect(safeRedirect(value)).toBe("/artista");
  });
  it("preserves a local destination and query", () => { expect(safeRedirect("/admin/artists?estado=draft")).toBe("/admin/artists?estado=draft"); });
  it("permits a safe custom fallback", () => { expect(safeRedirect("//evil.test", "/admin")).toBe("/admin"); });
});
describe("artist account inputs", () => {
  it("requires a long password and explicit privacy acceptance", () => {
    expect(passwordSchema.safeParse("12345678901").success).toBe(false);
    expect(registrationSchema.safeParse({ name: "Artista", email: "artista@example.test", password: "palavra-passe-longa", accepted: false }).success).toBe(false);
  });
  it("creates stable artist slugs from accented names", () => { expect(artistSlug("Música & Criação", "12345678-0000")).toBe("musica-criacao-12345678"); });
  it("rejects publication without consent and rejects privileged fields", () => {
    const profile = { name: "Artista", biography: "Uma biografia suficientemente longa.", specialty: "Música", location: "Maputo", public_consent: false, submit: true };
    expect(artistProfileSchema.safeParse(profile).success).toBe(false);
    expect(artistProfileSchema.safeParse({ ...profile, public_consent: true, owner_id: "another-user" }).success).toBe(false);
    expect(artistProfileSchema.safeParse({ ...profile, public_consent: true }).success).toBe(true);
  });
  it("rejects executable portfolio links", () => {
    expect(artistWorkSchema.safeParse({ title: "Obra", description: "", media_asset_id: null, external_url: "javascript:alert(1)" }).success).toBe(false);
    expect(artistWorkSchema.safeParse({ title: "Obra", description: "", media_asset_id: null, external_url: "https://example.test/obra" }).success).toBe(true);
  });
});
describe("upload content sniffing", () => {
  it("recognises PNG and JPEG signatures", () => {
    expect(inspectImage(new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]))?.mime).toBe("image/png");
    expect(inspectImage(new Uint8Array([255,216,255,224,0,0,0,0,0,0,0,0]))?.mime).toBe("image/jpeg");
  });
  it("rejects SVG, executable files and empty data", () => {
    expect(inspectImage(new TextEncoder().encode("<svg onload='alert(1)'>"))).toBeNull();
    expect(inspectImage(new TextEncoder().encode("MZ not a safe image"))).toBeNull();
    expect(inspectImage(new Uint8Array())).toBeNull();
  });
});
