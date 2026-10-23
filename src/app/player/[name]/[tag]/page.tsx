import MatchHistory from "@/components/MatchHistory";
import RankCard from "@/components/RankCard";
import { ApiKeySetupPanel, ErrorPanel } from "@/components/StatusPanel";
import { toLoadFailure, type LoadFailure } from "@/lib/errors";
import { getAccount, getMatches, getMmr } from "@/lib/henrik";
import { toPlayerResults, type PlayerMatchResult } from "@/lib/stats";
import { isRegion, type Account, type Mmr } from "@/lib/types";
import { fetchLatestTierTableUuid } from "@/lib/valorant-api";

type Props = {
  // Next.js 15 以降、params は Promise なので await が必要
  params: Promise<{ name: string; tag: string }>;
};

/** 取得結果を「成功」か「失敗の理由」に正規化した型 */
type LoadResult =
  | {
      ok: true;
      account: Account;
      mmr: Mmr;
      tierTableUuid: string;
      results: PlayerMatchResult[];
    }
  | LoadFailure;

/**
 * データ取得とエラー分類だけを担当する。
 * JSX を try/catch の中で組み立てないために、描画とは完全に分けている。
 */
async function loadPlayer(name: string, tag: string): Promise<LoadResult> {
  try {
    // 先にアカウントを引いて、そこに含まれる地域をあとの2つのAPIに渡す
    const account = await getAccount(name, tag);

    if (!isRegion(account.region)) {
      return {
        ok: false,
        kind: "error",
        title: "対応していない地域です",
        message: `地域コード: ${account.region}`,
      };
    }

    // 互いに依存しないので並列で取得する
    const [mmr, matches, tierTableUuid] = await Promise.all([
      getMmr(account.region, name, tag),
      // 2ページ = 20試合。モード別に分けても各タブに十分な件数が残る
      getMatches(account.region, name, tag, 2),
      fetchLatestTierTableUuid(),
    ]);

    return {
      ok: true,
      account,
      mmr,
      tierTableUuid,
      results: toPlayerResults(matches, account.puuid),
    };
  } catch (error) {
    return toLoadFailure(error, "プレイヤーが見つかりません");
  }
}

export async function generateMetadata({ params }: Props) {
  const { name, tag } = await params;
  return {
    title: `${decodeURIComponent(name)}#${decodeURIComponent(tag)} | VALORANT Tracker`,
  };
}

export default async function PlayerPage({ params }: Props) {
  const rawParams = await params;
  const name = decodeURIComponent(rawParams.name);
  const tag = decodeURIComponent(rawParams.tag);

  const loaded = await loadPlayer(name, tag);

  if (!loaded.ok) {
    return loaded.kind === "missing-key" ? (
      <ApiKeySetupPanel />
    ) : (
      <ErrorPanel title={loaded.title} message={loaded.message} />
    );
  }

  const { account, mmr, tierTableUuid, results } = loaded;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">
          {account.name}
          <span className="text-muted">#{account.tag}</span>
        </h1>
      </header>

      <RankCard
        mmr={mmr}
        tierTableUuid={tierTableUuid}
        accountLevel={account.account_level}
      />

      {results.length === 0 ? (
        <p className="rounded-lg bg-surface p-6 text-center text-muted">
          直近の試合データが見つかりませんでした
        </p>
      ) : (
        <MatchHistory results={results} name={name} tag={tag} />
      )}
    </div>
  );
}
