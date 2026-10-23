"use client";

import { useMemo, useState } from "react";
import MatchCard from "@/components/MatchCard";
import { AgentStatsList, SummaryGrid } from "@/components/StatSummary";
import { byAgent, summarize, type PlayerMatchResult } from "@/lib/stats";

const ALL = "すべて";

/** キューの表示名。name が空のモードがあるので id でフォールバックする */
function queueLabel(result: PlayerMatchResult): string {
  const { queue } = result.match.metadata;
  return queue.name ?? queue.id;
}

type Props = {
  results: PlayerMatchResult[];
  /** 各試合の詳細ページへリンクするために必要 */
  name: string;
  tag: string;
};

export default function MatchHistory({ results, name, tag }: Props) {
  const [selectedMode, setSelectedMode] = useState(ALL);

  // 実際にプレイしたモードだけをタブにする（試合数の多い順）
  const tabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const result of results) {
      const label = queueLabel(result);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const modes = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([label, count]) => ({ label, count }));

    return [{ label: ALL, count: results.length }, ...modes];
  }, [results]);

  const visibleResults =
    selectedMode === ALL
      ? results
      : results.filter((result) => queueLabel(result) === selectedMode);

  // 集計もタブに連動させる（デスマッチ込みの勝率が混ざらないように）
  const summary = summarize(visibleResults);
  const agentStats = byAgent(visibleResults);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            aria-selected={selectedMode === tab.label}
            onClick={() => setSelectedMode(tab.label)}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
              selectedMode === tab.label
                ? "bg-accent text-white"
                : "bg-surface text-muted hover:text-foreground"
            }`}
          >
            {tab.label}
            <span className="ml-1.5 opacity-70">{tab.count}</span>
          </button>
        ))}
      </div>

      {visibleResults.length === 0 ? (
        <p className="rounded-lg bg-surface p-6 text-center text-muted">
          このモードの試合はありません
        </p>
      ) : (
        <>
          <SummaryGrid summary={summary} />
          <AgentStatsList stats={agentStats} />

          <section className="space-y-3">
            <h2 className="text-lg font-bold">
              {selectedMode === ALL ? "直近の試合" : `直近の試合（${selectedMode}）`}
            </h2>
            <ul className="space-y-2">
              {visibleResults.map((result) => (
                <MatchCard
                  key={result.match.metadata.match_id}
                  result={result}
                  name={name}
                  tag={tag}
                />
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
