import { corsHeaders, getDiscordUser, supabaseAdmin } from "../_shared/discord.ts";

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("Origin") || "*");
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  try {
    const { discordId } = await getDiscordUser(req);
    const ids = (Deno.env.get("VRS_ADMIN_DISCORD_IDS") || "").split(",").map(x=>x.trim()).filter(Boolean);
    if (ids.length !== 2 || !ids.includes(discordId)) {
      return Response.json({ message:"Brak uprawnień administratora." }, { status:403, headers });
    }
    const { action, title, body } = await req.json();
    if (action === "publish_news") {
      if (!title?.trim() || !body?.trim()) return Response.json({ message:"Uzupełnij tytuł i treść." }, { status:400, headers });
      const { error } = await supabaseAdmin.from("news").insert({
        title:title.trim(), body:body.trim(), author_discord_id:discordId
      });
      if (error) throw error;
      // Optional Discord announcement webhook. Keep the webhook URL in Supabase secrets.
      const webhook = Deno.env.get("DISCORD_NEWS_WEBHOOK_URL");
      if (webhook) {
        await fetch(webhook, {
          method:"POST", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({content:`**${title.trim()}**\n${body.trim()}`})
        });
      }
      return Response.json({ message:"Aktualność opublikowana." }, { headers });
    }
    return Response.json({ message:"Nieobsługiwana operacja." }, { status:400, headers });
  } catch (e) {
    return Response.json({ message:String(e) }, { status:401, headers });
  }
});
