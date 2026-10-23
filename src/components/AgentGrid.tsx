"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Agent } from "@/lib/types";
import { agentGradient } from "@/lib/valorant-api";

const ALL = "すべて";

export default function AgentGrid({ agents }: { agents: Agent[] }) {
  const [selectedRole, setSelectedRole] = useState(ALL);

  // ロール一覧はエージェントデータから重複を除いて作る
  const roles = useMemo(() => {
    const names = agents.map((agent) => agent.role?.displayName).filter(Boolean);
    return [ALL, ...Array.from(new Set(names as string[]))];
  }, [agents]);

  const visibleAgents =
    selectedRole === ALL
      ? agents
      : agents.filter((agent) => agent.role?.displayName === selectedRole);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {roles.map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => setSelectedRole(role)}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
              selectedRole === role
                ? "bg-accent text-white"
                : "bg-surface text-muted hover:text-foreground"
            }`}
          >
            {role}
          </button>
        ))}
      </div>

      <p className="text-sm text-muted">{visibleAgents.length} 体</p>

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {visibleAgents.map((agent) => (
          <li
            key={agent.uuid}
            className="overflow-hidden rounded-lg bg-surface transition-transform hover:-translate-y-1"
          >
            <Link href={`/agents/${agent.uuid}`} className="block">
              <div
                className="relative aspect-square"
                style={{
                  background: agentGradient(agent.backgroundGradientColors),
                }}
              >
                {agent.fullPortrait && (
                  <Image
                    src={agent.fullPortrait}
                    alt={agent.displayName}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-contain"
                  />
                )}
              </div>
              <div className="p-3">
                <p className="font-bold">{agent.displayName}</p>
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
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
