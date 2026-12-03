import { NextResponse } from "next/server";

/** Repassa um GET para a API FastAPI. Roda só no servidor do Next. */
export async function proxyGet(path: string, query = ""): Promise<NextResponse> {
  // lido em RUNTIME (dentro da função), então dá para trocar no compose sem rebuild
  const base = process.env.API_URL ?? "http://localhost:8000";
  const url = `${base}${path}${query ? `?${query}` : ""}`;

  try {
    const upstream = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    return new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { "content-type": "application/json" },
    });
  } catch {
    return NextResponse.json(
      { detail: "Não consegui falar com a API de leilões." },
      { status: 502 },
    );
  }
}
