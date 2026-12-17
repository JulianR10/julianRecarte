// Consentimiento de analítica (GA4). Hasta que la persona acepta, no se baja gtag.js ni se
// crea ninguna cookie de Google. La elección vive en localStorage ("granted" | "denied").
const KEY = "consent-analytics";
const GA_ID = "G-R1ZPHT8LX2";

export type Choice = "granted" | "denied";

export function getChoice(): Choice | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function saveChoice(choice: Choice): void {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* modo privado o storage bloqueado: la elección vale solo para esta visita */
  }
}

/** Borra las cookies de GA4 (`_ga`, `_ga_<ID>`) en el host y en el dominio padre. */
export function clearAnalyticsCookies(): void {
  const host = location.hostname;
  const parts = host.split(".");
  const domains = [host, parts.length > 2 ? parts.slice(-2).join(".") : host].flatMap((d) => [d, `.${d}`]);
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => n === "_ga" || n.startsWith("_ga_"));
  for (const name of names) {
    for (const d of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${d}`;
    }
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

let started = false;

function gtag(..._args: unknown[]) {
  // gtag.js espera el objeto `arguments`, no un array.
  // eslint-disable-next-line prefer-rest-params
  (window as any).dataLayer.push(arguments);
}

function startAnalytics(): void {
  if (started) return;
  started = true;
  (window as any)[`ga-disable-${GA_ID}`] = false;
  (window as any).dataLayer = (window as any).dataLayer || [];
  gtag("js", new Date());
  gtag("config", GA_ID);
  // gtag.js (~180 KB) se baja en un momento ocioso, sin competir con el primer pintado.
  const load = () => {
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
  };
  "requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 1);
}

function stopAnalytics(): void {
  (window as any)[`ga-disable-${GA_ID}`] = true;
  started = false;
  clearAnalyticsCookies();
}

/**
 * Qué clic de contacto es (para GA4). Devuelve null si el link no es de contacto.
 * `link_location`: la sección donde está el link (o el pie, o el id del propio botón), para comparar CTAs.
 */
export function contactEvent(a: HTMLAnchorElement): { name: string; params: Record<string, string> } | null {
  const href = a.getAttribute("href") ?? "";
  const method = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href) ? "whatsapp" : href.startsWith("mailto:") ? "email" : null;
  if (!method) return null;
  const section = a.closest("section[id]")?.id || (a.closest("footer") ? "footer" : "") || a.id || "otro";
  const picker = a.closest("[data-v2-pick]");
  if (picker) {
    const plan = picker.querySelector("[data-pick-plan]")?.textContent?.trim() ?? "";
    return { name: "plan_picker_contact", params: { method, plan: plan || "ninguno" } };
  }
  return { name: "contact_click", params: { method, link_location: section } };
}

/** Eventos de interacción. Solo se envían si GA ya está activo (con consentimiento). */
function trackInteractions(): void {
  document.addEventListener(
    "click",
    (e) => {
      if (!started) return;
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
      const ev = a && contactEvent(a);
      if (ev) gtag("event", ev.name, ev.params);
    },
    { capture: true },
  );
  // Uso del recomendador: una vez por página, al marcar la primera opción.
  let pickerUsed = false;
  document.addEventListener("astro:page-load", () => {
    pickerUsed = false;
  });
  document.addEventListener("change", (e) => {
    if (!started || pickerUsed) return;
    if ((e.target as Element | null)?.closest("[data-v2-pick]")) {
      pickerUsed = true;
      gtag("event", "plan_picker_use");
    }
  });
}

export function initConsent(): void {
  const banner = document.getElementById("consent-banner");
  if (!banner) return;

  const show = (focus: boolean) => {
    banner.hidden = false;
    if (focus) banner.querySelector<HTMLButtonElement>("[data-consent-accept]")?.focus();
  };
  const hide = () => {
    banner.hidden = true;
  };
  const decide = (choice: Choice) => {
    saveChoice(choice);
    hide();
    if (choice === "granted") startAnalytics();
    else stopAnalytics();
  };

  banner.querySelector("[data-consent-accept]")?.addEventListener("click", () => decide("granted"));
  banner.querySelector("[data-consent-reject]")?.addEventListener("click", () => decide("denied"));
  // Los botones "Cookies" del pie se vuelven a crear en cada navegación: delegación en document.
  document.addEventListener("click", (e) => {
    if ((e.target as Element | null)?.closest("[data-consent-open]")) show(true);
  });

  // Pageviews de las navegaciones cliente (ClientRouter): la carga inicial ya la cuenta `config`.
  let initialDone = false;
  document.addEventListener("astro:page-load", () => {
    if (!initialDone) {
      initialDone = true;
      return;
    }
    if (!started) return;
    gtag("event", "page_view", {
      page_location: location.href,
      page_path: location.pathname,
      page_title: document.title,
    });
  });

  trackInteractions();

  const stored = getChoice();
  if (stored === "granted") startAnalytics();
  else if (stored === null) show(false);
}
