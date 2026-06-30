"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteCriteriaButton({ id }: { id: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function remove() {
    if (!confirm("この評価軸を削除しますか？この操作は取り消せません。")) return;
    setLoading(true);
    const res = await fetch(`/api/criteria/${id}`, { method: "DELETE" });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || "削除に失敗しました");
      return;
    }
    router.push("/admin/criteria");
    router.refresh();
  }

  return (
    <button onClick={remove} className="btn-danger" disabled={loading}>
      {loading ? "削除中..." : "削除"}
    </button>
  );
}
