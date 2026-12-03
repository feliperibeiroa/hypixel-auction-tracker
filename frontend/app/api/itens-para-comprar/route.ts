import { proxyGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  return proxyGet("/auctions/itensParaComprar");
}
