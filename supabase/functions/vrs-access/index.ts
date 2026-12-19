import { corsHeaders, getDiscordUser, discordMemberHasRole, supabaseAdmin } from "../_shared/discord.ts";

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("Origin") || "*");
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  try {
    const { action } = await req.json();
    const { discordId } = await getDiscordUser(req);
    if (action === "admin") {
      const ids = (Deno.env.get("VRS_ADMIN_DISCORD_IDS") || "").split(",").map(x=>x.trim()).filter(Boolean);
      return Response.json({ allowed: ids.length === 2 && ids.includes(discordId) }, { headers });
    }
    if (action === "driver") {
      return Response.json({ allowed: await discordMemberHasRole(discordId) }, { headers });
    }
    return Response.json({ allowed:false }, { status:400, headers });
  } catch (e) {
    return Response.json({ allowed:false, error:String(e) }, { status:401, headers });
  }
});
