import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

export async function getDiscordUser(req: Request) {
  const auth = req.headers.get("Authorization");
  if (!auth) throw new Error("Missing authorization");
  const token = auth.replace("Bearer ", "");
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) throw new Error("Not authenticated");
  const user = data.user;
  // Supabase Discord provider stores provider identity in user identities.
  const identity = user.identities?.find((i: any) => i.provider === "discord");
  const discordId =
    identity?.identity_data?.sub ||
    identity?.identity_data?.provider_id ||
    user.user_metadata?.sub ||
    user.user_metadata?.provider_id;
  if (!discordId) throw new Error("Discord identity unavailable");
  return { user, discordId: String(discordId) };
}

export async function discordMemberHasRole(discordId: string) {
  const guildId = Deno.env.get("DISCORD_GUILD_ID");
  const roleId = Deno.env.get("DISCORD_DRIVER_ROLE_ID");
  const botToken = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!guildId || !roleId || !botToken) throw new Error("Discord server configuration missing");
  const response = await fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`, {
    headers: { Authorization: `Bot ${botToken}` }
  });
  if (!response.ok) return false;
  const member = await response.json();
  return Array.isArray(member.roles) && member.roles.includes(roleId);
}

export function corsHeaders(origin: string) {
  const allowed = Deno.env.get("SITE_ORIGIN") || "*";
  return {
    "Access-Control-Allow-Origin": allowed === "*" ? origin : allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
}
