"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MessageSquare, Search, User } from "lucide-react";
import { cn } from "@/lib/format";

const ITEMS = [
  { href: "/", label: "Beranda", icon: Home, match: (p: string) => p === "/" },
  {
    href: "/pencarian",
    label: "Cari",
    icon: Search,
    match: (p: string) => p === "/pencarian" || p.startsWith("/katalog"),
  },
  {
    href: "/pesan",
    label: "Pesan",
    icon: MessageSquare,
    match: (p: string) => p.startsWith("/pesan"),
  },
  {
    href: "/profil",
    label: "Profil",
    icon: User,
    match: (p: string) => p.startsWith("/profil"),
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/katalog")) return null;

  return (
    <nav className="fixed bottom-0 left-1/2 z-50 w-full max-w-[440px] -translate-x-1/2 border-t border-line bg-white/95 backdrop-blur-md">
      <ul className="grid grid-cols-4 px-2 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5">
        {ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="flex flex-col items-center gap-1 py-1"
              >
                <span
                  className={cn(
                    "flex h-8 w-14 items-center justify-center rounded-full transition-colors",
                    active ? "bg-maroon-pill text-maroon" : "text-[#8d8781]",
                  )}
                >
                  <Icon
                    className="h-[21px] w-[21px]"
                    strokeWidth={active ? 2.4 : 2}
                  />
                </span>
                <span
                  className={cn(
                    "text-[11px] leading-none",
                    active ? "font-bold text-maroon" : "font-medium text-[#8d8781]",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
