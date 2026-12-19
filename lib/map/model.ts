import { SITES, SITE_STATUS, type ReceivingSite, type Site } from "@/lib/data/sites";
import type * as Leaflet from "leaflet";

export const GEO_URL = "/assets/geo/nyc-cd.geojson";
export const SITES_URL = "/assets/geo/sites.json";

/* OpenStreetMap's own tiles, greyed by design.css (inverted in dark themes).
   Attribution is required and rendered by Leaflet's own control. */
export const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/* Same five-class ramp and breakpoints the legend prints, so the map reads
   without colour. */
export const BREAKS = [10, 20, 30, 40];
export const RAMP_OPACITY = [0.22, 0.38, 0.55, 0.73, 0.9];

export function classOf(v: number | null | undefined): number {
  if (v === null || v === undefined) return -1;
  for (let i = 0; i < BREAKS.length; i++) if (v < BREAKS[i]) return i;
  return BREAKS.length;
}

export interface DistrictProps {
  name: string;
  borough: string;
  snap: number | null;
}
export interface GeoMeta {
  indicator: string;
  geography_level: string;
  indicator_source: string;
  indicator_vintage: string;
}
export interface GeoData {
  type: "FeatureCollection";
  meta: GeoMeta;
  features: { type: "Feature"; properties: DistrictProps; geometry: unknown }[];
}
export interface SiteCoords {
  name: string;
  lat: number;
  lon: number;
  precision?: string;
}
export interface SitesData {
  sites: SiteCoords[];
  boroughView: Record<string, { lat: number; lon: number; zoom: number }>;
}
export type Place = Site | ReceivingSite;
export type DistrictLayer = Leaflet.Path & { feature: { properties: DistrictProps } };

export interface Controller {
  engage(): void;
  start(): void;
  togglePlay(): void;
  scrub(t: number): void;
  setSpeed(x: number): void;
  setReduced(r: boolean): void;
}

export const statusOf: Record<string, string> = {};
SITE_STATUS.forEach((s) => {
  statusOf[s.key] = s.label;
});

/* Delivering schools in the order they joined. */
export function partners(): Site[] {
  return SITES.filter((s) => s.status === "active").sort(
    (a, b) => (a.joined || 99) - (b.joined || 99),
  );
}

/* Act 2 (our story) has one step per partner school, plus one for the
   schools we're in talks with when there are any, so it's sized from SITES:
   adding a school never cuts the story short. Each step gets 2.6s, or less
   when there are many, so the act stays under about 18s. TODAY is where the
   map rests; everything after it follows on. */
const STORY_STEPS = partners().length + (SITES.some((s) => s.status === "conversation") ? 1 : 0);
const STEP_MS = Math.max(1600, Math.min(2600, Math.floor(18000 / Math.max(1, STORY_STEPS))));
const TODAY_MS = 7800 + STEP_MS * STORY_STEPS;
export const TL = {
  ACT1: 0,
  SPOT_AT: 2600,
  SPOT_EACH: 1250,
  SPOT_N: 4,
  ACT2: 7800,
  STEP: STEP_MS,
  TODAY: TODAY_MS,
  ACT3A: TODAY_MS + 3000,
  ACT3B: TODAY_MS + 6000,
  ACT3C: TODAY_MS + 8800,
  ACT4: TODAY_MS + 12000,
  END: TODAY_MS + 15100,
};
export const SEED_STOPS = [14, 27]; /* how far the bloom has got by 3B and 3C */
export const SPEEDS = [1, 2, 5];

export function fmtTime(ms: number): string {
  const s = Math.round(ms / 1000);
  return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
}
export function lerpCount(t: number, t0: number, t1: number, n0: number, n1: number): number {
  if (t <= t0) return n0;
  if (t >= t1) return n1;
  return Math.round(n0 + ((n1 - n0) * (t - t0)) / (t1 - t0));
}
export function namesOf(list: { name: string }[]): Record<string, 1> {
  const o: Record<string, 1> = {};
  list.forEach((p) => {
    o[p.name] = 1;
  });
  return o;
}
export function joinNames(list: { name: string }[]): string {
  const n = list.map((p) => p.name);
  return n.length < 3 ? n.join(" and ") : n.slice(0, -1).join(", ") + ", and " + n[n.length - 1];
}
/** ", delivering to the Classon Community Fridge and the Gowanus Community
    Fridge", or nothing for a school with no fridge yet. */
export function deliversTo(site: Site): string {
  if (!site.dropoffs?.length) return "";
  const the = (n: string) => (/^the /i.test(n) ? n : "the " + n);
  return ", delivering to " + site.dropoffs.map(the).join(" and ");
}
