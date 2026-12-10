// The agents the site compares, in the order they appear in the matrix and in each column.
export interface AgentDef {
  key: string;
  name: string;
  /** Owner's GitHub avatar in public/logos; absent for products published from a personal account. */
  logo?: string;
}

export const AGENTS: AgentDef[] = [
  { key: 'claude-code', name: 'Claude Code', logo: '/logos/claude-code.png' },
  { key: 'codex', name: 'Codex', logo: '/logos/codex.png' },
  { key: 'gemini-cli', name: 'Gemini CLI', logo: '/logos/gemini-cli.jpg' },
  { key: 'copilot-cli', name: 'Copilot CLI', logo: '/logos/copilot-cli.png' },
  { key: 'antigravity-cli', name: 'Antigravity CLI', logo: '/logos/antigravity-cli.png' },
  { key: 'opencode', name: 'opencode', logo: '/logos/opencode.png' },
  { key: 'pi', name: 'pi', logo: '/logos/pi.png' },
  { key: 'oh-my-pi', name: 'oh-my-pi' },
  { key: 'hermes', name: 'Hermes', logo: '/logos/hermes.png' },
  { key: 'goose', name: 'Goose', logo: '/logos/goose.png' },
  { key: 'cline', name: 'Cline', logo: '/logos/cline.png' },
  { key: 'openhands', name: 'OpenHands', logo: '/logos/openhands.png' },
  { key: 'kimi-code', name: 'Kimi Code', logo: '/logos/kimi-code.jpg' },
  { key: 'deepseek-harness', name: 'DeepSeek Harness', logo: '/logos/deepseek-harness.png' },
  { key: 'minimax-code', name: 'MiniMax Code', logo: '/logos/minimax-code.jpg' },
  { key: 'zcode', name: 'ZCode', logo: '/logos/zcode.png' },
  { key: 'grok-build', name: 'Grok Build', logo: '/logos/grok-build.png' },
  { key: 'mini-swe-agent', name: 'mini-SWE-agent', logo: '/logos/mini-swe-agent.png' },
  { key: 'maka', name: 'Maka' },
  { key: 'exo', name: 'Exo', logo: '/logos/exo.png' },
  { key: 'alma', name: 'Alma' },
];
