import Image from "next/image";
import Link from "next/link";
import type { PlayerMatchResult } from "@/lib/stats";
import { formatDate, formatDuration } from "@/lib/stats";
import { agentIcon, mapIcon } from "@/lib/valorant-api";

type Props = {
  result: PlayerMatchResult;
  /** 詳細ページの URL を組み立てるための、検索に使った Riot ID */
  name: string;
  tag: string;
};

export default function MatchCard({ result, name, tag }: Props) {
  const { match, player, won, roundsWon, roundsLost, placement } = result;
  const { kills, deaths, assists } = player.stats;

  const href =
    `/player/${encodeURIComponent(name)}/${encodeURIComponent(tag)}` +
    `/match/${match.metadata.match_id}`;

  // 勝敗に応じて左端のバーと文字色を変える。
  // 順位で表すモードは「負け」ではないので、1位以外は色を付けない
  const accentClass = placement
    ? placement.rank === 1
      ? "bg-win"
      : "bg-muted"
    : won === null
      ? "bg-muted"
      : won
        ? "bg-win"
        : "bg-loss";
  const resultLabel = won === null ? "—" : won ? "WIN" : "LOSE";
  const resultTextClass =
    won === null ? "text-muted" : won ? "text-win" : "text-loss";

  return (
    <li className="overflow-hidden rounded-lg bg-surface transition-colors hover:bg-surface-2">
      <Link href={href} className="flex" aria-label={`${match.metadata.map.name} の試合詳細`}>
        <div className={`w-1 shrink-0 ${accentClass}`} aria-hidden />

        <div className="flex flex-1 flex-wrap items-center gap-4 p-4">
          <Image
            src={agentIcon(player.agent.id)}
            alt={player.agent.name}
            width={48}
            height={48}
            className="rounded"
          />

          <div className="min-w-32">
            <p className="font-bold">{match.metadata.map.name}</p>
            <p className="text-xs text-muted">
              {match.metadata.queue.name ?? match.metadata.queue.id}
            </p>
          </div>

          <div className="text-center">
            {placement ? (
              <>
                <p
                  className={`font-mono text-lg font-bold ${
                    placement.rank === 1 ? "text-win" : ""
                  }`}
                >
                  {placement.rank}位
                </p>
                <p className="font-mono text-sm text-muted">
                  {placement.total}人中
                </p>
              </>
            ) : (
              <>
                <p className={`font-mono text-lg font-bold ${resultTextClass}`}>
                  {resultLabel}
                </p>
                {won !== null && (
                  <p className="font-mono text-sm text-muted">
                    {roundsWon} - {roundsLost}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="text-center">
            <p className="font-mono text-lg">
              {kills} <span className="text-muted">/</span>{" "}
              <span className="text-loss">{deaths}</span>{" "}
              <span className="text-muted">/</span> {assists}
            </p>
            <p className="text-xs text-muted">
              K/D {(deaths === 0 ? kills : kills / deaths).toFixed(2)}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-4">
            <div className="text-right text-xs text-muted">
              <p>{formatDate(match.metadata.started_at)}</p>
              <p>{formatDuration(match.metadata.game_length_in_ms)}</p>
            </div>
            <Image
              src={mapIcon(match.metadata.map.id)}
              alt=""
              width={64}
              height={36}
              // 幅・高さを両方CSSで指定しないと next/image が縦横比の警告を出す
              className="hidden h-9 w-16 rounded object-cover sm:block"
            />
          </div>
        </div>
      </Link>
    </li>
  );
}
