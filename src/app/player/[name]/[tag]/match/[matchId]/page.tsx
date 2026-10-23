import Image from "next/image";
import Link from "next/link";
import MatchScoreboard from "@/components/MatchScoreboard";
import { ApiKeySetupPanel, ErrorPanel } from "@/components/StatusPanel";
import { toLoadFailure, type LoadFailure } from "@/lib/errors";
import { getAccount, getMatch } from "@/lib/henrik";
import { buildScoreboard, formatDate, formatDuration, type ScoreboardTeam } from "@/lib/stats";
import { isRegion, type Match } from "@/lib/types";
import { fetchLatestTierTableUuid, mapSplash } from "@/lib/valorant-api";

type Props = {
  // Next.js 15 以降、params は Promise なので await が必要
  params: Promise<{ name: string; tag: string; matchId: string }>;
};

type LoadResult =
  | { ok: true; match: Match; teams: ScoreboardTeam[]; tierTableUuid: string }
  | LoadFailure;

/** 取得とエラー分類だけを担当する（描画と混ぜないため） */
async function loadMatch(
  name: string,
  tag: string,
  matchId: string,
): Promise<LoadResult> {
  try {
    // 試合取得には地域が要る。アカウント情報は長めにキャッシュされているので
    // 一覧ページから遷移してきた場合はほぼ再リクエストにならない
    const account = await getAccount(name, tag);

    if (!isRegion(account.region)) {
      return {
        ok: false,
        kind: "error",
        title: "対応していない地域です",
        message: `地域コード: ${account.region}`,
      };
    }

    const [match, tierTableUuid] = await Promise.all([
      getMatch(account.region, matchId),
      fetchLatestTierTableUuid(),
    ]);

    return {
      ok: true,
      match,
      teams: buildScoreboard(match, account.puuid),
      tierTableUuid,
    };
  } catch (error) {
    return toLoadFailure(error, "試合が見つかりません");
  }
}

export async function generateMetadata({ params }: Props) {
  const { name, tag } = await params;
  return {
    title: `試合詳細 | ${decodeURIComponent(name)}#${decodeURIComponent(tag)}`,
  };
}

export default async function MatchDetailPage({ params }: Props) {
  const rawParams = await params;
  const name = decodeURIComponent(rawParams.name);
  const tag = decodeURIComponent(rawParams.tag);

  const playerHref = `/player/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`;
  const loaded = await loadMatch(name, tag, rawParams.matchId);

  if (!loaded.ok) {
    return loaded.kind === "missing-key" ? (
      <ApiKeySetupPanel />
    ) : (
      <ErrorPanel
        title={loaded.title}
        message={loaded.message}
        backHref={playerHref}
        backLabel="戦績に戻る"
      />
    );
  }

  const { match, teams, tierTableUuid } = loaded;

  return (
    <div className="space-y-6">
      <Link
        href={playerHref}
        className="inline-block text-sm text-muted transition-colors hover:text-foreground"
      >
        ← {name}#{tag} の戦績に戻る
      </Link>

      <MatchHeader match={match} teams={teams} />
      <MatchScoreboard teams={teams} tierTableUuid={tierTableUuid} />
    </div>
  );
}

function MatchHeader({ match, teams }: { match: Match; teams: ScoreboardTeam[] }) {
  const { metadata } = match;
  // teams は自分のチームが先頭。デスマッチなどではスコア表示自体を省く
  const [own, opponent] = teams;
  const hasScore = own?.won !== null && opponent !== undefined;

  return (
    <section className="relative overflow-hidden rounded-lg bg-surface">
      <Image
        src={mapSplash(metadata.map.id)}
        alt=""
        fill
        sizes="(max-width: 1024px) 100vw, 1024px"
        className="object-cover opacity-25"
      />

      <div className="relative flex flex-wrap items-center gap-x-8 gap-y-4 p-6">
        <div>
          <h1 className="text-2xl font-bold">{metadata.map.name}</h1>
          <p className="text-sm text-muted">
            {metadata.queue.name ?? metadata.queue.id} ・{" "}
            {formatDate(metadata.started_at)} ・{" "}
            {formatDuration(metadata.game_length_in_ms)}
          </p>
        </div>

        {hasScore && (
          <p className="ml-auto font-mono text-4xl font-bold">
            <span className={own.won ? "text-win" : "text-loss"}>
              {own.roundsWon}
            </span>
            <span className="text-muted"> - </span>
            <span className={own.won ? "text-loss" : "text-win"}>
              {own.roundsLost}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}
