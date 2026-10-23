"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

/**
 * Riot ID の検索フォーム。
 * 送信時にまず /api/account を叩いて実在確認し、成功したら戦績ページへ遷移する。
 */
export default function PlayerSearch() {
  const router = useRouter();
  const [riotId, setRiotId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    // 「名前#タグ」形式を分解する。名前側に # は入らないので最後の # で切る
    const separatorIndex = riotId.lastIndexOf("#");
    if (separatorIndex < 1 || separatorIndex === riotId.length - 1) {
      setError("「名前#タグ」の形式で入力してください（例: sample#0000）");
      return;
    }

    const name = riotId.slice(0, separatorIndex).trim();
    const tag = riotId.slice(separatorIndex + 1).trim();

    setIsLoading(true);
    try {
      const params = new URLSearchParams({ name, tag });
      const res = await fetch(`/api/account?${params}`);
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "検索に失敗しました");
        return;
      }

      router.push(`/player/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`);
    } catch {
      setError("通信に失敗しました。時間をおいて再度お試しください");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={riotId}
          onChange={(event) => setRiotId(event.target.value)}
          placeholder="sample#0000"
          aria-label="Riot ID"
          className="flex-1 rounded border border-surface-2 bg-surface px-4 py-3 outline-none placeholder:text-muted focus:border-accent"
        />
        <button
          type="submit"
          disabled={isLoading || riotId.trim() === ""}
          className="rounded bg-accent px-6 py-3 font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLoading ? "検索中..." : "検索"}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-loss">
          {error}
        </p>
      )}
    </form>
  );
}
