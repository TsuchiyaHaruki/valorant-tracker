/**
 * 動的ルートに loading を置くと、クリック直後に即座に画面が切り替わる。
 * （Next.js がこのファイルを事前取得して <Suspense> の fallback にしてくれる）
 */
export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-5 w-48 animate-pulse rounded bg-surface" />
      <div className="h-28 animate-pulse rounded-lg bg-surface" />
      <div className="h-64 animate-pulse rounded-lg bg-surface" />
      <div className="h-64 animate-pulse rounded-lg bg-surface" />
    </div>
  );
}
