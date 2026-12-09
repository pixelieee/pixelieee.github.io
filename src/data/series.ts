export interface SeriesDef {
  key: string;
  zh: string;
  en: string;
  descZh: string;
  descEn: string;
  /** The column's comparison note first, then one note per agent. */
  order: string[];
}

// One column per part of an agent. Columns with no published note yet are hidden on the home page.
export const SERIES: SeriesDef[] = [
  {
    key: 'loop',
    zh: '循环与交互',
    en: 'The loop',
    descZh: '模型和工具怎么一轮轮交替，你中途插话、按 Ctrl+C 时会发生什么。',
    descEn: 'How model calls and tool calls alternate, and what happens when you interrupt.',
    order: ['harness-loop-tools'],
  },
  {
    key: 'tools',
    zh: '工具',
    en: 'Tools',
    descZh: '给模型几个工具、参数长什么样、怎么改文件、怎么跑命令、输出太长留哪段。',
    descEn: 'Which tools, what parameters, how edits and shell commands work, what gets cut.',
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
    descZh: '每次请求里装了什么，快装满时先扔什么、再总结什么。',
    descEn: 'What goes into each request, and what is dropped or summarized when it fills up.',
    order: ['harness-context-compaction'],
  },
  {
    key: 'sessions',
    zh: '会话与轨迹',
    en: 'Sessions',
    descZh: '关掉终端再打开，Agent 靠什么接着干。',
    descEn: 'How a run is stored, resumed and forked.',
    order: [],
  },
  {
    key: 'permissions',
    zh: '权限与沙箱',
    en: 'Permissions',
    descZh: '一条危险命令要过哪几道关。',
    descEn: 'The checks a dangerous command has to pass.',
    order: ['harness-permissions-sandbox'],
  },
  {
    key: 'models',
    zh: '模型接入',
    en: 'Models',
    descZh: '接一个新模型要写多少代码，登录和 key 放在哪。',
    descEn: 'What it takes to plug in a new model provider.',
    order: [],
  },
  {
    key: 'memory',
    zh: '记忆与 Skill',
    en: 'Memory & skills',
    descZh: '你纠正过它一次，它下次还记不记得；每家一篇。',
    descEn: 'Whether a correction carries over to the next session, one agent per note.',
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
    descZh: 'MCP、插件和 hook：接得越多，代价在哪。',
    descEn: 'MCP, plugins and hooks, and what each one costs.',
    order: ['harness-extensions-mcp'],
  },
  {
    key: 'multi-agent',
    zh: '多 Agent 与后台',
    en: 'Multi-agent',
    descZh: '子 Agent、团队和后台任务最容易在哪儿出事。',
    descEn: 'Sub-agents, teams and background work, and where they break.',
    order: ['harness-multi-agent', 'hermes-kanban'],
  },
  {
    key: 'embedding',
    zh: '嵌入与接口',
    en: 'Embedding',
    descZh: '把 Agent 放进自己的程序：库、子进程还是协议。',
    descEn: 'Putting an agent inside your own program: library, subprocess or protocol.',
    order: ['harness-runtime-compare'],
  },
  {
    key: 'evals',
    zh: '评测',
    en: 'Evals',
    descZh: '同一个模型换一个 harness，分数和花费能差多少。',
    descEn: 'Same model, different harness: how far scores and costs move.',
    order: [],
  },
];

export function seriesOf(id: string): SeriesDef | undefined {
  return SERIES.find((s) => s.order.includes(id));
}

export function canonicalOrder(): string[] {
  return SERIES.flatMap((s) => s.order);
}
