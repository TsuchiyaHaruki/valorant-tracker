import PlayerSearch from "@/components/PlayerSearch";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8 py-8">
      <div className="space-y-2 text-center">
        <h1 className="font-mono text-3xl font-bold tracking-wide">
          VALORANT 戦績検索
        </h1>
        <p className="text-sm text-muted">
          Riot ID を入力すると、現在のランクと直近の試合結果を表示します
        </p>
      </div>

      <PlayerSearch />
    </div>
  );
}
