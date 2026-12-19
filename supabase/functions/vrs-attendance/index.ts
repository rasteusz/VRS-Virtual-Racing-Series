import { corsHeaders, getDiscordUser, discordMemberHasRole, supabaseAdmin } from "../_shared/discord.ts";

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("Origin") || "*");
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  try {
    const { discordId } = await getDiscordUser(req);
    if (!(await discordMemberHasRole(discordId))) {
      return Response.json({ message:"Wymagana jest rola kierowcy na Discordzie." }, { status:403, headers });
    }
    const { race_id, status } = await req.json();
    if (!race_id || !["present","absent","unsure"].includes(status)) {
      return Response.json({ message:"Nieprawidłowe dane." }, { status:400, headers });
    }
    const { data:race, error:raceError } = await supabaseAdmin.from("races").select("id,attendance_deadline").eq("id",race_id).single();
    if (raceError || !race) return Response.json({ message:"Nie znaleziono wyścigu." }, { status:404, headers });
    if (race.attendance_deadline && new Date(race.attendance_deadline) < new Date()) {
      return Response.json({ message:"Termin zgłoszeń minął." }, { status:400, headers });
    }
    const { error } = await supabaseAdmin.from("attendance").upsert({
      race_id, discord_user_id:discordId, status, updated_at:new Date().toISOString()
    }, { onConflict:"race_id,discord_user_id" });
    if (error) throw error;
    return Response.json({ message:"Obecność została zapisana." }, { headers });
  } catch (e) {
    return Response.json({ message:String(e) }, { status:401, headers });
  }
});
