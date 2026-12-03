import type { Metadata } from "next";
import BoasCompras from "@/components/BoasCompras";

export const metadata: Metadata = { title: "Boas compras · Auction Tracker" };

export default function BoasComprasPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-white">Boas compras</h1>
        <p className="mt-1 text-sm text-gray-400">
          Itens Buy It Now bem abaixo do preço do segundo mais barato. Aparecem poucos,
          então use o botão para checar de novo.
        </p>
      </header>
      <BoasCompras />
    </main>
  );
}
