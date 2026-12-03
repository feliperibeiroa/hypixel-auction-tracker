import AuctionSearch from "@/components/AuctionSearch";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-white">Buscar pets</h1>
        <p className="mt-1 text-sm text-gray-400">
          Busca de pets na Auction House do Hypixel SkyBlock.
        </p>
      </header>
      <AuctionSearch />
    </main>
  );
}
