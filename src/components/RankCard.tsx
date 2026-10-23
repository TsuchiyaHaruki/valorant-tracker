import Image from "next/image";
import type { Mmr } from "@/lib/types";
import { rankIcon } from "@/lib/valorant-api";

type Props = {
  mmr: Mmr;
  tierTableUuid: string;
  accountLevel: number;
};

export default function RankCard({ mmr, tierTableUuid, accountLevel }: Props) {
  const { current, peak } = mmr;
  const lastChange = current.last_change;

  return (
    <section className="flex flex-wrap items-center gap-6 rounded-lg bg-surface p-6">
      <Image
        src={rankIcon(current.tier.id, tierTableUuid)}
        alt={current.tier.name}
        width={96}
        height={96}
        // 画面最上部の大きな画像なので優先的に読み込む
        priority
        className="shrink-0"
      />

      <div className="space-y-1">
        <p className="text-xs text-muted">現在のランク</p>
        <p className="text-2xl font-bold">{current.tier.name}</p>
        <p className="text-sm text-muted">
          {current.rr} RR
          {lastChange !== 0 && (
            <span className={lastChange > 0 ? "text-win" : "text-loss"}>
              {" "}
              ({lastChange > 0 ? "+" : ""}
              {lastChange})
            </span>
          )}
        </p>
      </div>

      <dl className="ml-auto grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
        <dt className="text-muted">最高ランク</dt>
        <dd className="text-right font-medium">
          {peak ? `${peak.tier.name} (${peak.season.short})` : "—"}
        </dd>

        <dt className="text-muted">アカウントレベル</dt>
        <dd className="text-right font-medium">{accountLevel}</dd>

        {current.leaderboard_placement && (
          <>
            <dt className="text-muted">リーダーボード</dt>
            <dd className="text-right font-medium text-accent">
              #{current.leaderboard_placement.rank}
            </dd>
          </>
        )}
      </dl>
    </section>
  );
}
