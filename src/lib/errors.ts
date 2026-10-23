import "server-only";

import { HenrikError, MissingApiKeyError } from "./henrik";

/**
 * ページ側で共通して使う「取得失敗」の表現。
 * 成功時の型は各ページで違うので、失敗側だけを切り出している。
 */
export type LoadFailure =
  | { ok: false; kind: "missing-key" }
  | { ok: false; kind: "error"; title: string; message: string };

/**
 * 例外を画面に出せるメッセージへ変換する。
 *
 * @param notFoundTitle 404 のときの見出し（何が見つからなかったかはページごとに違う）
 */
export function toLoadFailure(error: unknown, notFoundTitle: string): LoadFailure {
  if (error instanceof MissingApiKeyError) {
    return { ok: false, kind: "missing-key" };
  }

  if (error instanceof HenrikError) {
    return {
      ok: false,
      kind: "error",
      title: error.status === 404 ? notFoundTitle : "データを取得できませんでした",
      message:
        error.status === 429
          ? "APIのレート制限に達しました。1分ほど待って再度お試しください"
          : error.message,
    };
  }

  return {
    ok: false,
    kind: "error",
    title: "エラーが発生しました",
    message: "時間をおいて再度お試しください",
  };
}
