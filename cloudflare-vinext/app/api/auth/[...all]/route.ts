import { initAuth } from "@/lib/auth";

async function handler(request: Request) {
  const auth = await initAuth(request);
  return auth.handler(request);
}

export const GET = handler;
export const POST = handler;
