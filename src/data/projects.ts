import type { ImageMetadata } from "astro";
import tribaLogo from "@assets/images/logoTriba.svg";
import logoMulti from "@assets/images/logoMultiservizi.png";
import logoFer from "@assets/images/logoFer.webp";
import logoObjectFirst from "@assets/images/logoObjectFirst.png";
import mockupsDesktop from "@assets/images/mockupsDesktop.webp";
import mockupMobile from "@assets/images/mockupMobile.webp";
import mockupDesktopMulti from "@assets/images/mockupDesktopMulti.webp";
import mockupDesktopFerDelPino from "@assets/images/mockupDesktopFerDelPino.webp";
import mockupMobileFer from "@assets/images/mockupDesktopFer.webp";
import mockupDesktopObjectFirst from "@assets/images/mockupDesktopObjectFirst.webp";

export interface Project {
  title: string;
  slug: string;
  year: string;
  /** Fecha de publicación (ISO 8601, YYYY-MM-DD) para el JSON-LD del case study. */
  publishedAt?: string;
  stack: string[];
  accent: string;
  style: string;
  liveUrl?: string;
  comingSoon?: boolean;
  image?: ImageMetadata;
  /** El logo tiene letras oscuras y va sin fondo: en tema oscuro se invierte para que se lea. */
  logoInvertDark?: boolean;
  mockup?: ImageMetadata;
  mockupMobile?: ImageMetadata;
  /** Autor del testimonio del cliente (`testimonials.items[].name`, igual en los tres idiomas). */
  quoteBy?: string;
}

export const projects: Project[] = [
  {
    title: "Triba",
    slug: "triba",
    year: "2026",
    publishedAt: "2026-08-02",
    stack: ["Astro", "Tailwind", "Supabase", "Node"],
    accent: "#DE062E",
    quoteBy: "Pilar Argañas",
    liveUrl: "https://www.universotriba.com/",
    image: tribaLogo,
    mockup: mockupsDesktop,
    mockupMobile: mockupMobile,
    style: "radial-gradient(circle at 25% 20%, rgba(222,6,46,0.15), transparent 55%), radial-gradient(circle at 75% 60%, rgba(255,90,125,0.10), transparent 50%), linear-gradient(135deg, rgba(255,195,195,0.10), rgba(255,235,230,0.08))",
  },
  {
    title: "Object First",
    slug: "object-first",
    year: "2026",
    publishedAt: "2026-11-26",
    stack: ["JavaScript", "Node", "Zoom API"],
    accent: "#FF6131",
    // La portada (www) redirige acá desde que terminó el webinar.
    liveUrl: "https://webinar.objectfirst.online/",
    image: logoObjectFirst,
    mockup: mockupDesktopObjectFirst,
    style: "radial-gradient(circle at 25% 20%, rgba(255,97,49,0.22), transparent 55%), radial-gradient(circle at 75% 60%, rgba(255,176,136,0.20), transparent 50%), linear-gradient(135deg, rgba(255,215,195,0.12), rgba(255,240,232,0.08))",
  },
  {
    title: "Multiservizi SRL",
    slug: "multiservizi",
    year: "2026",
    publishedAt: "2026-10-14",
    stack: ["Astro", "Tailwind", "Supabase", "Node"],
    accent: "#800020",
    quoteBy: "Gianluca Petrungaro",
    liveUrl: "https://www.multiservizifunerari.online/",
    image: logoMulti,
    logoInvertDark: true,
    mockup: mockupDesktopMulti,
    style: "radial-gradient(circle at 25% 20%, rgba(128,0,32,0.35), transparent 50%), radial-gradient(circle at 75% 60%, rgba(180,65,85,0.25), transparent 50%), linear-gradient(135deg, rgba(200,140,150,0.15), rgba(245,225,225,0.1))",
  },
  {
    title: "Fernando Del Pino",
    slug: "fer-del-pino",
    year: "2026",
    publishedAt: "2026-11-06",
    stack: ["Next.js", "Tailwind"],
    accent: "#1A4FD0",
    quoteBy: "Fernando Del Pino",
    liveUrl: "https://fer-del-pino.vercel.app/",
    image: logoFer,
    mockup: mockupDesktopFerDelPino,
    mockupMobile: mockupMobileFer,
    style: "radial-gradient(circle at 25% 20%, rgba(26,79,208,0.28), transparent 50%), radial-gradient(circle at 75% 60%, rgba(116,172,223,0.25), transparent 50%), linear-gradient(135deg, rgba(201,214,245,0.18), rgba(240,245,255,0.1))",
  },
];

/** Testimonio de `testimonials.items` (del JSON del idioma) que corresponde a un proyecto. */
export type Quote = { quote: string; name: string; role: string; company?: string };
export const quoteFor = (project: Pick<Project, "quoteBy">, items: Quote[]) => items.find((q) => q.name === project.quoteBy);
