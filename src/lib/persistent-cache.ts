import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
} from "node:fs";
import path from "node:path";

/**
 * De cache van Next laten een deploy overleven.
 *
 * ---------------------------------------------------------------------------
 * WAAROM — GEZIEN IN DE DEPLOYLOG VAN HOSTINGER, 2026-12-13
 * ---------------------------------------------------------------------------
 *
 * Elke deploy is een nieuwe versiemap ("Copying build output to version …",
 * "Switching current to the new version"). Daarmee begint `.next/cache` leeg,
 * en dat is precies de situatie die de eerste bezoeker van elke categorie
 * zes tot vierentwintig seconden laat wachten (@docs/DECISIONS.md #32, #36):
 * de fetch-cache met de leveranciersantwoorden én de cache met omgezette
 * AVIF-foto's. Dat een deploy de cache leegt is afgeleid uit die log en niet
 * apart gemeten.
 *
 * Next kent geen instelling voor de plek van die map, en een eigen
 * `cacheHandler` moet ISR-pagina's, fetch-antwoorden en afbeeldingen allemaal
 * zelf (de)serialiseren — veel oppervlak voor een stille fout. Dit is kleiner:
 * `.next/cache` wordt bij het opstarten een verwijzing naar een map buiten de
 * projectmap, en Next schrijft en leest gewoon verder.
 *
 * **Zonder `CARO_CACHE_DIR` gebeurt er niets**, en elke fout wordt gelogd en
 * nooit gegooid: een kapotte cachemap mag de winkel niet laten stoppen.
 *
 * ---------------------------------------------------------------------------
 * ÉÉN REGEL OM VERSE PRIJZEN TE BEWAKEN
 * ---------------------------------------------------------------------------
 *
 * Een bewaarde fetch-ingang wordt na een deploy direct uitgeserveerd en op de
 * achtergrond ververst. Na een lange stilstand zou de eerste bezoeker dus een
 * prijs van dagen geleden zien. Daarom gaan fetch-ingangen ouder dan
 * `MAX_FETCH_AGE_MS` bij het opstarten weg. Het afrekenen rekent de prijs
 * hoe dan ook opnieuw uit de catalogus (CLAUDE.md), dus dit is een kwestie
 * van wat de klant leest en geen geldrisico. De afbeeldingen blijven: die
 * hebben hun eigen termijn (`minimumCacheTTL`) en een andere foto is een
 * ander adres.
 */

/** Hoe oud een bewaard leveranciersantwoord mag zijn na een herstart */
const MAX_FETCH_AGE_MS = 24 * 60 * 60 * 1000;

export function linkPersistentCache(): void {
  const target = process.env.CARO_CACHE_DIR?.trim();
  if (!target) return;

  try {
    if (!path.isAbsolute(target)) {
      throw new Error("CARO_CACHE_DIR moet een absoluut pad zijn");
    }
    const nextDir = path.join(process.cwd(), ".next");
    // Alleen aanraken wat van Next is: staat er geen `.next` naast het
    // werkpad, dan draaien we ergens anders dan we denken.
    if (!existsSync(nextDir)) {
      throw new Error(`geen .next in ${process.cwd()}`);
    }

    mkdirSync(target, { recursive: true });
    const link = path.join(nextDir, "cache");

    const state = existsSync(link) || isLink(link) ? lstatSync(link) : null;
    if (state?.isSymbolicLink()) {
      if (path.resolve(path.dirname(link), readlinkSync(link)) !== target) {
        unlinkSync(link);
      }
    } else if (state) {
      // De map die de build achterliet: alleen build-cache, niets wat de
      // winkel nodig heeft.
      rmSync(link, { recursive: true, force: true });
    }
    if (!isLink(link)) {
      // `junction` omdat Windows voor een gewone verwijzing rechten vraagt;
      // op Linux is het type zonder betekenis.
      symlinkSync(target, link, "junction");
    }

    const purged = purgeOldFetchEntries(path.join(target, "fetch-cache"));
    console.log(
      `Cachemap: ${target}${purged ? `, ${purged} oude antwoorden verwijderd` : ""}`,
    );
  } catch (error) {
    console.error(
      "Cachemap niet gebruikt:",
      error instanceof Error ? error.message : "onbekende fout",
    );
  }
}

function isLink(file: string): boolean {
  try {
    return lstatSync(file).isSymbolicLink();
  } catch {
    return false;
  }
}

function purgeOldFetchEntries(dir: string): number {
  if (!existsSync(dir)) return 0;
  const now = Date.now();
  let removed = 0;
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    try {
      if (now - statSync(file).mtimeMs > MAX_FETCH_AGE_MS) {
        rmSync(file, { force: true });
        removed += 1;
      }
    } catch {
      // Een ingang die al weg is (twee processen) is geen probleem
    }
  }
  return removed;
}
