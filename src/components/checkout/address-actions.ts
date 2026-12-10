"use server";

import { type AddressLookup, lookupAddress } from "@/lib/address/postcode-data";
import { callerKey, withinLimit } from "@/lib/rate-limit";

/**
 * Dertig per uur. Een klant vult één bezorgadres in, hooguit twee.
 *
 * De dienst erachter is gratis en vraagt geen sleutel, dus er is hier geen
 * rekening te beschermen — wél een partij die ons anders terecht afsluit, en
 * een opzoekmachine die van postcode plus huisnummer een adressenlijst maakt.
 */
const LIMIT = { bucket: "postcode", max: 30, windowMs: 60 * 60_000 };

/**
 * Straat en plaats opzoeken vanuit het afrekenformulier.
 *
 * De tussenstap bestaat om twee redenen. De adressendienst wordt zo vanaf
 * **onze** server bevraagd in plaats van vanuit de browser van de klant — die
 * zou anders zijn IP-adres én zijn adres afgeven aan een partij waar hij niets
 * mee te maken heeft. En wat hier binnenkomt is invoer uit de browser, dus het
 * wordt gekeurd voordat het de adapter in gaat.
 */
export async function lookupAddressAction(
  postcode: unknown,
  houseNumber: unknown,
): Promise<AddressLookup> {
  if (typeof postcode !== "string" || typeof houseNumber !== "string") {
    return { ok: false, error: "invalidInput" };
  }
  // Ruime bovengrens tegen onzin; de vorm zelf keurt de adapter
  if (postcode.length > 20 || houseNumber.length > 20) {
    return { ok: false, error: "invalidInput" };
  }
  // `unavailable` en niet `invalidInput`: het adres is niet fout, wij kijken
  // alleen even niet meer. Het formulier zegt dan dat de klant straat en
  // plaats zelf invult — precies wat er ook gebeurt als de dienst wegvalt
  // (@docs/DECISIONS.md #11: het is een gemak, geen voorwaarde).
  if (!withinLimit(await callerKey(), LIMIT)) {
    return { ok: false, error: "unavailable" };
  }
  return lookupAddress(postcode, houseNumber);
}
