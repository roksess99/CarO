"use server";

import { lookupCartParts } from "@/components/cart/actions";
import { getPathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { isValidCartItem } from "@/lib/cart/cart";
import { COMPANY } from "@/lib/company";
import { maxOrderable } from "@/lib/cart/stock";
import type { CartItem } from "@/lib/cart/types";
import { expectedDeliveryForAll } from "@/lib/catalog/delivery";
import type { Part } from "@/lib/catalog/types";
import { buildOrderDocument } from "@/lib/checkout/order-document";
import { validateCheckoutDetails } from "@/lib/checkout/schema";
import {
  checkCode,
  codeBaseCents,
  type CodeRejection,
} from "@/lib/discounts/codes";
import { mailIsConfigured } from "@/lib/mail";
import { paymentProvider } from "@/lib/payments";
import { saveOrder } from "@/lib/orders/store";
import { bump } from "@/lib/stats/store";
import type { StoredOrder } from "@/lib/orders/types";
import { SITE_URL } from "@/lib/site";
import { callerKey, withinLimit } from "@/lib/rate-limit";

/** Zie de opmerking bij de aanroep: bewust pas ná de adrescontrole */
const BETAAL_LIMIT = { bucket: "betalen", max: 20, windowMs: 60 * 60_000 };

/**
 * De bestelling aanmaken en de klant naar het betaalscherm sturen.
 *
 * **Alle bedragen worden hier opnieuw uitgerekend.** De winkelwagen leeft in
 * `localStorage` en is dus door de klant aan te passen; wat de browser
 * meestuurt zijn alleen artikel-id's en aantallen. Prijs en naam komen vers uit
 * de catalogus, en het bedrag dat naar de betaaldienst gaat komt uit dat verse
 * document.
 */

export type StartPaymentResult =
  | { ok: true; checkoutUrl: string }
  | {
      ok: false;
      error:
        | "invalidDetails"
        | "emptyCart"
        | "notConfigured"
        | "failed"
        | "code"
        | "stock";
      fieldErrors?: Record<string, string>;
      /** Alleen bij `code`: waarom de kortingscode het niet deed */
      codeReason?: CodeRejection;
    };

/**
 * Hoe lang de leverdatum de betaalknop mag ophouden.
 *
 * De datum komt van de groothandel en die aanroep kan traag zijn. Hij is
 * prettig om op de factuur te hebben, maar niemand hoort op een betaalknop te
 * wachten voor een schatting: duurt het langer, dan gaat de bestelling door
 * zónder datum. In de praktijk kost het niets — de winkelwagen en het
 * afrekenscherm hebben dezelfde vraag al gesteld en het antwoord staat een
 * uur in het geheugen van de server (lib/catalog/delivery.ts).
 */
const DELIVERY_BUDGET_MS = 2500;

/** Willekeurig teken voor de terugkeer-URL, zie StoredOrder.accessToken */
function accessToken(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

/**
 * **Stripe neemt geen webhook-URL per betaling aan**: het adres staat in zijn
 * dashboard. Deze waarde wordt dus genegeerd, en lokaal testen gaat met
 * `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
 *
 * Hij staat er nog omdat de naad hem draagt (`CreatePaymentInput.webhookUrl`):
 * Mollie eiste een publiek bereikbare URL en weigerde het aanmaken van de
 * betaling als hij naar localhost wees. Komt er ooit weer zo'n dienst, dan is
 * dit de plek — inclusief de les die erin zit: de keuze hangt aan de
 * **hostnaam**, niet aan het protocol. Stond hier "alleen bij https", dan gaf
 * een `NEXT_PUBLIC_SITE_URL` die per ongeluk op `http://` staat een winkel waar
 * nooit een webhook werd geregistreerd — zonder één foutmelding.
 */
function webhookUrl(provider: string): string | undefined {
  const { hostname } = new URL(SITE_URL);
  const local =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname.endsWith(".local");
  return local ? undefined : `${SITE_URL}/api/${provider}/webhook`;
}

function resolveLocale(value: unknown): Locale {
  return routing.locales.includes(value as Locale)
    ? (value as Locale)
    : routing.defaultLocale;
}

export async function startPayment(
  rawDetails: unknown,
  rawItems: unknown,
  rawLocale: unknown,
  rawCode?: unknown,
): Promise<StartPaymentResult> {
  // Zonder betaalsleutel of zonder mail is bestellen niet af te maken. Dat nu
  // zeggen is eerlijker dan de klant laten betalen en daarna geen bevestiging
  // kunnen sturen.
  const payments = paymentProvider();
  if (!payments.isConfigured() || !mailIsConfigured()) {
    return { ok: false, error: "notConfigured" };
  }

  const details = validateCheckoutDetails(rawDetails);
  if (!details.success) {
    return {
      ok: false,
      error: "invalidDetails",
      fieldErrors: details.fieldErrors as Record<string, string>,
    };
  }

  if (!Array.isArray(rawItems)) return { ok: false, error: "emptyCart" };
  const items = rawItems.filter((item): item is CartItem => isValidCartItem(item));
  if (items.length === 0) return { ok: false, error: "emptyCart" };

  // **De rem staat hier en niet bovenaan**: een klant die zijn adres verkeerd
  // invult hoort geen poging te verspelen. Vanaf dit punt wordt het menens —
  // prijzen opnieuw ophalen bij de leverancier, een rij in `orders`, een
  // sessie bij Stripe. Twintig per uur is ver voorbij wat een mens nodig
  // heeft, ook met een mislukte betaling die hij opnieuw probeert.
  if (!withinLimit(await callerKey(), BETAAL_LIMIT)) {
    return { ok: false, error: "failed" };
  }

  const locale = resolveLocale(rawLocale);

  try {
    const parts = await lookupCartParts(items);
    const partById = new Map(parts.map((part) => [part.id, part]));

    // Alleen artikelen die de catalogus nu nog kent: een tussentijds vervallen
    // artikel mag niet meebetaald worden. `available` en `entries` blijven
    // gelijk oplopen — de beheerdersmail koppelt regel n aan artikel n.
    const available: CartItem[] = [];
    // Welke regels een eigen actie hebben; de kortingscode telt daar niet over
    const codeLines: {
      priceCents: number;
      quantity: number;
      discountPercent?: number;
    }[] = [];
    // Meer bestellen dan er bij de groothandel ligt kan niet doorgaan. De
    // getoonde prijs is die van één groothandel; de rest zou duurder ingekocht
    // moeten worden en dat verschil betaalt de winkel (lib/cart/stock.ts).
    // Zelfde keuze als bij een vervallen kortingscode: niet stilletjes
    // aanpassen maar weigeren, want de klant zag een andere bestelling. De
    // winkelwagen zegt per regel wat er aan de hand is.
    const tooMany = items.some((item) => {
      const part = partById.get(item.partId);
      return part !== undefined && item.quantity > maxOrderable(part);
    });
    if (tooMany) return { ok: false, error: "stock" };

    // Waar de leverdatum over gaat: hetzelfde artikel en hetzelfde aantal als
    // de klant zag, dus met de prijs uit dezelfde aanbieding.
    const deliveryLines: { part: Part; quantity: number }[] = [];
    const entries = items.flatMap((item) => {
      const part = partById.get(item.partId);
      if (!part) return [];
      available.push(item);
      deliveryLines.push({ part, quantity: item.quantity });
      codeLines.push({
        priceCents: part.priceCents,
        quantity: item.quantity,
        discountPercent: part.discountPercent,
      });
      return [
        {
          name: part.name,
          brand: part.brand,
          oeNumber: part.oeNumber,
          priceCents: part.priceCents,
          quantity: item.quantity,
        },
      ];
    });
    if (entries.length === 0) return { ok: false, error: "emptyCart" };

    // De code wordt hier opnieuw gekeurd, met prijzen die de server zelf heeft
    // opgehaald. Wat de browser meestuurt is alleen de tekst van de code.
    // Klopt hij niet meer, dan gaat de betaling NIET door: de klant zag een
    // bedrag met korting en mag niet zonder waarschuwing het volle bedrag
    // afrekenen.
    const typedCode = typeof rawCode === "string" ? rawCode.trim() : "";
    let discount: { code: string; percent: number; grossCents: number } | undefined;
    let discountCodeId: number | undefined;

    if (typedCode) {
      const check = await checkCode({
        code: typedCode,
        email: details.data.email,
        baseGrossCents: codeBaseCents(codeLines),
      });
      if (!check.ok) {
        return { ok: false, error: "code", codeReason: check.reason };
      }
      discount = {
        code: check.code.code,
        percent: check.code.percent,
        grossCents: check.discountGrossCents,
      };
      discountCodeId = check.code.id;
    }

    // De laatste datum over alle regels, met een tijdslimiet eromheen. De
    // aanroep gaat door nadat de limiet verstrijkt — dan vult hij de cache
    // alsnog — maar het document wacht er niet op.
    const deliveryExpected = await Promise.race([
      expectedDeliveryForAll(deliveryLines),
      new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), DELIVERY_BUDGET_MS);
      }),
    ]);

    const document = buildOrderDocument({
      details: details.data,
      entries,
      discount,
      deliveryExpected,
    });
    const token = accessToken();
    const returnPath = getPathname({ locale, href: "/checkout/status" });
    const redirectUrl = `${SITE_URL}${returnPath}?ref=${encodeURIComponent(document.reference)}&t=${token}`;

    // Geteld op de server: dit is het moment dat er werkelijk een betaling
    // wordt aangemaakt. In de browser zou deze telling te spammen zijn.
    await bump("payment_start");

    const hook = webhookUrl(payments.name);
    const payment = await payments.createPayment({
      amountCents: document.totalGrossCents,
      description: `${COMPANY.name} bestelling ${document.reference}`,
      redirectUrl,
      ...(hook ? { webhookUrl: hook } : {}),
      // Alleen wat nodig is om de bestelling terug te vinden. Naam, adres en
      // artikelen horen niet in het dashboard van de betaaldienst.
      metadata: { reference: document.reference, token },
      locale,
    });

    if (!payment.checkoutUrl) return { ok: false, error: "failed" };

    const order: StoredOrder = {
      reference: document.reference,
      accessToken: token,
      createdAt: new Date().toISOString(),
      status: "awaiting_payment",
      locale,
      paymentId: payment.id,
      paymentMethod: payment.method,
      paidAt: null,
      notifiedAt: null,
      document,
      ...(discountCodeId === undefined ? {} : { discountCodeId }),
      items: available,
    };
    // Opslaan vóór de doorverwijzing: staat de bestelling er niet, dan vindt de
    // webhook straks niets terug en is de betaling niet te koppelen.
    await saveOrder(order);

    return { ok: true, checkoutUrl: payment.checkoutUrl };
  } catch (error) {
    // Nooit klantgegevens of een betaal-id in de log; alleen dat het misging
    console.error(
      "Betaling starten mislukt:",
      error instanceof Error ? error.message : "onbekende fout",
    );
    return { ok: false, error: "failed" };
  }
}
