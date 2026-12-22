import { describe, it, expect } from "vitest";
import { getProjectCopy } from "@data/project-content";

const LANGS = ["es", "en", "it"];
const SLUGS = ["triba", "object-first", "multiservizi", "fer-del-pino"];

describe("getProjectCopy", () => {
  it("returns the card copy (title/description/subtitle) for every slug in every language", () => {
    for (const lang of LANGS) {
      for (const slug of SLUGS) {
        const copy = getProjectCopy(slug, lang);
        expect(copy.title, `${lang}/${slug} title`).not.toBe("");
        expect(copy.description, `${lang}/${slug} description`).not.toBe("");
        expect(copy.subtitle, `${lang}/${slug} subtitle`).not.toBe("");
      }
    }
  });

  it("returns full case-study copy only for launched projects", () => {
    for (const lang of LANGS) {
      const triba = getProjectCopy("triba", lang);
      expect(triba.challenge, `${lang}/triba challenge`).not.toBe("");
      expect(triba.solution, `${lang}/triba solution`).not.toBe("");

      const multi = getProjectCopy("multiservizi", lang);
      expect(multi.challenge, `${lang}/multi challenge`).not.toBe("");
      expect(multi.solution, `${lang}/multi solution`).not.toBe("");

      const of = getProjectCopy("object-first", lang);
      expect(of.challenge, `${lang}/object-first challenge`).not.toBe("");
      expect(of.solution, `${lang}/object-first solution`).not.toBe("");

      const fer = getProjectCopy("fer-del-pino", lang);
      expect(fer.challenge, `${lang}/fer challenge`).not.toBe("");
      expect(fer.solution, `${lang}/fer solution`).not.toBe("");
    }
  });

  it("returns the triba adminPanel (badges) in every language", () => {
    for (const lang of LANGS) {
      const triba = getProjectCopy("triba", lang);
      expect(triba.adminPanel, `${lang}/triba adminPanel`).toBeTruthy();
      expect(triba.adminPanel?.badges, `${lang}/triba badges`).toHaveLength(5);
      for (const badge of triba.adminPanel?.badges ?? []) {
        expect(badge, `${lang}/badge`).not.toBe("");
      }
    }
  });

  it("throws in dev for an unknown slug instead of returning a silent ''", () => {
    expect(() => getProjectCopy("proyecto-inexistente", "es")).toThrow(/caseStudies/);
    expect(() => getProjectCopy("triba", "de")).toThrow(/caseStudies/);
  });
});