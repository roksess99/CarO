"use client";

import { useState, useTransition } from "react";
import {
  requestDelivery,
  type DeliveryAnswer,
} from "@/components/catalog/delivery-actions";

/**
 * De gebruikelijke levertijd, met een knop die de echte datum ophaalt.
 *
 * **Waarom niet gewoon de datum tonen.** Die aanroep kost een cent bij de
 * groothandel, en op de productpagina betaalden wij hem voor elke bezoeker —
 * ook voor de bot die 's nachts de hele catalogus afliep
 * (@docs/DECISIONS.md #47). Een crawler drukt niet op een knop; een klant
 * die echt wil weten wanneer zijn band er is wel.
 *
 * De teksten komen als prop uit de server en niet uit `useTranslations`: de
 * `product`-namespace gaat bewust niet mee naar de browser (#34), en de
 * uitkomst is één afgemaakte zin die de Server Action al heeft opgemaakt.
 */
export function DeliveryOnRequest({
  familySlug,
  partSlug,
  locale,
  typical,
  label,
  busyLabel,
  noDateLabel,
}: {
  familySlug: string;
  partSlug: string;
  locale: string;
  /** "Meestal binnen 2 tot 3 werkdagen bezorgd." */
  typical: string;
  /** "Wanneer is dit bezorgd?" */
  label: string;
  /** "Bezig met opzoeken…" */
  busyLabel: string;
  /** "De groothandel geeft voor dit artikel geen datum." */
  noDateLabel: string;
}) {
  const [antwoord, setAntwoord] = useState<DeliveryAnswer | null>(null);
  const [bezig, start] = useTransition();

  return (
    <div className="mt-2 text-sm">
      {/* `role="status"` zodat een schermlezer de nieuwe zin voorleest zonder
          dat de focus verspringt — de knop eronder verdwijnt namelijk. */}
      <p role="status">{antwoord?.text ?? typical}</p>

      {/* Geen datum betekent dat deze zin niet verandert. Dan moet er wél
          iets veranderen, anders lijkt de knop te haperen; daarom deze regel
          in plaats van een stil verdwijnende knop. */}
      {antwoord && !antwoord.exact && (
        <p className="mt-1 text-muted">{noDateLabel}</p>
      )}

      {antwoord === null && (
        <button
          type="button"
          // `disabled` mag hier: tijdens het ophalen valt er niets uit te
          // leggen, en de knop zegt zelf wat hij doet (.claude/rules/frontend.md).
          disabled={bezig}
          onClick={() =>
            start(async () => {
              setAntwoord(await requestDelivery(familySlug, partSlug, locale));
            })
          }
          className="mt-1 underline decoration-caro-orange decoration-2 underline-offset-4 disabled:no-underline disabled:text-muted"
        >
          {bezig ? busyLabel : label}
        </button>
      )}
    </div>
  );
}
