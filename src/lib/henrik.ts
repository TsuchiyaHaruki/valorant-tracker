import "server-only";

import type { Account, Match, Mmr, Region } from "./types";

/**
 * HenrikDev API（非公式 VALORANT API）のサーバー側ラッパー。
 *
 * "server-only" を import しているため、このファイルをクライアント
 * コンポーネントから読み込むとビルドエラーになる。
 * = API キーがブラウザに漏れないことをコンパイル時に保証している。
 */
const BASE_URL = "https://api.henrikdev.xyz/valorant";

/** API キー未設定・APIエラーを画面側で区別して扱うためのエラー型 */
export class HenrikError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "HenrikError";
  }
}

export class MissingApiKeyError extends Error {
  constructor() {
    super("HENRIK_API_KEY が設定されていません");
    this.name = "MissingApiKeyError";
  }
}

/**
 * @param path BASE_URL からの相対パス
 * @param revalidate キャッシュ秒数。Basic キーは 30 リクエスト/分なので必須級。
 */
async function request<T>(path: string, revalidate = 120): Promise<T> {
  const apiKey = process.env.HENRIK_API_KEY;
  if (!apiKey) throw new MissingApiKeyError();

  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { Authorization: apiKey },
    next: { revalidate },
  });

  if (!res.ok) {
    throw new HenrikError(await readErrorMessage(res), res.status);
  }

  const json = (await res.json()) as { data: T };
  return json.data;
}

/** エラーレスポンスの形が一定ではないので、取れる範囲でメッセージを拾う */
async function readErrorMessage(res: Response): Promise<string> {
  const fallback = `APIエラー (HTTP ${res.status})`;
  try {
    const body = await res.json();
    if (typeof body?.errors?.[0]?.message === "string") {
      return body.errors[0].message;
    }
    if (typeof body?.message === "string") return body.message;
    return fallback;
  } catch {
    return fallback;
  }
}

const encode = (value: string) => encodeURIComponent(value);

export function getAccount(name: string, tag: string): Promise<Account> {
  return request<Account>(`/v2/account/${encode(name)}/${encode(tag)}`, 600);
}

export function getMmr(region: Region, name: string, tag: string): Promise<Mmr> {
  return request<Mmr>(`/v3/mmr/${region}/pc/${encode(name)}/${encode(tag)}`);
}

/**
 * 試合1件の詳細を取得する。
 * 終了した試合の内容は二度と変わらないので、キャッシュは長めでよい。
 */
export function getMatch(region: Region, matchId: string): Promise<Match> {
  return request<Match>(`/v4/match/${region}/${encode(matchId)}`, 60 * 60 * 24);
}

/** このAPIは1リクエストにつき最大10件しか返さない */
const MATCHES_PER_PAGE = 10;

/**
 * 直近の試合を取得する。
 * モード別に分けると1モードあたりの件数が少なくなるので、
 * start でページをずらしながら複数ページを並列取得して繋げる。
 *
 * @param pages 取得するページ数（1ページ = 10件）
 */
export async function getMatches(
  region: Region,
  name: string,
  tag: string,
  pages = 2,
): Promise<Match[]> {
  const requests = Array.from({ length: pages }, (_, page) =>
    request<Match[]>(
      `/v4/matches/${region}/pc/${encode(name)}/${encode(tag)}` +
        `?size=${MATCHES_PER_PAGE}&start=${page * MATCHES_PER_PAGE}`,
    ),
  );

  const settled = await Promise.allSettled(requests);

  // 1ページ目が失敗したときだけエラーにする。
  // 2ページ目以降は「試合数がそもそも少ない」場合に失敗しうるので、取れた分だけ使う
  const [first] = settled;
  if (first.status === "rejected") throw first.reason;

  return settled.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
}
