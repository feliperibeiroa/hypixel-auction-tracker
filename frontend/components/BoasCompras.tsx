"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchResponse } from "@/lib/types";
import { haQuanto } from "@/lib/format";
import AuctionCard from "./AuctionCard";

const AUTO_MS = 60_000; // a API também atualiza a cada ~60s
const RETRY_MS = 4_000; // espera entre tentativas quando a API responde 503
const MAX_503 = 6; // depois disso mostra erro e deixa o botão para tentar de novo

export default function BoasCompras() {
  const [dados, setDados] = useState<SearchResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [aquecendo, setAquecendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [checadoEm, setChecadoEm] = useState<number | null>(null);
  const [novos, setNovos] = useState<Set<string>>(new Set());
  const [auto, setAuto] = useState(false);
  const [agora, setAgora] = useState(() => Date.now());

  const abortRef = useRef<AbortController | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // uuids da busca anterior; null = primeira busca (nada é "novo" ainda)
  const vistosRef = useRef<Set<string> | null>(null);

  // relógio para contagens regressivas e "atualizado há ..."
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const buscar = useCallback(async (tentativa = 0): Promise<void> => {
    abortRef.current?.abort();
    if (retryRef.current) clearTimeout(retryRef.current);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setCarregando(true);
    setErro(null);

    try {
      const r = await fetch("/api/itens-para-comprar", { signal: ctrl.signal });

      if (r.status === 503) {
        if (tentativa < MAX_503) {
          setAquecendo(true);
          retryRef.current = setTimeout(() => buscar(tentativa + 1), RETRY_MS);
          return; // continua "carregando" enquanto tenta de novo
        }
        setAquecendo(false);
        setErro("A API ainda está carregando os leilões. Tente de novo em instantes.");
        setCarregando(false);
        return;
      }

      if (!r.ok) {
        const j = await r.json().catch(() => null);
        setErro(typeof j?.detail === "string" ? j.detail : `Erro ${r.status}`);
        setAquecendo(false);
        setCarregando(false);
        return;
      }

      const d: SearchResponse = await r.json();
      const ids = new Set(d.resultados.map((a) => a.uuid));
      const anteriores = vistosRef.current;
      setNovos(
        anteriores === null
          ? new Set()
          : new Set([...ids].filter((id) => !anteriores.has(id))),
      );
      vistosRef.current = ids;

      setDados(d);
      setChecadoEm(Date.now());
      setAquecendo(false);
      setCarregando(false);
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // outra busca assumiu
      setErro("Falha de rede ao buscar os leilões.");
      setAquecendo(false);
      setCarregando(false);
    }
  }, []);

  // busca ao abrir a página
  useEffect(() => {
    buscar();
    return () => {
      abortRef.current?.abort();
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [buscar]);

  // atualização automática (opcional)
  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => buscar(), AUTO_MS);
    return () => clearInterval(id);
  }, [auto, buscar]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <button
          onClick={() => buscar()}
          disabled={carregando}
          className="rounded-lg bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:opacity-60"
        >
          {carregando ? "Buscando…" : "Buscar novamente"}
        </button>

        <label className="flex items-center gap-2 text-sm text-gray-300">
          <input
            type="checkbox"
            checked={auto}
            onChange={(e) => setAuto(e.target.checked)}
            className="size-4 accent-amber-400"
          />
          Atualizar sozinho a cada 60s
        </label>
      </div>

      {aquecendo && (
        <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
          A API ainda está carregando o cache de leilões. Tentando de novo automaticamente…
        </p>
      )}

      {erro && (
        <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">
          {erro}
        </p>
      )}

      {dados === null && carregando && !erro && (
        <ul className="space-y-3" aria-busy="true">
          {[0, 1].map((i) => (
            <li key={i} className="h-24 animate-pulse rounded-xl bg-white/[0.04]" />
          ))}
        </ul>
      )}

      {dados && (
        <section className="space-y-3">
          <p className="text-xs text-gray-500">
            {dados.resultados.length} boa(s) compra(s)
            {checadoEm !== null && ` · verificado às ${new Date(checadoEm).toLocaleTimeString("pt-BR")}`}
            {dados.atualizado_em !== null && ` · dados do servidor de ${haQuanto(dados.atualizado_em, agora)} atrás`}
          </p>

          {dados.resultados.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-white/[0.03] py-10 text-center text-sm text-gray-400">
              Nenhuma boa compra no momento. Eles são raros: tente de novo em instantes.
            </p>
          ) : (
            <ul className="space-y-3">
              {dados.resultados.map((a) => (
                <AuctionCard key={a.uuid} a={a} agora={agora} novo={novos.has(a.uuid)} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
