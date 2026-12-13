import { useTranslations } from "next-intl";
import { ProductCard } from "@/components/product-card";
import type { Part } from "@/lib/catalog/types";

/**
 * `priorityCount`: hoeveel kaarten vanaf de top hun foto met voorrang laden.
 * Alleen waar de lijst de hoofdinhoud boven de vouw is: de eerste kaarten
 * daar zijn de LCP-kandidaat, en `loading="lazy"` start die pas na de
 * lay-out. Twee is wat op een telefoon boven de vouw past; meer laat de
 * foto's met elkaar concurreren.
 */
export function ProductGrid({
  parts,
  priorityCount = 0,
}: {
  parts: Part[];
  priorityCount?: number;
}) {
  const t = useTranslations("product");

  if (parts.length === 0) {
    return <p className="text-muted">{t("empty")}</p>;
  }

  return (
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
      {parts.map((part, index) => (
        <li key={part.id}>
          <ProductCard part={part} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
