import { callProfileFunction, relayProfile } from "@/lib/profile-fn";

const ID = /^[a-z0-9]{8}$/;
const MAX = 1_048_576;

/** Checks the file's first bytes, not just its declared type. */
function sniff(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  return null;
}


/** POST /api/profile/avatar (multipart: id, token, file) → stores the cropped photo, deletes the old one. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const id = String(form?.get("id") ?? "");
  const token = String(form?.get("token") ?? "");
  const file = form?.get("file");
  if (!ID.test(id) || token.length < 32 || !(file instanceof Blob)) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  if (file.size > MAX) return Response.json({ error: "Photo is too large" }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniff(bytes);
  if (!type) return Response.json({ error: "Unsupported image" }, { status: 415 });
  const image = Buffer.from(bytes).toString("base64");
  return relayProfile(await callProfileFunction({ action: "avatar", id, token, image, type }));
}

/** DELETE /api/profile/avatar { id, token } → removes the photo from storage. */
export async function DELETE(request: Request) {
  const b = (await request.json().catch(() => null)) as { id?: string; token?: string } | null;
  if (!b?.id || !ID.test(b.id) || typeof b.token !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  return relayProfile(await callProfileFunction({ action: "remove-avatar", id: b.id, token: b.token }));
}
