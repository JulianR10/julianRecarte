import { describe, it, expect, beforeEach } from "vitest";
import { getChoice, saveChoice, clearAnalyticsCookies, contactEvent } from "./consent";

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

  it("clasifica los clics de contacto", () => {
    document.body.innerHTML = `
      <section id="contacto"><a id="wa" href="https://wa.me/393447817557?text=hola">WA</a><a id="mail" href="mailto:x@y.z">Mail</a><a id="otro" href="/es/">Inicio</a></section>
      <div data-v2-pick><span data-pick-plan>Landing</span><a id="pick" href="https://wa.me/1">Pedir</a></div>`;
    const a = (id: string) => document.getElementById(id) as HTMLAnchorElement;
    expect(contactEvent(a("wa"))).toEqual({ name: "contact_click", params: { method: "whatsapp", link_location: "contacto" } });
    expect(contactEvent(a("mail"))?.params.method).toBe("email");
    expect(contactEvent(a("otro"))).toBeNull();
    expect(contactEvent(a("pick"))).toEqual({ name: "plan_picker_contact", params: { method: "whatsapp", plan: "Landing" } });
  });
});
