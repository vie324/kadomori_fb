"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  roles: UserRole[];
}

const ITEMS: NavItem[] = [
  { href: "/dashboard", label: "ダッシュボード", roles: ["staff", "admin", "owner"] },
  { href: "/recordings", label: "録音", roles: ["staff", "admin", "owner"] },
  { href: "/results", label: "評価結果", roles: ["staff", "admin", "owner"] },
  { href: "/admin/evaluations", label: "評価レビュー", roles: ["admin", "owner"] },
  { href: "/admin/criteria", label: "評価軸の管理", roles: ["admin", "owner"] },
  { href: "/admin/members", label: "メンバー管理", roles: ["owner"] },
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
    <aside className="flex w-60 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-4">
        <div className="text-sm font-semibold text-slate-900">{orgName}</div>
        <div className="mt-1 text-xs text-slate-500">
          {name}（{ROLE_LABEL[role]}）
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-2">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-md px-3 py-2 text-sm font-medium ${
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <form action="/auth/signout" method="post" className="border-t border-slate-200 p-2">
        <button type="submit" className="btn-secondary w-full">
          ログアウト
        </button>
      </form>
    </aside>
  );
}
