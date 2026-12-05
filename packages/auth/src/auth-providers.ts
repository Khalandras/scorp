export type AuthProviderId = "discord" | "twitch";

export function isAuthProviderConfigured(provider: AuthProviderId): boolean {
  if (provider === "discord") {
    return Boolean(
      process.env.DISCORD_CLIENT_ID?.trim() && process.env.DISCORD_CLIENT_SECRET?.trim(),
    );
  }
  return Boolean(
    process.env.TWITCH_CLIENT_ID?.trim() && process.env.TWITCH_CLIENT_SECRET?.trim(),
  );
}

export function getConfiguredAuthProviders(): AuthProviderId[] {
  const providers: AuthProviderId[] = [];
  if (isAuthProviderConfigured("discord")) providers.push("discord");
  if (isAuthProviderConfigured("twitch")) providers.push("twitch");
  return providers;
}
