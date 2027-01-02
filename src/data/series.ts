import { AGENTS } from './agents';

export interface SeriesDef {
  key: string;
  zh: string;
  en: string;
  /** The note that compares all agents on this part. */
  compare?: string;
  /** One note per agent: agent key (see agents.ts) → note id. */
  agents: Record<string, string>;
}

// One column per part of an agent. The home page shows them as a matrix of columns × agents.
export const SERIES: SeriesDef[] = [
  {
    key: 'loop',
    zh: '循环与交互',
    en: 'The loop',
    compare: 'harness-loop-tools',
    agents: {},
  },
  {
    key: 'tools',
    zh: '工具',
    en: 'Tools',
    compare: 'harness-tools',
    agents: {
      'claude-code': 'claude-code-tools',
      'codex': 'codex-tools',
      'gemini-cli': 'gemini-cli-tools',
      'opencode': 'opencode-tools',
      'pi': 'pi-tools',
      'oh-my-pi': 'oh-my-pi-tools',
      'kimi-code': 'kimi-code-tools',
      'grok-build': 'grok-build-tools',
      'cline': 'cline-tools',
      'hermes': 'hermes-tools',
      'goose': 'goose-tools',
      'mini-swe-agent': 'mini-swe-agent-tools',
      'antigravity-cli': 'antigravity-cli-tools',
      'copilot-cli': 'copilot-cli-tools',
      'deepseek-harness': 'deepseek-harness-tools',
      'minimax-code': 'minimax-code-tools',
      'zcode': 'zcode-tools',
      'openhands': 'openhands-tools',
      'maka': 'maka-tools',
      'exo': 'exo-tools',
      'alma': 'alma-tools',
    },
  },
  {
    key: 'context',
    zh: '上下文',
    en: 'Context',
    compare: 'harness-context-compaction',
    agents: {
      'claude-code': 'claude-code-context',
      'codex': 'codex-context',
      'gemini-cli': 'gemini-cli-context',
      'copilot-cli': 'copilot-cli-context',
      'antigravity-cli': 'antigravity-cli-context',
      'opencode': 'opencode-context',
      'pi': 'pi-context',
      'oh-my-pi': 'oh-my-pi-context',
      'hermes': 'hermes-context',
      'goose': 'goose-context',
      'cline': 'cline-context',
      'openhands': 'openhands-context',
      'kimi-code': 'kimi-code-context',
      'deepseek-harness': 'deepseek-harness-context',
      'minimax-code': 'minimax-code-context',
      'zcode': 'zcode-context',
      'grok-build': 'grok-build-context',
      'mini-swe-agent': 'mini-swe-agent-context',
      'maka': 'maka-context',
      'exo': 'exo-context',
      'alma': 'alma-context',
    },
  },
  {
    key: 'sessions',
    zh: '会话与轨迹',
    en: 'Sessions',
    compare: 'harness-sessions',
    agents: {
      'zcode': 'zcode-sessions',
      'codex': 'codex-sessions',
    },
  },
  {
    key: 'permissions',
    zh: '权限与沙箱',
    en: 'Permissions',
    compare: 'harness-permissions-sandbox',
    agents: {},
  },
  {
    key: 'models',
    zh: '模型接入',
    en: 'Models',
    compare: 'harness-models',
    agents: {},
  },
  {
    key: 'memory',
    zh: '记忆与 Skill',
    en: 'Memory & skills',
    compare: 'harness-memory-skills',
    agents: {
      'zcode': 'zcode-memory-skills',
      'hermes': 'hermes-memory-skills',
      'alma': 'alma-memory-skills',
      'claude-code': 'claude-code-memory-skills',
      'codex': 'codex-memory-skills',
      'deepseek-harness': 'dsh-memory-skills',
      'opencode': 'opencode-memory-skills',
      'pi': 'pi-memory-skills',
      'kimi-code': 'kimi-code-memory-skills',
      'grok-build': 'grok-build-memory-skills',
      'mini-swe-agent': 'mini-swe-agent-memory-skills',
      'cline': 'cline-memory-skills',
      'maka': 'maka-memory-skills',
      'oh-my-pi': 'oh-my-pi-memory-skills',
      'copilot-cli': 'copilot-cli-memory-skills',
      'minimax-code': 'minimax-code-memory-skills',
      'antigravity-cli': 'antigravity-cli-memory-skills',
      'exo': 'exo-memory-skills',
      'gemini-cli': 'gemini-cli-memory-skills',
      'goose': 'goose-memory-skills',
      'openhands': 'openhands-memory-skills',
    },
  },
  {
    key: 'extensions',
    zh: '扩展',
    en: 'Extensions',
    compare: 'harness-extensions-mcp',
    agents: {},
  },
  {
    key: 'multi-agent',
    zh: '多 Agent 与后台',
    en: 'Multi-agent',
    compare: 'harness-multi-agent',
    agents: {
      'hermes': 'hermes-kanban',
    },
  },
  {
    key: 'embedding',
    zh: '嵌入与接口',
    en: 'Embedding',
    compare: 'harness-runtime-compare',
    agents: {},
  },
  {
    key: 'evals',
    zh: '评测',
    en: 'Evals',
    compare: 'harness-evals',
    agents: {},
  },
];

export interface ResearchTrackDef {
  key: string;
  zh: string;
  en: string;
  summaryZh: string;
  summaryEn: string;
  /** Published or draft notes in reading order (01, 02, 03...). */
  notes: string[];
  /** Upcoming episodes shown in the track index to keep the 01/02/03 roadmap clear. */
  planned?: Array<{ num: string; zh: string; en: string }>;
}

/** Independent research tracks outside the 21-agent harness matrix. */
export const RESEARCH_TRACKS: ResearchTrackDef[] = [
  {
    key: 'oss-factory',
    zh: '开源工程流水线工厂',
    en: 'OSS Engineering Factory',
    summaryZh: '拆解高吞吐开源仓库的入口门禁、增量 CI、缓存治理、多角色盲审与受控发版流水线，服务真实团队的工程底座落地。',
    summaryEn: 'Source-backed studies of high-throughput open-source PR gates, incremental CI, cache governance, multi-role review protocols, and controlled release pipelines.',
    notes: [
      'oss-engineering-factory-overview',
      'oss-engineering-factory-governance',
      'oss-engineering-factory-guardrails',
    ],
  },
];

/** The column's notes in reading order: the comparison first, then each agent in AGENTS order. */
export function orderOf(s: SeriesDef): string[] {
  const perAgent = AGENTS.map((a) => s.agents[a.key]).filter((id): id is string => Boolean(id));
  return s.compare ? [s.compare, ...perAgent] : perAgent;
}

export function seriesOf(id: string): SeriesDef | undefined {
  return SERIES.find((s) => orderOf(s).includes(id));
}

export function trackOf(id: string): ResearchTrackDef | undefined {
  return RESEARCH_TRACKS.find((t) => t.notes.includes(id));
}

export function canonicalOrder(): string[] {
  return [...SERIES.flatMap(orderOf), ...RESEARCH_TRACKS.flatMap((t) => t.notes)];
}
