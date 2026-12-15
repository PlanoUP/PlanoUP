"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Boxes, GanttChartSquare, LayoutList, Package, Map, Wallet, Lock, Unlock, KeyRound, ClipboardCheck, FileText, FileDown, Users, Milestone } from "lucide-react";
import { useBravaData } from "@/lib/brava/context";
import { useEditAuth } from "@/lib/brava/editAuthContext";
import { formatShort } from "@/lib/brava/date-utils";
import { cn } from "@/lib/brava/cn";

const TANQUES_NAV_ITEMS = [
  { href: "/brava", label: "Visão Geral", icon: LayoutGrid, matchExact: true },
  { href: "/brava/mapa", label: "Mapa", icon: Map, matchExact: true },
  { href: "/brava/campo", label: "Campo", icon: ClipboardCheck, matchExact: true },
  { href: "/brava/paradas", label: "Paradas", icon: Milestone, matchExact: true, matchPrefix: true },
  { href: "/brava/consolidado", label: "Consolidado", icon: GanttChartSquare, matchExact: true },
  { href: "/brava/reports", label: "Relatório Executivo", icon: FileText, matchExact: true },
  { href: "/brava/relatorio-semanal", label: "Relatório Semanal (PDF)", icon: FileDown, matchExact: true },
  { href: "/brava/usuarios", label: "Usuários", icon: Users, matchExact: true },
];

const UNIDADES_NAV_ITEMS = [
  { href: "/brava/unidades", label: "Visão Geral", icon: LayoutGrid, matchExact: true },
  { href: "/brava/unidades#equipment-control", label: "Equipment Control", icon: Boxes, matchExact: false },
  { href: "/brava/unidades#cronograma", label: "Cronograma", icon: LayoutList, matchExact: false },
  { href: "/brava/paradas", label: "Paradas", icon: Milestone, matchExact: true, matchPrefix: true },
  { href: "/brava/unidades/mapa", label: "Mapa", icon: Map, matchExact: true },
  { href: "/brava/unidades/custos", label: "Custos", icon: Wallet, matchExact: true },
  { href: "/brava/unidades/materiais", label: "Materiais", icon: Package, matchExact: true },
  { href: "/brava/unidades/consolidado", label: "Consolidado", icon: GanttChartSquare, matchExact: true },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { today } = useBravaData();
  const { isEditor, requireEditor, lock, changePassword } = useEditAuth();

  const isUnidades = pathname.startsWith("/brava/unidades");
  const navItems = isUnidades ? UNIDADES_NAV_ITEMS : TANQUES_NAV_ITEMS;

  async function handleChangePassword() {
    const currentPassword = window.prompt("Senha atual:");
    if (!currentPassword) return;
    const newPassword = window.prompt("Nova senha (mín. 4 caracteres):");
    if (!newPassword) return;
    const error = await changePassword(currentPassword, newPassword);
    window.alert(error ?? "Senha alterada com sucesso.");
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-brava-border bg-brava-white lg:flex">
      <div className="flex h-[72px] items-center gap-3 border-b border-brava-border px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-brava-sm bg-brava-blue">
          <span className="font-mono text-[17px] font-extrabold leading-none text-brava-accent">B</span>
        </div>
        <div className="leading-tight">
          <p className="text-[13.5px] font-extrabold tracking-tight text-brava-blue-dark">BRAVA ENERGIA</p>
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-brava-text-secondary">
            Shutdown Control
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 border-b border-brava-border p-3">
        <Link
          href="/brava"
          className={cn(
            "rounded-brava-sm px-2 py-2 text-center text-[11.5px] font-bold uppercase tracking-wide transition-colors",
            !isUnidades ? "bg-brava-blue text-brava-white" : "text-brava-text-secondary hover:bg-brava-bg"
          )}
        >
          Tanques
        </Link>
        <Link
          href="/brava/unidades"
          className={cn(
            "rounded-brava-sm px-2 py-2 text-center text-[11.5px] font-bold uppercase tracking-wide transition-colors",
            isUnidades ? "bg-brava-blue text-brava-white" : "text-brava-text-secondary hover:bg-brava-bg"
          )}
        >
          Unidades
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 px-4 py-5">
        {navItems.map((item) => {
          const active = "matchPrefix" in item && item.matchPrefix
            ? pathname.startsWith(item.href)
            : item.matchExact
              ? pathname === item.href
              : false;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-brava-sm px-3 py-2.5 text-[13.5px] font-medium transition-colors",
                active
                  ? "bg-brava-blue text-brava-white"
                  : "text-brava-text-secondary hover:bg-brava-bg hover:text-brava-blue-dark"
              )}
            >
              {active && <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-brava-accent" />}
              <Icon className="h-[17px] w-[17px]" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-brava-border px-6 py-4">
        <button
          type="button"
          onClick={() => (isEditor ? lock() : requireEditor())}
          className={cn(
            "flex w-full items-center gap-2 rounded-brava-sm border px-2.5 py-2 text-[11.5px] font-semibold transition-colors",
            isEditor
              ? "border-brava-success-border bg-brava-success-bg text-brava-success"
              : "border-brava-border bg-brava-white text-brava-text-secondary hover:border-brava-blue/40 hover:text-brava-blue"
          )}
        >
          {isEditor ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          {isEditor ? "Modo Edição Ativo" : "Desbloquear Edição"}
        </button>
        {isEditor && (
          <button
            type="button"
            onClick={handleChangePassword}
            className="mt-1.5 flex w-full items-center gap-1.5 px-1 text-[10.5px] font-medium text-brava-text-secondary transition-colors hover:text-brava-blue"
          >
            <KeyRound className="h-3 w-3" />
            Alterar senha
          </button>
        )}

        <div className="mt-3 flex items-center gap-2.5 border-t border-brava-border pt-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brava-accent opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-brava-accent" />
          </span>
          <p className="text-[11.5px] font-semibold text-brava-blue-dark">Sistema operacional</p>
        </div>
        <p className="mt-1.5 text-[11px] text-brava-text-secondary">Atualizado em {formatShort(today)}</p>
        <p className="mt-3 border-t border-brava-border pt-3 text-[10.5px] leading-relaxed text-brava-text-secondary">
          Shutdown Control System
          <br />
          Polo Potiguar — TAG / ATI
        </p>
      </div>
    </aside>
  );
}
