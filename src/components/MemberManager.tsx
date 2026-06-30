"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AppUser, UserRole } from "@/lib/types";

const ROLE_LABEL: Record<UserRole, string> = {
  staff: "スタッフ",
  admin: "管理者",
  owner: "オーナー",
};

export function MemberManager({
  members,
  currentUserId,
}: {
  members: AppUser[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("staff");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "追加に失敗しました");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setRole("staff");
    router.refresh();
  }

  async function changeRole(id: string, newRole: UserRole) {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role: newRole }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          メンバーを追加
        </h2>
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-2">
          <input
            className="input"
            placeholder="お名前"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="input"
            type="email"
            placeholder="メールアドレス"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder="初期パスワード（8文字以上）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          <select
            className="input"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            <option value="staff">スタッフ</option>
            <option value="admin">管理者</option>
          </select>
          {error && (
            <p className="text-sm text-red-600 sm:col-span-2">{error}</p>
          )}
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={loading}>
              {loading ? "追加中..." : "追加する"}
            </button>
          </div>
        </form>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">名前</th>
              <th className="px-4 py-3 font-medium">メール</th>
              <th className="px-4 py-3 font-medium">ロール</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {m.name}
                </td>
                <td className="px-4 py-3 text-slate-600">{m.email}</td>
                <td className="px-4 py-3">
                  {m.role === "owner" || m.id === currentUserId ? (
                    <span className="badge bg-slate-100 text-slate-600">
                      {ROLE_LABEL[m.role]}
                    </span>
                  ) : (
                    <select
                      className="input w-32"
                      value={m.role}
                      onChange={(e) =>
                        changeRole(m.id, e.target.value as UserRole)
                      }
                    >
                      <option value="staff">スタッフ</option>
                      <option value="admin">管理者</option>
                    </select>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
