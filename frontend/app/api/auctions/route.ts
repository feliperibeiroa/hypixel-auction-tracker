import { NextRequest } from "next/server";
import { proxyGet } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return proxyGet("/auctions/search", req.nextUrl.searchParams.toString());
}
