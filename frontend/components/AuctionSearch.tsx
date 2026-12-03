"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Filters, SearchResponse } from "@/lib/types";
import { haQuanto } from "@/lib/format";
import AuctionCard from "./AuctionCard";

const INICIAL: Filters = { nome: "", bin: true, tier: "", ordenar: "preco", limite: 20 };
const TIERS = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];

type Estado =
  | { tipo: "ocioso" }
  | { tipo: "carregando" }
  | { tipo: "aquecendo" } // API respondeu 503: cache ainda carregando
  | { tipo: "erro"; msg: string }
  | { tipo: "ok"; dados: SearchResponse };

export default function AuctionSearch() {
  const [filtros, setFiltros] = useState<Filters>(INICIAL);
  const [estado, setEstado] = useState<Estado>({ tipo: "ocioso" });
  const [agora, setAgora] = useState(() => Date.now());
  const abortRef = useRef<AbortController | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // relógio para contagens regressivas
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const buscar = useCallback(async (f: Filters) => {
    if (f.nome.trim().length < 2) return;
    abortRef.current?.abort();
    if (retryRef.current) clearTimeout(retryRef.current);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setEstado({ tipo: "carregando" });

    const p = new URLSearchParams({
      nome: f.nome.trim(),
      bin: String(f.bin),
      ordenar: f.ordenar,
      limite: String(f.limite),
    });
    if (f.tier) p.set("tier", f.tier);

    try {
      const r = await fetch(`/api/auctions?${p}`, { signal: ctrl.signal });
      if (r.status === 503) {
        setEstado({ tipo: "aquecendo" });
        retryRef.current = setTimeout(() => buscar(f), 4000);
        return;
      }
      if (!r.ok) {
        const j = await r.json().catch(() => null);
        const detalhe = typeof j?.detail === "string" ? j.detail : `Erro ${r.status}`;
        setEstado({ tipo: "erro", msg: detalhe });
        return;
      }
      setEstado({ tipo: "ok", dados: await r.json() });
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setEstado({ tipo: "erro", msg: "Falha de rede ao buscar os leilões." });
      }
    }
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (retryRef.current) clearTimeout(retryRef.current);
    },
    [],
  );

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    buscar(filtros);
  }

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) =>
    setFiltros((f) => ({ ...f, [k]: v }));

  const campo =
    "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-amber-400/60";

  return (
    <div className="space-y-6">
      <form onSubmit={enviar} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="flex gap-2">
          <input
            value={filtros.nome}
            onChange={(e) => set("nome", e.target.value)}
            placeholder="Nome do pet — ex.: ocelot, golden dragon"
            minLength={2}
            required
            autoFocus
            className={`${campo} flex-1`}
          />
          <button
            type="submit"
            disabled={estado.tipo === "carregando"}
            className="rounded-lg bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:opacity-60"
          >
            Buscar
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-300">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filtros.bin}
              onChange={(e) => set("bin", e.target.checked)}
              className="size-4 accent-amber-400"
            />
            Só Buy It Now
          </label>

          <select value={filtros.tier} onChange={(e) => set("tier", e.target.value)} className={campo}>
            <option value="">Qualquer raridade</option>
            {TIERS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            value={filtros.ordenar}
            onChange={(e) => set("ordenar", e.target.value as Filters["ordenar"])}
            className={campo}
          >
            <option value="preco">Ordenar: menor preço</option>
            <option value="termino">Ordenar: termina primeiro</option>
          </select>

          <select value={filtros.limite} onChange={(e) => set("limite", Number(e.target.value))} className={campo}>
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>{n} resultados</option>
            ))}
          </select>
        </div>
      </form>

      <Resultado estado={estado} agora={agora} />
    </div>
  );
}

function Resultado({ estado, agora }: { estado: Estado; agora: number }) {
  if (estado.tipo === "ocioso")
    return <p className="py-10 text-center text-sm text-gray-500">Digite o nome de um pet para começar.</p>;

  if (estado.tipo === "carregando")
    return (
      <ul className="space-y-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <li key={i} className="h-24 animate-pulse rounded-xl bg-white/[0.04]" />
        ))}
      </ul>
    );

  if (estado.tipo === "aquecendo")
    return (
      <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
        A API ainda está carregando o cache de leilões. Tentando de novo automaticamente…
      </p>
    );

  if (estado.tipo === "erro")
    return (
      <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
        {estado.msg}
      </p>
    );

  const { dados } = estado;
  return (
    <section className="space-y-3">
      <p className="text-xs text-gray-500">
        {dados.resultados.length} resultado(s) · {dados.total_em_cache.toLocaleString("pt-BR")} leilões em cache
        {dados.atualizado_em !== null && ` · atualizado há ${haQuanto(dados.atualizado_em, agora)}`}
      </p>

      {dados.resultados.length === 0 ? (
        <p className="py-10 text-center text-sm text-gray-500">Nenhum pet encontrado com esses filtros.</p>
      ) : (
        <ul className="space-y-3">
          {dados.resultados.map((a) => (
            <AuctionCard key={a.uuid} a={a} agora={agora} />
          ))}
        </ul>
      )}
    </section>
  );
}
