"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { CategoryOptions } from "@/lib/admin/catalog-options";
import { PART_KINDS } from "@/lib/admin/part-kinds";
import type { ProductFamily } from "@/lib/catalog/families";
import { measureCost } from "@/lib/prices/measure-cost";
import { addRule, type RuleResult } from "./actions";

const labelClass = "mb-1 block text-sm font-medium";
const inputClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-base text-foreground";
const selectClass = `${inputClass} bg-background text-foreground`;

const FAMILIES: ReadonlyArray<{ value: ProductFamily; label: string }> = [
  { value: "onderdelen", label: "Onderdelen" },
  { value: "banden", label: "Banden" },
  { value: "velgen", label: "Velgen" },
  { value: "toebehoren", label: "Toebehoren" },
];

/**
 * Een voorzet voor de datumvelden, gerekend vanaf de dag die de **server**
 * meegeeft.
 *
 * Hier stond `new Date()`. Dat draait twee keer — op de server bij het
 * renderen en in de browser bij het hydrateren — en de uitkomst hoeft niet
 * gelijk te zijn: rond middernacht niet, en bij een afwijkende tijdzone op het
 * apparaat ook niet. Dan staat er in de HTML een andere datum dan React
 * verwacht, en dat is precies het soort stille mismatch dat in deze console al
 * eens als React-fout 418 voorbijkwam. Eén datum, van één klok.
 */
function dayFrom(iso: string, offsetDays = 0): string {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + offsetDays);
  // Lokale velden, niet `toISOString()`: die zet om naar UTC en schuift in de
  // zomer een dag terug.
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const amount = new Intl.NumberFormat("nl-NL");
const nightFormat = new Intl.DateTimeFormat("nl-NL", {
  day: "numeric",
  month: "long",
});

