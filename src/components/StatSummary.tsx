import Image from "next/image";
import type { AgentStat, Summary } from "@/lib/stats";
import { agentIcon } from "@/lib/valorant-api";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface p-4 text-center">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-xl font-bold">{value}</p>
    </div>
  );
}

export function SummaryGrid({ summary }: { summary: Summary }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Stat
        label={`勝率 (直近${summary.games}戦)`}
        value={`${summary.winRate.toFixed(0)}%`}
      />
      <Stat label="勝敗" value={`${summary.wins}勝 ${summary.losses}敗`} />
      <Stat label="K/D" value={summary.kd.toFixed(2)} />
      <Stat label="ヘッドショット率" value={`${summary.headshotRate.toFixed(1)}%`} />
    </div>
  );
}

export function AgentStatsList({ stats }: { stats: AgentStat[] }) {
  if (stats.length === 0) return null;

  const maxGames = Math.max(...stats.map((stat) => stat.games));

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">エージェント別成績</h2>
      <ul className="space-y-2">
        {stats.slice(0, 5).map((stat) => (
          <li key={stat.agentId} className="flex items-center gap-3 rounded-lg bg-surface p-3">
            <Image
              src={agentIcon(stat.agentId)}
              alt={stat.agentName}
              width={36}
              height={36}
              className="rounded"
            />
            <span className="w-24 truncate font-medium">{stat.agentName}</span>

            {/* 使用回数を横棒で表現する */}
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${(stat.games / maxGames) * 100}%` }}
              />
            </div>

            <span className="w-14 text-right text-sm text-muted">{stat.games}戦</span>
            <span className="w-20 text-right font-mono text-sm">
              勝率{stat.winRate.toFixed(0)}%
            </span>
            <span className="w-20 text-right font-mono text-sm text-muted">
              K/D {stat.kd.toFixed(2)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
