import { headers } from "next/headers";

export { withinLimit, type RateLimit } from "@/lib/limit";

/**
 * De snelheidsrem voor Server Actions en route handlers.
 *
 * De teller zelf staat in `lib/limit.ts` en wordt gedeeld met de
 * poortwachter in `proxy.ts`. Hier staat alleen wat `next/headers` nodig
 * heeft — dat module bestaat niet in de proxy.
 */

/** Het adres van de bezoeker, alleen om te tellen — het wordt niet bewaard */
export async function callerKey(): Promise<string> {
  const list = await headers();
  const forwarded = list.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || list.get("x-real-ip") || "onbekend";
}
