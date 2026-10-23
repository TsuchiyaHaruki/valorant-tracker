import type { Agent } from "./types";

/**
 * valorant-api.com（コミュニティ運営の静的データDB）。
 * API キー不要・CORS 許可済みなので、サーバー/クライアントどちらからでも呼べる。
 */
const BASE_URL = "https://valorant-api.com/v1";

/** 画像は CDN の URL 規則が固定なので、UUID から直接組み立てられる */
export const agentIcon = (agentId: string) =>
  `https://media.valorant-api.com/agents/${agentId}/displayicon.png`;

export const mapIcon = (mapId: string) =>
  `https://media.valorant-api.com/maps/${mapId}/listviewicon.png`;

/** マップの横長イメージ。試合詳細のヘッダー用 */
export const mapSplash = (mapId: string) =>
  `https://media.valorant-api.com/maps/${mapId}/splash.png`;

/** ランクエンブレム。tierId は HenrikDev の tier.id をそのまま渡す */
export const rankIcon = (tierId: number, tableUuid: string) =>
  `https://media.valorant-api.com/competitivetiers/${tableUuid}/${tierId}/largeicon.png`;

/**
 * エージェントのイメージカラーから、ポートレートの背景グラデーションを組み立てる。
 * 値は `#` なしの8桁 RGBA。末尾のアルファを落とさないと下地が透けて色が濁るので、
 * 先頭6桁だけを使う。
 */
export const agentGradient = (colors: string[]) =>
  `linear-gradient(160deg, ${colors.map((color) => `#${color.slice(0, 6)}`).join(", ")})`;

export async function fetchAgents(): Promise<Agent[]> {
  const res = await fetch(`${BASE_URL}/agents?isPlayableCharacter=true&language=ja-JP`, {
    // エージェント情報が変わるのはパッチ時だけなので長めにキャッシュ
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) throw new Error(`エージェント一覧の取得に失敗しました (${res.status})`);

  const json = (await res.json()) as { data: Agent[] };
  return json.data;
}

/**
 * エージェント1体を取得する。
 * 単体エンドポイント（/agents/{uuid}）ではなく一覧を使い回すのは、図鑑ページと
 * キャッシュを共有できるため。詳細29ページのビルドが上流1リクエストで済む。
 */
export async function findAgent(uuid: string): Promise<Agent | undefined> {
  const agents = await fetchAgents();
  return agents.find((agent) => agent.uuid === uuid);
}

/**
 * 最新のコンペティティブティア表の UUID を取得する。
 * 配列の末尾が常に最新エピソードのもの。
 */
export async function fetchLatestTierTableUuid(): Promise<string> {
  const res = await fetch(`${BASE_URL}/competitivetiers`, {
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) throw new Error(`ランク表の取得に失敗しました (${res.status})`);

  const json = (await res.json()) as { data: { uuid: string }[] };
  return json.data[json.data.length - 1].uuid;
}
