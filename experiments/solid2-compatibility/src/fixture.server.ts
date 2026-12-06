import { getRequestEvent, redirect, respond } from "@solidjs/web";

function currentIdentity(): string {
  const cookie = getRequestEvent()?.request.headers.get("cookie") ?? "";
  return /(?:^|;\s*)fixture-user=(alice|bob)(?:;|$)/.exec(cookie)?.[1] ?? "guest";
}

export async function readPlant(slug: string) {
  "use server";
  const event = getRequestEvent();
  if (!event) throw new Error("Missing request context");
  const identity = currentIdentity();
  await Promise.resolve();
  if (currentIdentity() !== identity) throw new Error("Request context changed");
  if (event.response && !event.response.committed) {
    event.response.headers.append("Set-Cookie", "fixture-access=one; Path=/; HttpOnly; SameSite=Lax");
    event.response.headers.append("Set-Cookie", "fixture-refresh=two; Path=/; HttpOnly; Expires=Wed, 01 Jan 2031 00:00:00 GMT; SameSite=Lax");
  }
  return { slug, identity, note: /(?:^|;\s*)fixture-note=updated(?:;|$)/.test(event.request.headers.get("cookie") ?? "") ? "updated" : "original" };
}

export async function saveNote(data: FormData) {
  "use server";
  const event = getRequestEvent();
  if (!event?.response || event.response.committed) throw new Error("Response headers unavailable");
  if (data.get("note") !== "updated") return { ok: false };
  event.response.headers.append("Set-Cookie", "fixture-note=updated; Path=/; HttpOnly; SameSite=Lax");
  return respond({ ok: true }, { revalidate: "fixture-plant" });
}

export async function uploadDocument(data: FormData) {
  "use server";
  const file = data.get("file");
  if (!(file instanceof File) || file.size > 1024) return { ok: false, name: "", size: 0, body: "" };
  return { ok: true, name: file.name, size: file.size, body: await file.text() };
}

export async function redirectToPlant() {
  "use server";
  return redirect("/plants/fern", { revalidate: [] });
}
