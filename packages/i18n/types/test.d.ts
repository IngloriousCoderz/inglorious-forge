import type { CatalogueEntry } from "./index"

export interface CatalogueProblemsOptions {
  /** The locale the others are compared to. Defaults to the first. */
  defaultLocale?: string
}

/**
 * What is wrong with an app's catalogues, one line per problem: keys that are
 * missing or not in the default locale, placeholders that differ from its own,
 * and plural forms the language needs. Empty when all is well.
 *
 * Takes the catalogues by file path, as
 * `import.meta.glob("./locales/*.json", { eager: true })` returns them, or by
 * locale.
 */
export function catalogueProblems(
  catalogues: Record<string, CatalogueEntry>,
  options?: CatalogueProblemsOptions,
): string[]
