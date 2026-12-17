import { connection } from "next/server";
import type { PriceResponse } from "@/lib/types";

const TTL_MS = 60 * 1000;
let cached: { at: number; data: PriceResponse } | null = null;

/** XAU/USD-Spotpreis von gold-api.com (kostenlos, ohne Key). */
export async function GET() {
  await connection(); // immer zur Anfragezeit ausführen, nie beim Build vorrendern
  if (cached && Date.now() - cached.at < TTL_MS) return Response.json(cached.data);
  try {
    const res = await fetch("https://api.gold-api.com/price/XAU", {
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { price?: number; updatedAt?: string };
    if (typeof json.price !== "number") throw new Error("Ungültige Antwort");
    const data: PriceResponse = { price: json.price, updatedAt: json.updatedAt ?? new Date().toISOString() };
    cached = { at: Date.now(), data };
    return Response.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Letzten bekannten Kurs weiter anzeigen
    if (cached) return Response.json({ ...cached.data, error: msg });
    return Response.json({ price: null, updatedAt: null, error: msg } satisfies PriceResponse);
  }
}
