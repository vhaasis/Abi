import { connection } from "next/server";
import { getNews } from "@/lib/pipeline";
import type { NewsResponse } from "@/lib/types";

export async function GET(request: Request) {
  await connection();
  const force = new URL(request.url).searchParams.get("refresh") === "1";
  try {
    const data = await getNews(force);
    return Response.json(data);
  } catch (err) {
    console.error("[api/news]", err);
    const body: NewsResponse = {
      items: [],
      sources: [],
      sentimentStatus: { state: "error", message: "News konnten nicht geladen werden." },
      fetchedAt: new Date().toISOString(),
    };
    return Response.json(body, { status: 500 });
  }
}
