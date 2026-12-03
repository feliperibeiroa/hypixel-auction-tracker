"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Buscar pets" },
  { href: "/boas-compras", label: "Boas compras" },
];

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b0f17]/85 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-white">
          Auction <span className="text-amber-400">Tracker</span>
        </Link>

        <nav className="flex gap-1 text-sm">
          {LINKS.map(({ href, label }) => {
            const ativo = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 transition ${
                  ativo
                    ? "bg-amber-400/15 font-medium text-amber-300"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
