import { ErrorPanel } from "@/components/StatusPanel";

/**
 * 存在しない URL 全般の 404 ページ。
 * エージェント詳細は dynamicParams = false なので、図鑑に無い uuid もここに来る。
 */
export default function NotFound() {
  return (
    <ErrorPanel
      title="ページが見つかりません"
      message="URL が正しいかご確認ください"
    />
  );
}
