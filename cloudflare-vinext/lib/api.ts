export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export function error(message: string, status = 400) {
  return json({ error: message }, status);
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    if (body && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    /* fall through */
  }
  throw new Response(JSON.stringify({ error: "Expected a JSON object body." }), {
    status: 400,
    headers: { "Content-Type": "application/json" },
  });
}

export function clampLimit(value: string | null, fallback = 50, max = 500) {
  const limit = parseInt(value ?? "", 10);
  return Number.isFinite(limit) && limit > 0 ? Math.min(limit, max) : fallback;
}

export function randomId(length: number) {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...crypto.getRandomValues(new Uint8Array(length))]
    .map((byte) => alphabet[byte % alphabet.length])
    .join("");
}
