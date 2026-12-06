/** Zajednički pomoćnici za /api rute. */

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/**
 * Prihvata i JSON (fetch iz browsera) i običan form POST (kad JS ne radi).
 * Neispravno telo vraća prazan objekat – Zod šema ga onda odbije sa 400, umesto da server pukne sa 500.
 */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("application/json")) {
      const data: unknown = await request.json();
      return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
    }
    const form = await request.formData();
    return Object.fromEntries(form.entries());
  } catch {
    return {};
  }
}

export function wantsJson(request: Request): boolean {
  return (request.headers.get("accept") ?? "").includes("application/json");
}

/**
 * Serverske env promenljive: lokalno iz .env (Vite, samo statički pristup `import.meta.env.X`),
 * na Vercelu iz process.env. Nova promenljiva = nova linija ovde + u .env.example.
 */
const serverEnv = {
  SUPABASE_URL: import.meta.env.SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: import.meta.env.SUPABASE_SERVICE_ROLE_KEY,
  RESEND_API_KEY: import.meta.env.RESEND_API_KEY,
  EMAIL_FROM: import.meta.env.EMAIL_FROM,
  CONTACT_NOTIFY_TO: import.meta.env.CONTACT_NOTIFY_TO,
} as Record<string, string | undefined>;

export function env(name: keyof typeof serverEnv): string | undefined {
  return serverEnv[name] || process.env[name] || undefined;
}

/**
 * Vrlo jednostavno ograničenje broja zahteva (po instanci servera). Dovoljno za start; kasnije Upstash/Vercel KV.
 * `id` = forma + IP, npr. `contact:1.2.3.4`, da svaka forma ima svoj brojač.
 * Istekli unosi se povremeno brišu da mapa ne raste bez kraja.
 */
const hits = new Map<string, { n: number; t: number }>();
const MAX_TRACKED = 10_000;

export function rateLimited(id: string, max = 5, windowMs = 60_000): boolean {
  const now = Date.now();
  if (hits.size > MAX_TRACKED) {
    for (const [key, h] of hits) if (now - h.t > windowMs) hits.delete(key);
    if (hits.size > MAX_TRACKED) hits.clear();
  }
  const h = hits.get(id);
  if (!h || now - h.t > windowMs) {
    hits.set(id, { n: 1, t: now });
    return false;
  }
  h.n += 1;
  return h.n > max;
}
