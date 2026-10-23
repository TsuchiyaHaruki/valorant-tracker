import Image from "next/image";
import Link from "next/link";
import type { ScoreboardEntry, ScoreboardTeam } from "@/lib/stats";
import type { MatchPlayer } from "@/lib/types";
import { agentIcon, rankIcon } from "@/lib/valorant-api";

type Props = {
  teams: ScoreboardTeam[];
  tierTableUuid: string;
};

/** パーティーごとの色。5人パーティーまでを想定して5色用意する */
const PARTY_COLORS = [
  "bg-sky-400",
  "bg-amber-400",
  "bg-fuchsia-400",
  "bg-lime-400",
  "bg-orange-400",
];

export default function MatchScoreboard({ teams, tierTableUuid }: Props) {
  return (
    <div className="space-y-6">
      {teams.map((team) => (
        <TeamTable key={team.teamId} team={team} tierTableUuid={tierTableUuid} />
      ))}
    </div>
  );
}

function TeamTable({
  team,
  tierTableUuid,
}: {
  team: ScoreboardTeam;
  tierTableUuid: string;
}) {
  const resultClass =
    team.won === null ? "text-muted" : team.won ? "text-win" : "text-loss";

  return (
    <section className="overflow-hidden rounded-lg bg-surface">
      <header className="flex items-baseline gap-3 px-4 py-3">
        <h2 className="font-bold">{team.label}</h2>
        {team.won !== null && (
          <>
            <span className={`font-mono text-sm font-bold ${resultClass}`}>
              {team.won ? "WIN" : "LOSE"}
            </span>
            <span className="font-mono text-sm text-muted">
              {team.roundsWon} - {team.roundsLost}
            </span>
          </>
        )}
      </header>

      {/* 列が多いので、狭い画面では表だけ横スクロールさせる */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-3xl table-fixed border-collapse text-sm">
          {/*
            表は味方・敵で分かれているので、幅を内容から自動計算させると
            名前の長さによって2つの表で列の位置がズレる。
            colgroup で固定幅を指定して、上下の列を必ず揃える。
          */}
          <colgroup>
            <col />
            <col className="w-16" />
            <col className="w-18" />
            <col className="w-12" />
            <col className="w-12" />
            <col className="w-12" />
            <col className="w-14" />
            <col className="w-16" />
            <col className="w-18" />
          </colgroup>
          <thead>
            <tr className="border-y border-surface-2 text-xs text-muted">
              <th className="px-4 py-2 text-left font-normal">プレイヤー</th>
              <th className="px-2 py-2 text-center font-normal">ランク</th>
              <th className="px-2 py-2 text-right font-normal">
                {team.roundBased ? "ACS" : "スコア"}
              </th>
              <th className="px-2 py-2 text-right font-normal">K</th>
              <th className="px-2 py-2 text-right font-normal">D</th>
              <th className="px-2 py-2 text-right font-normal">A</th>
              <th className="px-2 py-2 text-right font-normal">+/-</th>
              <th className="px-2 py-2 text-right font-normal">HS%</th>
              <th className="px-4 py-2 text-right font-normal">ADR</th>
            </tr>
          </thead>
          <tbody>
            {team.entries.map((entry) => (
              <PlayerRow
                key={entry.player.puuid}
                entry={entry}
                tierTableUuid={tierTableUuid}
                roundBased={team.roundBased}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** 算出できなかった値は 0 ではなく「—」で出す */
const orDash = (value: number | null, suffix = "") =>
  value === null ? "—" : `${value.toFixed(0)}${suffix}`;

/**
 * プレイヤー名の欄。その人の戦績ページへのリンクにする。
 *
 * リンク先は「試合当時の Riot ID」なので、改名後だと 404 になりうる。
 * それは戦績ページ側がエラー画面で扱う。
 */
function PlayerCell({
  player,
  isSelf,
  partyIndex,
}: {
  player: MatchPlayer;
  isSelf: boolean;
  partyIndex: number | null;
}) {
  const content = (
    <>
      {/* パーティーが同じ人を色の縦線で示す。ソロの人は幅だけ揃える */}
      <span
        className={`h-8 w-1 shrink-0 rounded-full ${
          partyIndex === null ? "" : PARTY_COLORS[partyIndex % PARTY_COLORS.length]
        }`}
        aria-hidden
      />
      <Image
        src={agentIcon(player.agent.id)}
        alt={player.agent.name}
        width={32}
        height={32}
        className="shrink-0 rounded"
      />
      <div className="min-w-0">
        <p
          className={`truncate group-hover:underline ${
            isSelf ? "font-bold text-accent" : ""
          }`}
        >
          {player.name}
          <span className="text-muted">#{player.tag}</span>
        </p>
        <p className="truncate text-xs text-muted">
          {player.agent.name} ・ Lv{player.account_level}
        </p>
      </div>
    </>
  );

  // 名前を伏せているプレイヤーは Riot ID で検索できないのでリンクにしない
  if (!player.name || !player.tag) {
    return <div className="flex items-center gap-3">{content}</div>;
  }

  return (
    <Link
      href={`/player/${encodeURIComponent(player.name)}/${encodeURIComponent(player.tag)}`}
      className="group flex items-center gap-3"
    >
      {content}
    </Link>
  );
}

function PlayerRow({
  entry,
  tierTableUuid,
  roundBased,
}: {
  entry: ScoreboardEntry;
  tierTableUuid: string;
  roundBased: boolean;
}) {
  const { player, isSelf, partyIndex } = entry;
  const { kills, deaths, assists, score } = player.stats;
  const diff = kills - deaths;

  return (
    <tr className={isSelf ? "bg-surface-2" : undefined}>
      <td className="px-4 py-2">
        <PlayerCell player={player} isSelf={isSelf} partyIndex={partyIndex} />
      </td>

      <td className="px-2 py-2">
        <RankCell tierId={player.tier.id} tierName={player.tier.name} uuid={tierTableUuid} />
      </td>

      <td className="px-2 py-2 text-right font-mono">
        {roundBased ? orDash(entry.combatScore) : score}
      </td>
      <td className="px-2 py-2 text-right font-mono">{kills}</td>
      <td className="px-2 py-2 text-right font-mono text-muted">{deaths}</td>
      <td className="px-2 py-2 text-right font-mono">{assists}</td>
      <td
        className={`px-2 py-2 text-right font-mono ${
          diff > 0 ? "text-win" : diff < 0 ? "text-loss" : "text-muted"
        }`}
      >
        {diff > 0 ? `+${diff}` : diff}
      </td>
      <td className="px-2 py-2 text-right font-mono text-muted">
        {orDash(entry.headshotRate, "%")}
      </td>
      <td className="px-4 py-2 text-right font-mono text-muted">
        {orDash(entry.damagePerRound)}
      </td>
    </tr>
  );
}

/** ランクなしのモードでは tier.id が 0 になり、エンブレム画像も存在しない */
function RankCell({
  tierId,
  tierName,
  uuid,
}: {
  tierId: number;
  tierName: string;
  uuid: string;
}) {
  if (tierId <= 0) return <p className="text-center text-xs text-muted">—</p>;

  return (
    <div className="flex justify-center" title={tierName}>
      <Image src={rankIcon(tierId, uuid)} alt={tierName} width={28} height={28} />
    </div>
  );
}
