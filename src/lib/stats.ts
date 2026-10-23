import type { Match, MatchPlayer } from "./types";

/** 1試合における「検索対象プレイヤー視点」の情報 */
export type PlayerMatchResult = {
  match: Match;
  player: MatchPlayer;
  /** チーム概念がないモードでは「1位かどうか」を表す */
  won: boolean | null;
  /** ラウンド制でないモードでは 0 */
  roundsWon: number;
  roundsLost: number;
  /** チーム分けのないモード（デスマッチ）のみ。ラウンドスコアの代わりに使う */
  placement: { rank: number; total: number } | null;
};

/**
 * 試合データから、対象プレイヤーの視点に絞った結果を組み立てる。
 * puuid で照合するのは、名前変更や同名プレイヤーの影響を受けないため。
 */
export function toPlayerResults(matches: Match[], puuid: string): PlayerMatchResult[] {
  return matches.flatMap((match): PlayerMatchResult[] => {
    const player = match.players.find((p) => p.puuid === puuid);
    if (!player) return [];

    const team = match.teams.find((t) => t.team_id === player.team_id);

    // デスマッチは teams[].rounds にキル数が入っており、そのまま出すと
    // 「35 - 0 で LOSE」のような表示になる。ラウンドスコアではなく順位で表す
    if (isFreeForAll(match)) {
      const ranked = [...match.players].sort(
        (a, b) => b.stats.score - a.stats.score,
      );

      return [
        {
          match,
          player,
          // このモードの won は「1位かどうか」を意味する
          won: team?.won ?? null,
          roundsWon: 0,
          roundsLost: 0,
          placement: {
            rank: ranked.findIndex((p) => p.puuid === puuid) + 1,
            total: ranked.length,
          },
        },
      ];
    }

    return [
      {
        match,
        player,
        won: team?.won ?? null,
        roundsWon: team?.rounds.won ?? 0,
        roundsLost: team?.rounds.lost ?? 0,
        placement: null,
      },
    ];
  });
}

export type Summary = {
  games: number;
  wins: number;
  losses: number;
  winRate: number;
  kills: number;
  deaths: number;
  assists: number;
  kd: number;
  headshotRate: number;
  averageCombatScore: number;
};

export function summarize(results: PlayerMatchResult[]): Summary {
  const totals = results.reduce(
    (acc, { player, won }) => {
      acc.kills += player.stats.kills;
      acc.deaths += player.stats.deaths;
      acc.assists += player.stats.assists;
      acc.score += player.stats.score;
      acc.headshots += player.stats.headshots;
      acc.bodyshots += player.stats.bodyshots;
      acc.legshots += player.stats.legshots;
      if (won === true) acc.wins += 1;
      if (won === false) acc.losses += 1;
      return acc;
    },
    {
      kills: 0,
      deaths: 0,
      assists: 0,
      score: 0,
      headshots: 0,
      bodyshots: 0,
      legshots: 0,
      wins: 0,
      losses: 0,
    },
  );

  // ACS = スコア合計 ÷ ラウンド数合計
  const totalRounds = results.reduce(
    (sum, r) => sum + r.roundsWon + r.roundsLost,
    0,
  );
  const totalShots = totals.headshots + totals.bodyshots + totals.legshots;
  const decided = totals.wins + totals.losses;

  return {
    games: results.length,
    wins: totals.wins,
    losses: totals.losses,
    winRate: decided === 0 ? 0 : (totals.wins / decided) * 100,
    kills: totals.kills,
    deaths: totals.deaths,
    assists: totals.assists,
    kd: totals.deaths === 0 ? totals.kills : totals.kills / totals.deaths,
    headshotRate: totalShots === 0 ? 0 : (totals.headshots / totalShots) * 100,
    averageCombatScore: totalRounds === 0 ? 0 : totals.score / totalRounds,
  };
}

export type AgentStat = {
  agentId: string;
  agentName: string;
  games: number;
  wins: number;
  winRate: number;
  kd: number;
};

/** エージェント別の成績を、使用回数の多い順に集計する */
export function byAgent(results: PlayerMatchResult[]): AgentStat[] {
  const grouped = new Map<
    string,
    { name: string; games: number; wins: number; kills: number; deaths: number }
  >();

  for (const { player, won } of results) {
    const entry = grouped.get(player.agent.id) ?? {
      name: player.agent.name,
      games: 0,
      wins: 0,
      kills: 0,
      deaths: 0,
    };
    entry.games += 1;
    if (won === true) entry.wins += 1;
    entry.kills += player.stats.kills;
    entry.deaths += player.stats.deaths;
    grouped.set(player.agent.id, entry);
  }

  return Array.from(grouped, ([agentId, entry]) => ({
    agentId,
    agentName: entry.name,
    games: entry.games,
    wins: entry.wins,
    winRate: entry.games === 0 ? 0 : (entry.wins / entry.games) * 100,
    kd: entry.deaths === 0 ? entry.kills : entry.kills / entry.deaths,
  })).sort((a, b) => b.games - a.games);
}

