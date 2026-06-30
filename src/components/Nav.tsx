"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  roles: UserRole[];
  icon: string;
}

const ITEMS: NavItem[] = [
  { href: "/dashboard", label: "ダッシュボード", roles: ["staff", "admin", "owner"], icon: "◈" },
  { href: "/recordings", label: "録音", roles: ["staff", "admin", "owner"], icon: "♪" },
  { href: "/results", label: "評価結果", roles: ["staff", "admin", "owner"], icon: "✦" },
  { href: "/admin/evaluations", label: "評価レビュー", roles: ["admin", "owner"], icon: "✎" },
  { href: "/admin/staff", label: "スタッフ記録", roles: ["admin", "owner"], icon: "❖" },
  { href: "/admin/criteria", label: "評価軸の管理", roles: ["admin", "owner"], icon: "⚖" },
  { href: "/admin/members", label: "メンバー管理", roles: ["owner"], icon: "✣" },
];

const ROLE_LABEL: Record<UserRole, string> = {
  staff: "スタッフ",
  admin: "管理者",
  owner: "オーナー",
};

export function Nav({
  role,
  name,
  orgName,
}: {
  role: UserRole;
  name: string;
  orgName: string;
}) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => i.roles.includes(role));

  return (
    <aside className="no-print flex w-64 flex-col bg-charcoal-gradient text-cream-100">
      {/* ブランドヘッダー */}
      <div className="border-b border-gold-600/20 p-5">
        <div className="flex items-center gap-2">
          <span className="text-2xl text-gold-400">❦</span>
          <span className="font-serif text-base font-semibold tracking-wide text-gold-300">
            {orgName}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-gradient text-xs font-bold text-charcoal-900">
            {name.slice(0, 1)}
          </span>
          <div className="text-xs">
            <div className="text-cream-100">{name}</div>
            <div className="text-gold-400/70">{ROLE_LABEL[role]}</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {items.map((item, i) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{ animationDelay: `${i * 40}ms` }}
              className={`group flex animate-fade-in-up items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                active
                  ? "bg-gold-gradient text-charcoal-900 shadow-gold"
                  : "text-cream-100/70 hover:bg-white/5 hover:text-gold-300"
              }`}
            >
              <span
                className={`text-base ${active ? "text-charcoal-800" : "text-gold-400/80 group-hover:text-gold-300"}`}
              >
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <form
        action="/auth/signout"
        method="post"
        className="border-t border-gold-600/20 p-3"
      >
        <button
          type="submit"
          className="w-full rounded-lg border border-gold-600/30 px-3 py-2 text-sm text-cream-100/80 transition-colors hover:border-gold-400 hover:text-gold-300"
        >
          ログアウト
        </button>
      </form>
    </aside>
  );
}
