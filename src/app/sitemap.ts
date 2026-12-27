import type { MetadataRoute } from "next";
import { site } from "@/lib/content/site";
import { whitepapers } from "@/lib/content/whitepapers";
import { scenarios } from "@/lib/scenarios";
import { challenges } from "@/lib/content/challenges";
import { lessons } from "@/lib/content/academy";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = site.url.replace(/\/$/, "");
  const paths = [
    "/", "/academy", "/scenarios", "/learn", "/for-utilities", "/challenge", "/white-papers", "/about", "/contact",
    "/exercise/which-update-is-new",
    ...lessons.map((l) => `/academy/${l.slug}`),
    ...scenarios.map((s) => `/scenarios/${s.metadata.slug}`),
    ...whitepapers.map((a) => `/white-papers/${a.slug}`),
    ...challenges.map((c) => `/challenge/${c.id}`),
  ];
  return paths.map((p) => ({ url: `${base}${p}` }));
}
