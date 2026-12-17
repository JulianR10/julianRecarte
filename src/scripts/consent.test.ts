import { describe, it, expect, beforeEach } from "vitest";
import { getChoice, saveChoice, clearAnalyticsCookies } from "./consent";

describe("consent", () => {
  beforeEach(() => {
    localStorage.clear();
    document.cookie = "_ga=1; path=/";
    document.cookie = "_ga_R1ZPHT8LX2=1; path=/";
    document.cookie = "tema=oscuro; path=/";
  });

  it("sin elección guardada devuelve null", () => {
    expect(getChoice()).toBeNull();
  });

  it("guarda y lee la elección", () => {
    saveChoice("granted");
    expect(getChoice()).toBe("granted");
    saveChoice("denied");
    expect(getChoice()).toBe("denied");
  });

  it("ignora valores que no son una elección válida", () => {
    localStorage.setItem("consent-analytics", "quizás");
    expect(getChoice()).toBeNull();
  });

  it("borra solo las cookies de GA", () => {
    clearAnalyticsCookies();
    expect(document.cookie).not.toContain("_ga");
    expect(document.cookie).toContain("tema=oscuro");
  });
});
