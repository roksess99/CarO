"use server";

import { isValidCartItem } from "@/lib/cart/cart";
import type { CartItem } from "@/lib/cart/types";
import { expectedDeliveryForAll } from "@/lib/catalog/delivery";
import { loadPartById } from "@/lib/catalog/lookup";
import type { Part } from "@/lib/catalog/types";
import { callerKey, withinLimit } from "@/lib/rate-limit";

/**
 * Twee remmen, want deze twee acties kosten verschillend.
 *
 * **Een Server Action is een eigen ingang**, net als een route handler: wie
 * het adres kent kan hem aanroepen met een zelfgemaakte wagen van vijftig
 * regels. Tot 2026-12-10 stond er niets omheen, en elke regel in zo'n wagen
 * is een aanroep bij de groothandel — bij `cartDelivery` zelfs een betaalde
 * (@docs/DECISIONS.md #47).
 *
 * De grenzen zijn ruim voor een mens: een wagen wordt opnieuw opgezocht bij
 * elke wijziging van aantal, en op het afrekenscherm nog eens.
 */
const OPZOEKEN = { bucket: "wagen-opzoeken", max: 120, windowMs: 60 * 60_000 };
const LEVERDATUM = { bucket: "wagen-leverdatum", max: 60, windowMs: 60 * 60_000 };

/**
 * Hoeveel regels we hoogstens uit één wagen behandelen.
 *
 * De winkelwagen van een mens heeft er een handvol. Zonder deze grens maakt
 * één aanroep er net zoveel bij de leverancier als de afzender wil, en dan
 * is de rem hierboven zinloos — precies het gat dat `/api/stats` ook had en
 * daar met `slice(0, 4)` gedicht is.
 */
const MAX_REGELS = 50;

// De wagen leeft client-side, dus de server weet niet wat erin zit. Deze
// Server Action zoekt precies de artikelen op die de klant heeft gekozen.
//
// Waarom niet de hele catalogus meesturen: /items geeft altijd één
// categorie per aanroep. Een artikel uit een ándere categorie zat dan niet
// in de lijst en verdween uit de wagen. Opzoeken op id kent dat probleem niet.
export async function lookupCartParts(items: unknown): Promise<Part[]> {
  if (!Array.isArray(items)) return [];
  // Input uit de browser: valideren voordat we ermee de API in gaan
  const valid = items
    .filter((item): item is CartItem => isValidCartItem(item))
    .slice(0, MAX_REGELS);
  if (valid.length === 0) return [];
  if (!withinLimit(await callerKey(), OPZOEKEN)) return [];

  const found = await Promise.all(
    valid.map((item) => loadPartById(item.family, item.partId)),
  );
  return found.filter((part): part is Part => part !== null);
}

/**
 * De verwachte leverdatum van de hele wagen, met de echte aantallen.
 *
 * Apart van `lookupCartParts`: prijzen moeten er zijn, een leverdatum is
 * extra. Mislukt dit, dan is het antwoord `null` en toont de wagen er niets
 * over — geen "onbekend", geen foutmelding. Een levertijd die je niet kunt
 * onderbouwen beloof je niet.
 *
 * Het aantal gaat mee, want de datum hangt ervan af: wie er meer bestelt dan
 * de goedkoopste groothandel heeft, schuift door naar de volgende met een
 * latere datum (GEMETEN 2026-10-03).
 */
export async function cartDelivery(items: unknown): Promise<string | null> {
  if (!Array.isArray(items)) return null;
  // Hier wordt niet afgekapt maar geweigerd, anders dan bij het opzoeken
  // hierboven: een datum over 50 van de 60 regels is een belofte over een
  // pakket dat nog niet compleet is, en dat is erger dan geen datum.
  if (items.length > MAX_REGELS) return null;
  const valid = items.filter((item): item is CartItem => isValidCartItem(item));
  if (valid.length === 0) return null;
  // Geweigerd door de rem is hetzelfde antwoord als "niets te melden": de
  // wagen hoort gewoon te werken, alleen zonder datum.
  if (!withinLimit(await callerKey(), LEVERDATUM)) return null;

  try {
    const lines = await Promise.all(
      valid.map(async (item) => {
        const part = await loadPartById(item.family, item.partId);
        return part ? { part, quantity: item.quantity } : null;
      }),
    );
    const found = lines.filter(
      (line): line is { part: Part; quantity: number } => line !== null,
    );
    if (found.length !== valid.length) return null;
    return await expectedDeliveryForAll(found);
  } catch {
    return null;
  }
}
