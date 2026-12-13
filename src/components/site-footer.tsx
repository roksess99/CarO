import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { CompanyDetails } from "@/components/company-details";
import { Link } from "@/i18n/navigation";
import { familySlug, PRODUCT_FAMILIES } from "@/lib/catalog/families";
import { CAR_MAKES, PART_BRANDS, POPULAR_PARTS } from "@/lib/footer-links";
import { TYPICAL_DELIVERY_WORKDAYS } from "@/lib/shipping";

/**
 * Vervoerders waarmee we verzenden.
 *
 * De logo's staan op een witte tegel: het zijn merkbeelden met vaste kleuren
 * (PostNL-oranje, DHL-rood op geel, DPD-rood) die op onze donkere
 * achtergrond onleesbaar worden. Wit is ook wat de merkrichtlijnen van deze
 * vervoerders voorschrijven.
 *
 * Let op: dit is beeldmateriaal van derden. Het hoort pas op een live shop
 * te staan als de vervoerdersovereenkomst rond is — zie de tekst eronder,
 * die dat voorbehoud maakt.
 */
const CARRIERS = [
  { name: "PostNL", logo: "/vervoerders/postnl.jpg" },
  { name: "DHL", logo: "/vervoerders/dhl.png" },
  { name: "DPD", logo: "/vervoerders/dpd.png" },
] as const;

const linkClass =
  "text-muted underline-offset-4 hover:text-foreground hover:underline";

/**
 * De bouwer van de site, onderaan onder de copyrightregel.
 *
 * Een gewone `<a>` en niet de `Link` uit `@/i18n/navigation`: die zet er een
 * taalvoorvoegsel voor, en dit is geen pagina van deze winkel. In een nieuw
 * tabblad, zodat een klant de winkel niet verlaat; `rel="noopener"` hoort daar
 * standaard bij.
 *
 * Geen logo en geen beeld — dat zou een verzoek naar een server van een derde
 * zijn, en de winkel laadt niets van buiten (@docs/PRIVACY.md).
 */
const CREDIT_UTM =
  "utm_source=caroparts&utm_medium=referral&utm_campaign=footer-credit";

function creditHref(locale: string): string {
  return locale === "en"
    ? `https://nixlo.nl/en?${CREDIT_UTM}`
    : `https://nixlo.nl/?${CREDIT_UTM}`;
}

function Column({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="eyebrow text-xs text-foreground">{title}</h2>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </section>
  );
}

