/** HenrikDev API のレスポンス型（OpenAPI スペックから必要な部分だけ抜き出したもの） */

export const REGIONS = ["ap", "na", "eu", "kr", "br", "latam"] as const;
export type Region = (typeof REGIONS)[number];

export const REGION_LABELS: Record<Region, string> = {
  ap: "アジア太平洋",
  na: "北米",
  eu: "ヨーロッパ",
  kr: "韓国",
  br: "ブラジル",
  latam: "ラテンアメリカ",
};

export function isRegion(value: string): value is Region {
  return (REGIONS as readonly string[]).includes(value);
}

/** GET /valorant/v2/account/{name}/{tag} */
export type Account = {
  puuid: string;
  region: string;
  account_level: number;
  name: string;
  tag: string;
  card: string;
  title: string;
  platforms: string[];
  updated_at: string;
};

export type Tier = {
  id: number;
  name: string;
};

/** GET /valorant/v3/mmr/{affinity}/{platform}/{name}/{tag} */
export type Mmr = {
  account: { name: string; tag: string; puuid: string };
  current: {
    tier: Tier;
    rr: number;
    /** 直近試合での RR 増減 */
    last_change: number;
    elo: number;
    games_needed_for_rating: number;
    leaderboard_placement: { rank: number } | null;
  };
  peak: {
    tier: Tier;
    season: { id: string; short: string };
  } | null;
  seasonal: {
    season: { id: string; short: string };
    wins: number;
    games: number;
    end_tier: Tier;
    end_rr: number;
  }[];
};

export type MatchPlayer = {
  puuid: string;
  name: string;
  tag: string;
  team_id: string;
  /** 同じ値のプレイヤー同士は同じパーティーで参加している */
  party_id: string;
  agent: { id: string; name: string };
  tier: Tier;
  account_level: number;
  stats: {
    kills: number;
    deaths: number;
    assists: number;
    score: number;
    headshots: number;
    bodyshots: number;
    legshots: number;
    damage: { dealt: number; received: number };
  };
};

export type MatchTeam = {
  team_id: string;
  won: boolean;
  rounds: { won: number; lost: number };
};

/** GET /valorant/v4/matches/{affinity}/{platform}/{name}/{tag} の1件 */
export type Match = {
  metadata: {
    match_id: string;
    map: { id: string; name: string };
    queue: { id: string; name: string | null; mode_type: string | null };
    started_at: string;
    game_length_in_ms: number;
    season: { id: string; short: string };
    is_completed: boolean;
  };
  players: MatchPlayer[];
  teams: MatchTeam[];
};

/** valorant-api.com /v1/agents の abilities[] の1件 */
export type AgentAbility = {
  /**
   * "Grenade" | "Ability1" | "Ability2" | "Ultimate" | "Passive"。
   * union に狭めないのは、Riot がスロットを増やしたときに
   * 型だけが正しく見える状態を避けるため
   */
  slot: string;
  displayName: string;
  description: string;
  /** ソーヴァ・ヴァイパー・フェニックスのパッシブだけアイコンが無い */
  displayIcon: string | null;
};

/** valorant-api.com /v1/agents */
export type Agent = {
  uuid: string;
  displayName: string;
  description: string;
  /** 開発中のコードネーム（ジェット = Wushu） */
  developerName: string;
  displayIcon: string | null;
  fullPortrait: string | null;
  /** 詳細ページのヘッダーに薄く敷く背景画像 */
  background: string | null;
  backgroundGradientColors: string[];
  /** 「回避」「移動」などの特徴タグ。後発のエージェントには付いていない */
  characterTags: string[] | null;
  isPlayableCharacter: boolean;
  role: {
    uuid: string;
    displayName: string;
    description: string;
    displayIcon: string | null;
  } | null;
  /** 3〜5個で一定しない（ミクスにはグレネードもパッシブも無い） */
  abilities: AgentAbility[];
};
