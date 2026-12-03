"use client";

import { useState } from "react";

export default function CopyButton({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // fallback para http (clipboard API exige https ou localhost)
      const el = document.createElement("textarea");
      el.value = texto;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <button
      onClick={copiar}
      title={texto}
      className="rounded-md bg-white/5 px-2.5 py-1 text-xs font-medium text-gray-200 ring-1 ring-white/10 transition hover:bg-white/10 active:scale-95"
    >
      {copiado ? "Copiado ✓" : "Copiar /viewauction"}
    </button>
  );
}
