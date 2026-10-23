import AgentGrid from "@/components/AgentGrid";
import { fetchAgents } from "@/lib/valorant-api";

export const metadata = {
  title: "エージェント図鑑 | VALORANT Tracker",
};

/**
 * Server Component。データ取得はサーバー側で完了してから HTML が返るので、
 * ブラウザ側でのローディング表示が不要になる。
 * 絞り込み UI だけをクライアントコンポーネント（AgentGrid）に分離している。
 */
export default async function AgentsPage() {
  const agents = await fetchAgents();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">エージェント図鑑</h1>
        <p className="mt-1 text-sm text-muted">
          valorant-api.com から取得した全 {agents.length} 体のエージェント
        </p>
      </div>
      <AgentGrid agents={agents} />
    </div>
  );
}
