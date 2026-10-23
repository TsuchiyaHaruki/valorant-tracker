import { NextResponse } from "next/server";
import { getAccount, HenrikError, MissingApiKeyError } from "@/lib/henrik";

/**
 * GET /api/account?name=xxx&tag=yyy
 *
 * Route Handler = サーバー側で動くエンドポイント。
 * ブラウザはここを叩くだけで、API キーを持つのはこのサーバーだけ。
 * 検索フォームが「そのRiot IDが実在するか」を確認するために使う。
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get("name");
  const tag = searchParams.get("tag");

  if (!name || !tag) {
    return NextResponse.json(
      { error: "name と tag の両方を指定してください" },
      { status: 400 },
    );
  }

  try {
    const account = await getAccount(name, tag);
    return NextResponse.json({
      name: account.name,
      tag: account.tag,
      region: account.region,
      accountLevel: account.account_level,
    });
  } catch (error) {
    if (error instanceof MissingApiKeyError) {
      return NextResponse.json(
        { error: "サーバーに APIキーが設定されていません（.env.local を確認）" },
        { status: 500 },
      );
    }
    if (error instanceof HenrikError) {
      const message =
        error.status === 404
          ? "そのRiot IDのプレイヤーが見つかりませんでした"
          : error.message;
      return NextResponse.json({ error: message }, { status: error.status });
    }
    return NextResponse.json({ error: "通信に失敗しました" }, { status: 500 });
  }
}
