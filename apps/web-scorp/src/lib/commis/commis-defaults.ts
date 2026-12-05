export const COMMIS_DEFAULT_LOCATION = "MRPD";

export function resolveCommisPresenceLocation(_placeForm?: string | null): {
  location: string;
  unitOrAgency: string | null;
} {
  return { location: COMMIS_DEFAULT_LOCATION, unitOrAgency: null };
}