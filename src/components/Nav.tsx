"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Vagas" },
  { href: "/painel", label: "Painel" },
  { href: "/entrevista", label: "Entrevista" },
  { href: "/carreira", label: "Carreira" },
  { href: "/tech", label: "Tech" },
  { href: "/ingles", label: "Inglês" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Seções">
      <div className="wrap nav-in">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>{l.label}</Link>
        ))}
      </div>
    </nav>
  );
}
