import { NextResponse, type NextRequest } from "next/server";
import { createClient as createTokenClient, type SupabaseClient } from "@supabase/supabase-js";
import { fetchGameCatalog } from "@/lib/games";
import { parseLobbyFilters } from "@/lib/lobby-filters";
import { recommendLobbies } from "@/lib/lobby-ranking";
import { createClient, getUserId } from "@/lib/supabase/server";

/**
 * The ranked lobby list as JSON: `GET /api/lobbies/recommended?game=valorant`
 * with the same filters as the LFG page (`q`, `region`, `mode`, `rank`,
 * `role`, `sort`). The page renders the list itself; this exists so the list
 * can be measured on its own (k6, the non-functional evaluation) and so a
 * participant's top 5 can be read for Recall@5. Like the page, it returns the
 * order only, never the scores.
 *
 * Signed in through the browser's cookies, or with `Authorization: Bearer
 * <access token>` (k6 and scripts, which have no cookies). The token is
 * verified the same way as the cookie session (`getClaims`), and every query
 * then runs as that player under RLS.
 */
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const { supabase, userId } = await signedInClient(request);
  const catalog = await fetchGameCatalog(supabase);
  const game = catalog.find((entry) => entry.slug === params.game);
  if (!game) {
    return NextResponse.json({ error: "unknown_game" }, { status: 404 });
  }

  const { lobbies, failed } = await recommendLobbies(
    supabase,
    game,
    userId,
    // Recommended unless `sort` says otherwise, unlike the page (Latest).
    parseLobbyFilters(params, "recommended"),
  );
  if (failed) {
    return NextResponse.json({ error: "lobby_read_failed" }, { status: 502 });
  }

  return NextResponse.json({
    game: game.slug,
    signedIn: Boolean(userId),
    lobbies: lobbies.map((lobby, index) => ({
      position: index + 1,
      id: lobby.id,
      name: lobby.name,
      mode: lobby.modeValue ?? null,
      region: lobby.region,
      slotsFilled: lobby.slotsFilled,
      slotsTotal: lobby.slotsTotal,
    })),
  });
}

async function signedInClient(
  request: NextRequest,
): Promise<{ supabase: SupabaseClient; userId: string | null }> {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return { supabase: await createClient(), userId: await getUserId() };
  }

  const client = (headers: Record<string, string>) =>
    createTokenClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { global: { headers }, auth: { persistSession: false, autoRefreshToken: false } },
    );
  const anonymous = client({});
  const { data } = await anonymous.auth.getClaims(token);
  const userId = data?.claims.sub ?? null;
  // A bad or expired token gets the signed-out list, as a stale cookie would
  // (sending it on would make PostgREST refuse every read).
  if (!userId) return { supabase: anonymous, userId: null };
  return { supabase: client({ Authorization: `Bearer ${token}` }), userId };
}
