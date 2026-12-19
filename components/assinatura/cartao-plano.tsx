import { LogoMark } from "@/components/shell/logo";

/** Cartão do plano, no clima da tela de abertura: roxo neon com a marca. */
export function CartaoPlano({ className = "" }: { className?: string }) {
  return (
    <div className={`relative aspect-[1.6] w-full max-w-[420px] overflow-hidden rounded-[22px] shadow-pop ring-1 ring-white/15 ${className}`}>
      <div className="absolute inset-0 bg-[url(/app/abertura-roxo.webp)] bg-cover bg-center" />
      <div className="absolute inset-0 bg-gradient-to-br from-black/55 via-black/25 to-black/70" />
      <div className="relative flex h-full flex-col justify-between p-5 text-white">
        <div className="flex items-start justify-between">
          <span className="text-12 font-semibold tracking-[0.14em] uppercase">Basik7</span>
          <span className="font-mono text-11 tracking-wide text-white/70">PAINEL · VENDAS</span>
        </div>
        <div className="flex items-end justify-between gap-3">
          <span className="text-28 font-semibold tracking-[-0.02em]">Plano Basik7</span>
          <LogoMark className="size-11" />
        </div>
      </div>
    </div>
  );
}
