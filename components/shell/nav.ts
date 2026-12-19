import { BadgeDollarSign, ChartNoAxesColumn, GraduationCap, Nfc, Package, Radar, Receipt, Route, Store, Truck, type LucideIcon } from "lucide-react";

/** `lateral`: aparece só no menu do computador (a barra de baixo do celular não tem espaço). */
export type NavItem = { href: string; label: string; short: string; icon: LucideIcon; period: boolean; lateral?: boolean };

export const NAV: NavItem[] = [
  { href: "/", label: "Minhas vendas", short: "Vendas", icon: ChartNoAxesColumn, period: true },
  { href: "/placas", label: "Placas NFC", short: "Placas", icon: Nfc, period: false },
  { href: "/rota", label: "Rota de visitas", short: "Rota", icon: Route, period: false },
  { href: "/clientes", label: "Clientes", short: "Clientes", icon: Store, period: false },
  { href: "/estoque", label: "Estoque", short: "Estoque", icon: Package, period: false },
  { href: "/fornecedores", label: "Fornecedores", short: "Compras", icon: Truck, period: false },
  { href: "/despesas", label: "Despesas", short: "Despesas", icon: Receipt, period: true },
  { href: "/prospeccao", label: "Prospecção", short: "Leads", icon: Radar, period: false },
  { href: "/mentora", label: "Mentora", short: "Mentora", icon: GraduationCap, period: false },
  { href: "/assinaturas", label: "Assinaturas", short: "Assinaturas", icon: BadgeDollarSign, period: false, lateral: true },
];

/** Itens da barra de baixo do celular. */
export const NAV_CELULAR = NAV.filter((n) => !n.lateral);

export const EXTRA_TITLES: Record<string, string> = { "/configuracoes": "Configurações" };

export function activeNav(pathname: string) {
  return NAV.find((n) => (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href)));
}
