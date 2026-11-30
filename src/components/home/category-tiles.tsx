import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { ProductFamily } from "@/lib/catalog/families";

export interface CategoryTile {
  family: ProductFamily;
  slug: string;
  label: string;
  image: string;
}

/**
 * Beeldtegels naar de vier productfamilies.
 *
 * **Eén klik, geen tussenstap.** De tegels klapten tot 2026-09-17 uit naar
 * een paneel met de categorieën eronder; winkelkeuze van de eigenaar is dat
 * een klik op "Velgen" gewoon de velgenpagina opent, net als Onderdelen dat
 * altijd al deed. Dat paneel zette de klant voor een tweede keuze terwijl hij
 * er al één had gemaakt, en de categorieën die erin stonden staan op de
 * familiepagina zelf óók — daar als filterrij, met de producten er meteen
 * onder in plaats van achter nog een klik.
 *
 * Daarmee is dit weer een Server Component: geen state, geen JavaScript.
 */
export function CategoryTiles({ tiles }: { tiles: CategoryTile[] }) {
  return (
    // Vier families passen niet vullend in zes kolommen; die lieten de rij
    // links uitlijnen met een gat ernaast. Kolommen volgen het aantal tegels,
    // met een maximumbreedte zodat ze gecentreerd staan.
    // Vier families, dus vier kolommen vanaf md en twee op een telefoon. Over
    // de volle breedte en links uitgelijnd, net als de rest van de pagina:
    // gecentreerd in 56rem stonden ze als een eiland naast een links
    // uitgelijnde kop (#39).
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {tiles.map((tile) => (
        <li key={tile.family}>
          <Link
            href={{ pathname: "/[family]", params: { family: tile.slug } }}
            className="group snap flex h-full w-full flex-col overflow-hidden rounded-tile border border-border bg-background text-start hover:border-caro-orange"
          >
            <span className="relative block aspect-4/3 overflow-hidden bg-surface">
              <Image
                src={tile.image}
                alt=""
                fill
                sizes="(min-width: 1280px) 19rem, (min-width: 768px) 24vw, 46vw"
                className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            </span>
            {/* De naam in het kopfont, met een oranje streep die bij hover
                uitloopt: de enige beweging op de tegel, en hij antwoordt op
                de muis in plaats van uit zichzelf te bewegen. */}
            <span className="flex flex-1 items-center justify-between gap-2 border-t-2 border-caro-orange/0 px-3 py-3 group-hover:border-caro-orange md:px-4">
              <span className="font-display text-xl font-semibold md:text-2xl">
                {tile.label}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5 shrink-0 text-muted group-hover:text-foreground"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m9 6 6 6-6 6" />
              </svg>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