export function RuleForm({
  categories,
  planAheadDays,
  todayIso,
}: {
  categories: CategoryOptions;
  planAheadDays: number;
  /** De dag van de server, als `jjjj-mm-dd` — zie `dayFrom` */
  todayIso: string;
}) {
  const [state, action, pending] = useActionState<RuleResult, FormData>(
    addRule,
    undefined,
  );
  // Alle velden staan in state, ook de tekstvelden. React maakt een formulier
  // na een Server Action namelijk leeg, óók als die action een fout teruggaf —
  // dan stond de beheerder opnieuw alles in te tikken, en het keuzemenu sprong
  // terug naar "de hele productgroep" terwijl het artikelveld bleef staan.
  const [family, setFamily] = useState<ProductFamily>("banden");
  const [scope, setScope] = useState("family");
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState("");
  const [percent, setPercent] = useState("10");
  const [startsAt, setStartsAt] = useState(dayFrom(todayIso));
  const [endsAt, setEndsAt] = useState(dayFrom(todayIso, 7));

  const options = categories[family];
  // Bij een categoriekorting moet er iets gekozen staan; anders stuurt het
  // formulier een lege waarde mee omdat de browser de eerste optie wél toont.
  const categoryValue =
    options.some((option) => option.slug === target) ? target : (options[0]?.slug ?? "");
  const kindValue = PART_KINDS.some((kind) => kind.id === target)
    ? target
    : PART_KINDS[0].id;

  // Onderdelen kennen geen losse categoriekorting (zie catalog-options.ts);
  // daar staat "één soort onderdeel" voor in de plaats, met hetzelfde
  // soortnummer als bij de prijsregels. Blijft een keuze staan terwijl de
  // beheerder van productgroep wisselt, dan wijst hij naar iets wat in deze
  // groep niet kan — dus schuift hij mee naar het dichtstbijzijnde dat wél
  // kan, in plaats van stil te blijven staan.
  const isParts = family === "onderdelen";
  const canPickCategory = options.length > 0;
  const effectiveScope =
    scope === "category" && !canPickCategory
      ? isParts
        ? "kind"
        : "family"
      : scope === "kind" && !isParts
        ? canPickCategory
          ? "category"
          : "family"
        : scope;

  // Wat deze actie de nachtelijke prijsmeting kost bij de leverancier. Alleen
  // bij een hele productgroep; zie `measureCost` voor waarom niet bij de rest.
  const cost = measureCost({
    family,
    scope: effectiveScope,
    startsAt,
    endsAt,
    planAheadDays,
    today: new Date(`${todayIso}T00:00:00`),
  });

  // React maakt het formulier leeg zodra een Server Action klaar is, ook bij
  // een foutmelding. Tekstvelden herstelt het daarbij naar wat erin stond,
  // maar een keuzemenu valt terug op de optie die bij het laden gekozen was:
  // na een mislukte poging stond er "de hele productgroep" terwijl het
  // artikelveld nog open stond. Dan liegt het scherm over wat er verstuurd
  // wordt, dus zetten we de menu's na elk antwoord terug op de waarde die we
  // zelf bijhouden. (GEMETEN 2026-09-17 in Chrome.)
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const set = (name: string, value: string) => {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLSelectElement) field.value = value;
    };
    set("family", family);
    set("scope", effectiveScope);
    if (effectiveScope === "category") set("target", categoryValue);
    if (effectiveScope === "kind") set("target", kindValue);
  }, [state, family, effectiveScope, categoryValue, kindValue]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="label" className={labelClass}>
          Naam van de actie
        </label>
        <input
          id="label"
          name="label"
          required
          maxLength={120}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Winteractie remschijven"
          className={inputClass}
        />
        <p className="mt-1 text-xs text-muted">
          Alleen voor jezelf; de klant ziet deze naam niet.
        </p>
      </div>

      <div>
        <label htmlFor="family" className={labelClass}>
          Productgroep
        </label>
        <select
          id="family"
          name="family"
          value={family}
          onChange={(event) => {
            setFamily(event.target.value as ProductFamily);
            // Anders blijft een categorie van de vorige productgroep staan
            setTarget("");
          }}
          className={selectClass}
        >
          {FAMILIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="scope" className={labelClass}>
          Geldt op
        </label>
        <select
          id="scope"
          name="scope"
          value={effectiveScope}
          onChange={(event) => {
            setScope(event.target.value);
            setTarget("");
          }}
          className={selectClass}
        >
          <option value="family">De hele productgroep</option>
          {canPickCategory && <option value="category">Eén categorie</option>}
          {isParts && <option value="kind">Eén soort onderdeel</option>}
          <option value="part">Eén artikel</option>
        </select>
        {isParts && (
          <p className="mt-1 text-xs text-muted">
            Bij onderdelen kan een korting niet op een categorie: die
            categorieën hangen aan een auto, en een artikel dat via zoeken
            binnenkomt heeft er geen. Kies daarom het soort onderdeel.
          </p>
        )}
      </div>

      {effectiveScope === "kind" && (
        <div className="sm:col-span-2">
          <label htmlFor="target-kind" className={labelClass}>
            Welk soort onderdeel
          </label>
          <select
            id="target-kind"
            name="target"
            value={kindValue}
            onChange={(event) => setTarget(event.target.value)}
            className={selectClass}
          >
            {PART_KINDS.map((kind) => (
              <option key={kind.id} value={kind.id}>
                {kind.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            Het soort staat op het artikel zelf, dus de korting geldt overal —
            ook bij zoeken en bij het afrekenen.
          </p>
        </div>
      )}

      {effectiveScope === "category" && (
        <div className="sm:col-span-2">
          <label htmlFor="target-category" className={labelClass}>
            Welke categorie
          </label>
          <select
            id="target-category"
            name="target"
            value={categoryValue}
            onChange={(event) => setTarget(event.target.value)}
            className={selectClass}
          >
            {options.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {effectiveScope === "part" && (
        <div className="sm:col-span-2">
          <label htmlFor="target-part" className={labelClass}>
            Welk artikel
          </label>
          <input
            id="target-part"
            name="target"
            required
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className={inputClass}
            placeholder="818336 of de link van de productpagina"
          />
          <p className="mt-1 text-xs text-muted">
            Het artikelnummer, of plak gewoon de link van de productpagina. Ik
            zoek het artikel op en noem de naam terug, zodat je ziet dat je de
            goede te pakken hebt.
          </p>
        </div>
      )}

      <div>
        <label htmlFor="percent" className={labelClass}>
          Korting in procenten
        </label>
        <input
          id="percent"
          name="percent"
          type="number"
          min={1}
          max={70}
          value={percent}
          onChange={(event) => setPercent(event.target.value)}
          required
          className={`${inputClass} tabular-nums`}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="startsAt" className={labelClass}>
            Van
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="date"
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
            required
            className={`${inputClass} tabular-nums`}
          />
        </div>
        <div>
          <label htmlFor="endsAt" className={labelClass}>
            Tot en met
          </label>
          <input
            id="endsAt"
            name="endsAt"
            type="date"
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
            required
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      {cost && (
        <div className="sm:col-span-2 border-t-2 border-t-caro-orange bg-surface p-4">
          <p className="text-sm font-semibold">Wat deze actie kost aan meetwerk</p>
          <p className="mt-1 text-sm text-muted">
            Voor de doorgestreepte van-prijs meet de winkel elke nacht de hele
            productgroep bij de groothandel:{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {amount.format(cost.partsPerNight)} artikelen
            </span>{" "}
            per nacht, {cost.nights}{" "}
            {cost.nights === 1 ? "nacht" : "nachten"} lang — vanaf{" "}
            {nightFormat.format(cost.firstNight)}. Samen{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {amount.format(cost.total)} opgevraagde artikelen
            </span>
            .
          </p>
          <p className="mt-2 text-xs text-muted">
            Het meten begint {planAheadDays} dagen vóór de startdatum, want de
            van-prijs is de laagste prijs van de dertig dagen daarvóór. Rekent
            je groothandel per artikel af, dan is dít het getal op je factuur.
            Eén categorie in plaats van de hele groep scheelt het meeste.
          </p>
        </div>
      )}

      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-caro-orange px-5 py-2.5 font-semibold text-caro-ink disabled:opacity-60"
        >
          {pending ? "Bezig…" : "Actie aanzetten"}
        </button>
        <div role="status" aria-live="polite">
          {state && "error" in state && (
            <span className="text-sm text-danger">{state.error}</span>
          )}
          {state && "ok" in state && (
            <span className="text-sm text-muted">{state.ok}</span>
          )}
        </div>
      </div>
    </form>
  );
}