/** スコアボード1行分。試合全体のラウンド数を使って算出した値を含む */
export type ScoreboardEntry = {
  player: MatchPlayer;
  /** ACS（平均コンバットスコア）= スコア ÷ ラウンド数。算出できないモードでは null */
  combatScore: number | null;
  /** ADR（1ラウンドあたりの与ダメージ）。同上 */
  damagePerRound: number | null;
  kd: number;
  /** 命中データを返さないモード（デスマッチ）では null */
  headshotRate: number | null;
  /** 同じパーティーの人に同じ番号が入る。ソロなら null */
  partyIndex: number | null;
  /** 検索対象のプレイヤー本人かどうか（行を強調するため） */
  isSelf: boolean;
};

export type ScoreboardTeam = {
  teamId: string;
  label: string;
  /** チーム概念のないモードでは null */
  won: boolean | null;
  roundsWon: number;
  roundsLost: number;
  /**
   * ラウンド制のモードかどうか。
   * デスマッチでは teams[].rounds にキル数が入っており、
   * そのまま割ると ACS・ADR が意味のない数字になるので分けて扱う。
   */
  roundBased: boolean;
  entries: ScoreboardEntry[];
};

/** チームが2つに分かれないモード（デスマッチなど）かどうか */
function isFreeForAll(match: Match): boolean {
  return new Set(match.players.map((p) => p.team_id)).size > 2;
}

/**
 * パーティー単位で通し番号を振る。
 * 1人しかいない party_id はソロ参加なので番号を付けない。
 */
function indexParties(players: MatchPlayer[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const player of players) {
    counts.set(player.party_id, (counts.get(player.party_id) ?? 0) + 1);
  }

  const indexes = new Map<string, number>();
  for (const player of players) {
    if ((counts.get(player.party_id) ?? 0) < 2) continue;
    if (!indexes.has(player.party_id)) indexes.set(player.party_id, indexes.size);
  }
  return indexes;
}

/**
 * 試合の全プレイヤーをチーム別に並べたスコアボードを組み立てる。
 *
 * @param puuid 検索対象のプレイヤー。この人のチームを先頭に置き、行を強調する
 */
export function buildScoreboard(match: Match, puuid: string): ScoreboardTeam[] {
  const roundBased = !isFreeForAll(match);

  // ACS・ADR の分母。両チームの合計ラウンド数は等しいので大きい方を採用する
  const totalRounds = !roundBased
    ? 0
    : Math.max(0, ...match.teams.map((team) => team.rounds.won + team.rounds.lost));
  const parties = indexParties(match.players);

  const toEntry = (player: MatchPlayer): ScoreboardEntry => {
    const { kills, deaths, headshots, bodyshots, legshots, score, damage } =
      player.stats;
    const shots = headshots + bodyshots + legshots;

    return {
      player,
      combatScore: totalRounds === 0 ? null : score / totalRounds,
      damagePerRound: totalRounds === 0 ? null : damage.dealt / totalRounds,
      kd: deaths === 0 ? kills : kills / deaths,
      headshotRate: shots === 0 ? null : (headshots / shots) * 100,
      partyIndex: parties.get(player.party_id) ?? null,
      isSelf: player.puuid === puuid,
    };
  };

  // スコアの高い順に並べるのは、どのトラッカーでも共通のならわし
  const byScore = (a: ScoreboardEntry, b: ScoreboardEntry) =>
    b.player.stats.score - a.player.stats.score;

  if (!roundBased) {
    return [
      {
        teamId: "all",
        label: "全プレイヤー",
        won: null,
        roundsWon: 0,
        roundsLost: 0,
        roundBased,
        entries: match.players.map(toEntry).sort(byScore),
      },
    ];
  }

  const self = match.players.find((player) => player.puuid === puuid);

  return match.teams
    // 自分のチームを先に表示する
    .slice()
    .sort((a, b) => Number(b.team_id === self?.team_id) - Number(a.team_id === self?.team_id))
    .map((team) => ({
      teamId: team.team_id,
      label: !self
        ? team.team_id
        : team.team_id === self.team_id
          ? "味方チーム"
          : "敵チーム",
      won: team.won,
      roundsWon: team.rounds.won,
      roundsLost: team.rounds.lost,
      roundBased,
      entries: match.players
        .filter((player) => player.team_id === team.team_id)
        .map(toEntry)
        .sort(byScore),
    }));
}

export function formatDuration(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  return `${totalMinutes}分${String(seconds).padStart(2, "0")}秒`;
}

export function formatDate(isoString: string): string {
  return new Intl.DateTimeFormat("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString));
}
