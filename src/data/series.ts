export interface SeriesDef {
  key: string;
  zh: string;
  en: string;
  /** The column's comparison note first, then one note per agent. */
  order: string[];
}

// One column per part of an agent. Columns with no published note yet are hidden on the home page.
export const SERIES: SeriesDef[] = [
  {
    key: 'loop',
    zh: '循环与交互',
    en: 'The loop',
    order: ['harness-loop-tools'],
  },
  {
    key: 'tools',
    zh: '工具',
    en: 'Tools',
    order: [
      'harness-tools',
      'claude-code-tools',
      'codex-tools',
      'gemini-cli-tools',
      'opencode-tools',
      'pi-tools',
      'oh-my-pi-tools',
      'kimi-code-tools',
      'grok-build-tools',
      'cline-tools',
      'hermes-tools',
      'goose-tools',
      'mini-swe-agent-tools',
      'antigravity-cli-tools',
      'copilot-cli-tools',
      'deepseek-harness-tools',
      'minimax-code-tools',
      'zcode-tools',
      'openhands-tools',
      'maka-tools',
      'exo-tools',
      'alma-tools',
    ],
  },
  {
    key: 'context',
    zh: '上下文',
    en: 'Context',
    order: ['harness-context-compaction'],
  },
  {
    key: 'sessions',
    zh: '会话与轨迹',
    en: 'Sessions',
    order: [],
  },
  {
    key: 'permissions',
    zh: '权限与沙箱',
    en: 'Permissions',
    order: ['harness-permissions-sandbox'],
  },
  {
    key: 'models',
    zh: '模型接入',
    en: 'Models',
    order: [],
  },
  {
    key: 'memory',
    zh: '记忆与 Skill',
    en: 'Memory & skills',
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
    key: 'extensions',
    zh: '扩展',
    en: 'Extensions',
    order: ['harness-extensions-mcp'],
  },
  {
    key: 'multi-agent',
    zh: '多 Agent 与后台',
    en: 'Multi-agent',
    order: ['harness-multi-agent', 'hermes-kanban'],
  },
  {
    key: 'embedding',
    zh: '嵌入与接口',
    en: 'Embedding',
    order: ['harness-runtime-compare'],
  },
  {
    key: 'evals',
    zh: '评测',
    en: 'Evals',
    order: [],
  },
];

export function seriesOf(id: string): SeriesDef | undefined {
  return SERIES.find((s) => s.order.includes(id));
}

export function canonicalOrder(): string[] {
  return SERIES.flatMap((s) => s.order);
}
