import { currentUser, error, json, profile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const user = await currentUser(request);
  if (!user) return error(401, "Sin sesión");
  return json(await profile(user), { headers: { "Cache-Control": "no-store" } });
}
