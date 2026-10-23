import Image from "next/image";
import Link from "next/link";
import { ErrorPanel } from "@/components/StatusPanel";
import type { Agent, AgentAbility } from "@/lib/types";
import { agentGradient, fetchAgents, findAgent } from "@/lib/valorant-api";

type Props = {
  // Next.js 15 以降、params は Promise なので await が必要
  params: Promise<{ uuid: string }>;
};

/**
 * valorant-api.com は API キー不要なので、戦績ページと違って
 * 「キー未設定」の分岐が存在しない。そのため LoadFailure は使わない。
 */
type LoadResult =
  | { ok: true; agent: Agent }
  | { ok: false; title: string; message: string };

async function loadAgent(uuid: string): Promise<LoadResult> {
  try {
    const agent = await findAgent(uuid);

    // 知らない uuid は dynamicParams = false により、ここに来る前に 404 になる。
    // それでも残しているのは、ビルド後にエージェントが API から消えた場合に
    // 生成済みのページが再検証で undefined を掴みうるため
    if (!agent) {
      return {
        ok: false,
        title: "エージェントが見つかりません",
        // URL 由来の文字列はそのまま画面に出さない
        message: "URL が正しいかご確認ください",
      };
    }

    return { ok: true, agent };
  } catch {
    return {
      ok: false,
      title: "データを取得できませんでした",
      message: "時間をおいて再度お試しください",
    };
  }
}

/**
 * ここで生成した uuid 以外は 404 にする。
 * 既定の true のままだと、存在しない uuid でもリクエストのたびにページが生成されて
 * ISR キャッシュに書き込まれるため、URL を変えるだけで無制限に増やせてしまう。
 */
export const dynamicParams = false;

/**
 * 全エージェントぶんのページをビルド時に生成する。
 * 内容が変わるのはパッチ時だけなので、リクエストごとに作り直す必要がない。
 */
export async function generateStaticParams() {
  const agents = await fetchAgents();
  return agents.map((agent) => ({ uuid: agent.uuid }));
}

export async function generateMetadata({ params }: Props) {
  const { uuid } = await params;
  // ここで例外を投げるとページ側の ErrorPanel ごと HTTP 500 になるので、
  // 本体と同じ loadAgent を通して握りつぶす（fetch は重複排除されるので追加取得はない）
  const loaded = await loadAgent(uuid);

  return {
    title: `${loaded.ok ? loaded.agent.displayName : "エージェント"} | エージェント図鑑`,
  };
}

export default async function AgentDetailPage({ params }: Props) {
  const { uuid } = await params;
  const loaded = await loadAgent(uuid);

  if (!loaded.ok) {
    return (
      <ErrorPanel
        title={loaded.title}
        message={loaded.message}
        backHref="/agents"
        backLabel="エージェント図鑑に戻る"
      />
    );
  }

  const { agent } = loaded;

  return (
    <div className="space-y-6">
      <Link
        href="/agents"
        className="inline-block text-sm text-muted transition-colors hover:text-foreground"
      >
        ← エージェント図鑑に戻る
      </Link>

      <AgentHero agent={agent} />

      {agent.role && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">ロール</h2>
          <div className="flex items-start gap-3 rounded-lg bg-surface p-4">
            {agent.role.displayIcon && (
              <Image
                src={agent.role.displayIcon}
                alt=""
                width={36}
                height={36}
                className="shrink-0 opacity-70"
              />
            )}
            <div className="min-w-0">
              <p className="font-medium">{agent.role.displayName}</p>
              <p className="mt-1 text-sm text-muted">{agent.role.description}</p>
            </div>
          </div>
        </section>
      )}

      <AbilityList abilities={agent.abilities} />
    </div>
  );
}

