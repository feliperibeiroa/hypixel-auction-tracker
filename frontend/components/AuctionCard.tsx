import type { Auction } from "@/lib/types";
import { TIER_STYLE, parsePet, tempoRestante } from "@/lib/format";
import CopyButton from "./CopyButton";

export default function AuctionCard({
  a,
  agora,
  novo = false,
}: {
  a: Auction;
  agora: number;
  novo?: boolean;
}) {
  const { nivel, nome } = parsePet(a.item_name);
  const tier = TIER_STYLE[a.tier] ?? TIER_STYLE.COMMON;

  return (
    <li
      className={`rounded-xl border bg-white/[0.03] p-4 transition hover:bg-white/[0.05] ${
        a.worth_buying ? "border-emerald-400/40" : "border-white/10"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-semibold text-white">{nome}</h3>
            {nivel !== null && (
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-gray-300">
                Lvl {nivel}
              </span>
            )}
            <span className={`rounded px-1.5 py-0.5 text-xs ring-1 ${tier}`}>
              {a.tier || "—"}
            </span>
            {novo && (
              <span className="animate-pulse rounded bg-sky-500/20 px-1.5 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-400/30">
                NOVO
              </span>
            )}
            {a.worth_buying && (
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/30">
                ★ Boa compra
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-400">
            {a.bin ? "Buy It Now" : "Leilão"} · {a.categoria || "sem categoria"} ·{" "}
            termina em {tempoRestante(a.termina_em, agora)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-lg font-bold tabular-nums text-amber-300">{a.preco}</p>
          <p className="text-[11px] uppercase tracking-wide text-gray-500">coins</p>
          {a.segundo_preco && (
            <p className="mt-1 text-xs text-gray-400">2º mais barato: {a.segundo_preco}</p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <code className="truncate text-xs text-gray-500">{a.comando}</code>
        <CopyButton texto={a.comando} />
      </div>
    </li>
  );
}
