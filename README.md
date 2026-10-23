# VALORANT Tracker

Riot ID から VALORANT の戦績・ランクを検索できる Web アプリ。
React の授業課題として、外部 API 連携を題材に作成したもの。

## 機能

| ページ | 内容 | データ源 |
| --- | --- | --- |
| `/` | Riot ID の検索フォーム | — |
| `/player/[name]/[tag]` | 現在のランク・直近10戦の成績・エージェント別勝率 | HenrikDev API |
| `/player/[name]/[tag]/match/[matchId]` | 試合詳細（参加した10人のスコアボード） | HenrikDev API |
| `/agents` | 全29エージェントの図鑑（ロール絞り込み付き） | valorant-api.com |
| `/agents/[uuid]` | エージェント詳細（アビリティ・ロール解説） | valorant-api.com |

## セットアップ

```bash
npm install
```

`.env.local.example` をコピーして `.env.local` を作り、API キーを設定する。

```bash
cp .env.local.example .env.local
```

キーは [HenrikDev のダッシュボード](https://api.henrikdev.xyz/dashboard/) から Basic キーを即時発行できる。

```bash
npm run dev
```

## 設計上のポイント

### なぜストア機能がないのか

当初はデイリーストアの表示を検討したが、以下の理由で断念した。

- ストア情報は Riot の公式 API（開発者ポータル / RSO）では一切提供されていない
- 取得するにはゲームクライアント内部のエンドポイントを、ユーザーの Riot アカウントの
  パスワードで認証して叩く必要がある
- これは他人の認証情報を預かる設計になり、公開するアプリとして安全に作れない
- 加えて Riot の規約は非公開エンドポイントの利用を禁止している

「取得できるデータの範囲で設計する」という判断の結果、戦績とランクに機能を絞っている。

### API キーをブラウザに出さない仕組み

Riot 系 API はブラウザから直接叩けない（CORS 非対応）うえ、キーを
フロントエンドに置くと誰でも盗める。そのため次の2段構えにしている。

1. API 呼び出しは Server Component と Route Handler（`src/app/api/`）だけで行う
2. `src/lib/henrik.ts` の先頭で `import "server-only"` している
   → このファイルをクライアントコンポーネントから import するとビルドが失敗する
   ＝ キーの漏洩をコンパイル時に防いでいる

環境変数に `NEXT_PUBLIC_` を付けないことも重要（付けるとバンドルに埋め込まれる）。

### レート制限への対応

HenrikDev の Basic キーは 30 リクエスト/分。`fetch` の `next.revalidate`
オプションでレスポンスをキャッシュし、同じプレイヤーを連続で開いても
API を叩き直さないようにしている（アカウント情報は10分、戦績は2分）。

### Server Component と Client Component の使い分け

- データ取得は Server Component（`agents/page.tsx`, `player/.../page.tsx`）
- 状態を持つ UI だけ Client Component（`AgentGrid.tsx` のロール絞り込み、
  `PlayerSearch.tsx` の入力フォーム）

## 構成

```
src/
├── app/
│   ├── api/account/route.ts         検索フォーム用のサーバー側エンドポイント
│   ├── agents/
│   │   ├── page.tsx                 エージェント図鑑
│   │   └── [uuid]/page.tsx          エージェント詳細（ビルド時に29体ぶん生成）
│   ├── player/[name]/[tag]/
│   │   ├── page.tsx                 戦績ページ
│   │   └── match/[matchId]/page.tsx 試合詳細ページ
│   ├── layout.tsx                   共通ヘッダー・フッター
│   ├── not-found.tsx                404 ページ
│   └── page.tsx                     トップ（検索）
├── components/                      表示用コンポーネント
└── lib/
    ├── henrik.ts                    HenrikDev API ラッパー（server-only）
    ├── valorant-api.ts              valorant-api.com ラッパー（キー不要）
    ├── stats.ts                     戦績の集計ロジック
    ├── errors.ts                    API エラーの画面表示用への変換
    └── types.ts                     API レスポンスの型定義
```

## 注意

このアプリは Riot Games と提携していない。HenrikDev API は非公式のサードパーティ
サービスであり、仕様変更や停止の可能性がある。
