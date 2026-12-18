import { currentUser, error, json, profile, sessionRevoked } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const user = await currentUser(request);
  if (!user) {
    // Si lo quitaron desde otro dispositivo, se avisa para que no vuelva a entrar solo con el código guardado.
    if (await sessionRevoked(request))
      return json(
        { error: "Este dispositivo se quitó de tu código.", revoked: true },
        { status: 401 },
      );
    return error(401, "Sin sesión");
  }
  return json(await profile(user), { headers: { "Cache-Control": "no-store" } });
}
