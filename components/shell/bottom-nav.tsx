"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Lock } from "lucide-react";
import { NAV_CELULAR as NAV } from "./nav";
import { BarraCarregando, useNavOtimista } from "./nav-otimista";
import { NeonIcon, useBurst } from "./neon-icon";

export function BottomNav({ bloqueados = [] }: { bloqueados?: readonly string[] }) {
  const { ativo: active, carregando, marcar, adiantar } = useNavOtimista();
  const { bursts, fire } = useBurst();
  return (
    <>
      <BarraCarregando ativa={carregando} />
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
          {NAV.map((item) => {
            const isActive = active?.href === item.href;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onPointerDown={() => adiantar(item.href)}
                  onClick={(e) => {
                    marcar(item.href, e);
                    fire(item.href);
                  }}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-0.5 text-11 font-medium outline-hidden transition-[color,transform] duration-150 ease-out-strong active:scale-[0.96] focus-visible:bg-sidebar-active",
                    isActive ? "text-sidebar-strong" : "text-sidebar-muted",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="bottom-active"
                      className="nav-glow-bar absolute top-0 h-[2px] w-8 rounded-full"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative">
                    <NeonIcon icon={Icon} active={isActive} burst={bursts[item.href] ?? 0} size={20} />
                    {bloqueados.includes(item.href) && (
                      <Lock aria-label="só para assinantes" className="absolute -right-2 -top-1 size-3 rounded-full bg-sidebar p-px" strokeWidth={2.25} />
                    )}
                  </span>
                  {item.short}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
