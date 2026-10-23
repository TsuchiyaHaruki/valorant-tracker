/**
 * 全エージェントぶんがビルド時に生成されるので通常は表示されないが、
 * 開発時と、新エージェント追加直後のリクエストのために置いている。
 */
export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-5 w-48 animate-pulse rounded bg-surface" />
      <div className="h-64 animate-pulse rounded-lg bg-surface" />
      <div className="h-24 animate-pulse rounded-lg bg-surface" />
      <div className="h-80 animate-pulse rounded-lg bg-surface" />
    </div>
  );
}
