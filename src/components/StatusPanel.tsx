import Link from "next/link";

type ErrorPanelProps = {
  title: string;
  message: string;
  /** 戻り先。既定は検索フォーム */
  backHref?: string;
  backLabel?: string;
};

export function ErrorPanel({
  title,
  message,
  backHref = "/",
  backLabel = "検索に戻る",
}: ErrorPanelProps) {
  return (
    <div className="mx-auto max-w-md space-y-4 rounded-lg bg-surface p-8 text-center">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="text-sm text-muted">{message}</p>
      <Link href={backHref} className="inline-block text-sm text-accent hover:underline">
        {backLabel}
      </Link>
    </div>
  );
}

export function ApiKeySetupPanel() {
  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-lg bg-surface p-8">
      <h1 className="text-xl font-bold">APIキーの設定が必要です</h1>
      <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
        <li>
          <a
            href="https://api.henrikdev.xyz/dashboard/"
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:underline"
          >
            HenrikDev のダッシュボード
          </a>
          で Basic キーを発行する
        </li>
        <li>
          プロジェクト直下の <code className="text-foreground">.env.local</code> に
          次の行を追加する
        </li>
      </ol>
      <pre className="overflow-x-auto rounded bg-background p-3 font-mono text-xs">
        HENRIK_API_KEY=取得したキー
      </pre>
      <p className="text-sm text-muted">保存したら開発サーバーを再起動してください。</p>
    </div>
  );
}
