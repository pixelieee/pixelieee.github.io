export interface SeriesDef {
  key: string;
  zh: string;
  en: string;
  descZh: string;
  descEn: string;
  order: string[];
}

export const SERIES: SeriesDef[] = [
  {
    key: 'architecture',
    zh: '跨 Harness 架构横评',
    en: 'Cross-Harness Architecture',
    descZh: '沿运行时四轴、执行循环、上下文压缩、权限沙箱、扩展协议与多 Agent 编排横向对照源码。',
    descEn: 'Source-level comparisons across runtime axes, loops, compaction, sandboxes, extensions, and multi-agent orchestration.',
    order: [
      'harness-runtime-compare',
      'harness-loop-tools',
      'harness-context-compaction',
      'harness-permissions-sandbox',
      'harness-extensions-mcp',
      'harness-multi-agent',
    ],
  },
  {
    key: 'memory',
    zh: '记忆与技能深读',
    en: 'Memory & Skills Deep-Dives',
    descZh: '逐家拆解记忆分层、规则加载、Skill 索引与跨会话演进机制。',
    descEn: 'Single-harness deep-dives into memory layers, rule injection, skill catalogs, and cross-session evolution.',
    order: [
      'hermes-memory-skills',
      'claude-code-memory-skills',
      'codex-memory-skills',
      'dsh-memory-skills',
      'opencode-memory-skills',
      'pi-memory-skills',
    ],
  },
  {
    key: 'subsystems',
    zh: '专题机制拆解',
    en: 'Subsystem Deep-Dives',
    descZh: '聚焦单一高复杂子系统的状态机、持久化与故障恢复设计。',
    descEn: 'Focused studies on high-complexity subsystems, state machines, persistence, and crash recovery.',
    order: [
      'hermes-kanban',
    ],
  },
];

export function seriesOf(id: string): SeriesDef {
  return SERIES.find((s) => s.order.includes(id)) ?? SERIES[SERIES.length - 1];
}

export function canonicalOrder(): string[] {
  return SERIES.flatMap((s) => s.order);
}