function AgentHero({ agent }: { agent: Agent }) {
  return (
    <section className="relative overflow-hidden rounded-lg bg-surface">
      {agent.background && (
        <Image
          src={agent.background}
          alt=""
          fill
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover opacity-25"
        />
      )}

      {/*
        右カラムは flex-1 で基準幅が 0 になるため、flex-wrap では折り返し判定が
        効かない（375px でも横並びのまま説明文が潰れる）。明示的に段組みを切り替える
      */}
      <div className="relative flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:gap-x-8">
        {/* 文字はグラデーションの上に載せない（アストラなど下地がほぼ白のエージェントがいる） */}
        <div
          className="relative aspect-square w-48 shrink-0 overflow-hidden rounded-lg"
          style={{ background: agentGradient(agent.backgroundGradientColors) }}
        >
          {agent.fullPortrait && (
            <Image
              src={agent.fullPortrait}
              alt={agent.displayName}
              fill
              sizes="192px"
              // 画面最上部の大きな画像なので優先的に読み込む
              // （priority は Next.js 16 で非推奨になった）
              loading="eager"
              fetchPriority="high"
              className="object-contain"
            />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h1 className="text-2xl font-bold">{agent.displayName}</h1>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              {agent.role?.displayIcon && (
                <Image
                  src={agent.role.displayIcon}
                  alt=""
                  width={14}
                  height={14}
                  className="opacity-70"
                />
              )}
              <span>{agent.role?.displayName ?? "不明"}</span>
            </div>
          </div>

          <p className="text-sm text-muted">{agent.description}</p>

          {agent.characterTags && (
            <ul className="flex flex-wrap gap-2">
              {agent.characterTags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full bg-surface-2 px-3 py-1 text-xs text-muted"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs text-muted">
            開発コード名 <span className="font-mono">{agent.developerName}</span>
          </p>
        </div>
      </div>
    </section>
  );
}

/** valorant-api.com の slot 名とゲーム内のキー。表示順もこの並びにする */
const ABILITY_SLOTS = [
  { slot: "Grenade", key: "C" },
  { slot: "Ability1", key: "Q" },
  { slot: "Ability2", key: "E" },
  { slot: "Ultimate", key: "X" },
  { slot: "Passive", key: "パッシブ" },
] as const;

/**
 * API の abilities[] は並び順が一定ではない（ミクスは Ability2 が先頭）。
 * 配列の位置ではなく slot 名で引き当てて、ゲーム内のキー順に並べ直す。
 */
function orderAbilities(abilities: AgentAbility[]) {
  const known = ABILITY_SLOTS.flatMap(({ slot, key }) => {
    const ability = abilities.find((a) => a.slot === slot);
    return ability ? [{ ability, key }] : [];
  });

  // 知らないスロットが増えても落とさずに末尾へ回す
  const unknown = abilities
    .filter((a) => !ABILITY_SLOTS.some(({ slot }) => slot === a.slot))
    .map((ability) => ({ ability, key: "—" }));

  return [...known, ...unknown];
}

function AbilityList({ abilities }: { abilities: AgentAbility[] }) {
  if (abilities.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">アビリティ</h2>
      <ul className="space-y-2">
        {orderAbilities(abilities).map(({ ability, key }) => (
          <li
            key={ability.slot}
            className="flex items-start gap-3 rounded-lg bg-surface p-4"
          >
            <div className="shrink-0 rounded bg-surface-2 p-2">
              {ability.displayIcon ? (
                <Image
                  src={ability.displayIcon}
                  alt=""
                  width={32}
                  height={32}
                  className="opacity-90"
                />
              ) : (
                // 一部のパッシブにはアイコンが無いので、枠だけ残して行の高さを揃える
                <div className="h-8 w-8" aria-hidden />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-mono text-xs ${
                    key === "X" ? "text-accent" : "text-muted"
                  }`}
                >
                  {key}
                </span>
                {/* 名前と説明の両方に改行を含むエージェントがいる（アストラ・ヨル） */}
                <p className="whitespace-pre-line font-bold">
                  {ability.displayName}
                </p>
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-muted">
                {ability.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