export function SiteFooter() {
  const t = useTranslations("footer");
  const tFamily = useTranslations("family");
  const tPart = useTranslations("partNames");
  const locale = useLocale();
  return (
    <footer className="mt-16 border-t border-border">
      {/* pb-28 op mobiel: de zwevende tabbalk hangt over de onderkant van
          het venster. De ruimte hoort hier en niet op <main>, want de footer
          is het laatste element op de pagina — anders verdwijnt juist deze
          regel met de bedrijfsgegevens erachter. */}
      <div className="site-container pt-12 pb-28 text-sm lg:pb-12">
        <nav
          aria-label={t("navLabel")}
          className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-5"
        >
          <Column title={t("serviceTitle")}>
            <li>
              <Link prefetch={false} href="/contact" className={linkClass}>
                {t("contactLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/reviews" className={linkClass}>
                {t("reviewsLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/returns" className={linkClass}>
                {t("returnsLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/faq" className={linkClass}>
                {t("faqLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/guides" className={linkClass}>
                {t("guidesLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/about" className={linkClass}>
                {t("aboutLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/terms" className={linkClass}>
                {t("termsLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/privacy" className={linkClass}>
                {t("privacyLink")}
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/cart" className={linkClass}>
                {t("cartLink")}
              </Link>
            </li>
          </Column>

          <Column title={t("assortmentTitle")}>
            {/* Bovenaan het assortiment: wie langs de hero scrolde moet de
                aanbiedingen alsnog kunnen vinden. De pagina zegt het eerlijk
                als er niets loopt. */}
            <li>
              <Link prefetch={false} href="/offers" className={linkClass}>
                {t("offersLink")}
              </Link>
            </li>
            {PRODUCT_FAMILIES.map((family) => (
              <li key={family}>
                <Link
        prefetch={false}
                  href={{
                    pathname: "/[family]",
                    params: { family: familySlug(family, locale) },
                  }}
                  className={linkClass}
                >
                  {tFamily(`${family}.title`)}
                </Link>
              </li>
            ))}
            <li>
              <Link prefetch={false} href="/my-car" className={linkClass}>
                {t("myCarLink")}
              </Link>
            </li>
          </Column>

          <Column title={t("makesTitle")}>
            {CAR_MAKES.map((make) => (
              <li key={make}>
                <Link
        prefetch={false}
                  href={{ pathname: "/my-car", query: { merk: make } }}
                  className={linkClass}
                >
                  {make}
                </Link>
              </li>
            ))}
            <li>
              <Link prefetch={false} href="/my-car" className={`${linkClass} font-semibold`}>
                {t("moreMakes")} ›
              </Link>
            </li>
          </Column>

          <Column title={t("brandsTitle")}>
            {PART_BRANDS.map((brand) => (
              <li key={brand}>
                <Link
        prefetch={false}
                  href={{ pathname: "/search", query: { q: brand } }}
                  className={linkClass}
                >
                  {brand}
                </Link>
              </li>
            ))}
          </Column>

          {/* Deze wijzen een groep aan in de onderdelenboom en niet een
              zoekterm: de leverancier gaf op "Remschijf" schroeven terug
              (de meetreeks staat in lib/footer-links.ts). Daarom mag het
              label hier wél vertaald worden, anders dan bij de merken. */}
          <Column title={t("popularTitle")}>
            {POPULAR_PARTS.map((part) => (
              <li key={part.key}>
                <Link
        prefetch={false}
                  href={{
                    pathname: "/[family]",
                    params: { family: familySlug("onderdelen", locale) },
                    query: { deel: part.key },
                  }}
                  className={linkClass}
                >
                  {tPart(part.label)}
                </Link>
              </li>
            ))}
          </Column>
        </nav>

        <div className="mt-12 grid gap-8 border-t border-border pt-8 sm:grid-cols-2">
          <section>
            <h2 className="eyebrow text-xs text-foreground">
              {t("paymentTitle")}
            </h2>
            {/* Geen tegel eromheen: het merkbeeld draagt zijn eigen gele
                achtergrond. Een witte kaart met rand erachter maakte er een
                sticker-in-een-lijstje van.

                **Hier stond ook het Mollie-blok.** Dat is 2026-10-09 weg: we
                betalen niet meer via Mollie, en het logo van een dienst die je
                niet gebruikt is een onwaarheid in je voettekst
                (@docs/DECISIONS.md #30). Een "Powered by Stripe"-badge komt
                er pas als het officiële bestand er is — zelf natekenen mag van
                geen enkele merkkit. */}
            {/* Alle drie even hoog (h-12) met 12px ertussen. Dat is wat de
                merkhouders vragen: Google wil zijn mark niet kleiner dan de
                andere en een vrije ruimte van een halve "G", Apple een kwart
                van de hoogte en geen gedeelde rand met een ander beeld.
                Bestanden onbewerkt uit hun eigen kits (LEESMIJ.md,
                @docs/DECISIONS.md #43). Kaartmerken staan er nog niet: Visa
                en Mastercard vragen eerst een akkoord met hun voorwaarden. */}
            <ul className="mt-4 flex flex-wrap items-center gap-3">
              <li>
                {/* iDEAL en Wero leveren maar één versie: geel. Die staat
                    goed op beide thema's en mag van hun merkrichtlijnen ook
                    niet omgekleurd worden. */}
                <Image
                  src="/betaalmethodes/ideal-wero.svg"
                  alt={t("idealWeroAlt")}
                  width={480}
                  height={182}
                  className="h-12 w-auto"
                />
              </li>
              <li>
                <Image
                  src="/betaalmethodes/apple-pay.svg"
                  alt={t("applePayAlt")}
                  width={166}
                  height={106}
                  className="h-12 w-auto"
                />
              </li>
              <li>
                <Image
                  src="/betaalmethodes/google-pay.svg"
                  alt={t("googlePayAlt")}
                  width={1094}
                  height={742}
                  // Het bestand van Google draagt zijn eigen vrije ruimte: de
                  // pil vult maar 54% van de hoogte (GEMETEN met getBBox,
                  // 400 van 742). Op h-12 was hij zichtbaar de helft van de
                  // andere, en Google eist "niet kleiner dan andere merken".
                  // Daarom 88px hoog, zodat de pil zelf 48px is, en -20px
                  // marge om die ingebouwde rand terug te nemen. Het bestand
                  // blijft onbewerkt.
                  className="-m-5 h-22 w-auto max-w-none"
                />
              </li>
            </ul>
            <p className="mt-3 text-muted">{t("paymentNote")}</p>
          </section>

          <section>
            <h2 className="eyebrow text-xs text-foreground">
              {t("shippingTitle")}
            </h2>
            <ul className="mt-4 flex flex-wrap items-center gap-2">
              {CARRIERS.map((carrier) => (
                <li
                  key={carrier.name}
                  className="flex h-12 w-24 items-center justify-center rounded-md border border-border bg-white p-2"
                >
                  <Image
                    src={carrier.logo}
                    alt={carrier.name}
                    width={96}
                    height={48}
                    className="h-full w-full object-contain"
                  />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-muted">{t("shippingPending")}</p>
          </section>
        </div>

        <div className="mt-8 grid gap-8 border-t border-border pt-8 text-muted sm:grid-cols-2">
          <section>
            <h2 className="eyebrow text-xs text-foreground">
              {t("termsTitle")}
            </h2>
            <ul className="mt-4 space-y-2">
              <li>{t("vat")}</li>
              <li>{t("shipping")}</li>
              <li>{t("delivery", TYPICAL_DELIVERY_WORKDAYS)}</li>
              <li>{t("withdrawal")}</li>
            </ul>
          </section>

          <section>
            <h2 className="eyebrow text-xs text-foreground">
              {t("contactTitle")}
            </h2>
            <CompanyDetails className="mt-4" showAddress={false} />
          </section>
        </div>

        {/* Onder elkaar en links uitgelijnd, niet naast elkaar aan de
            rechterkant. GEMETEN op 375px: de zwevende knop "Terug naar boven"
            staat `fixed end-4` en dekte het woord "Nixlo" volledig af. Die
            knop hangt aan het venster, dus hij schuift niet mee met de
            container — op elke breedte waar de container tot aan de rand
            loopt zou het opnieuw botsen. */}
        <div className="mt-8 space-y-1 border-t border-border pt-6 text-muted">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <p>
            {t.rich("credit", {
              nixlo: (chunks) => (
                <a
                  href={creditHref(locale)}
                  target="_blank"
                  rel="noopener"
                  className="underline-offset-4 hover:text-foreground hover:underline"
                >
                  {chunks}
                </a>
              ),
            })}
          </p>
        </div>
      </div>
    </footer>
  );
}
