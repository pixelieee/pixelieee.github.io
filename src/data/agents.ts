// The agents the site compares, in the order they appear in the matrix and in each column: by pass rate on the
// Frontier Harness leaderboard (v1.1, all models; https://frontierharness.org/), ties in the board's own order,
// a harness with several entries at its best one. Agents the board doesn't list come last.
export interface AgentDef {
  key: string;
  name: string;
  /** The product's own icon in public/logos, 64×64. */
  logo?: string;
  /** Not on the leaderboard. */
  unranked?: true;
}

export const AGENTS: AgentDef[] = [
  { key: 'zcode', name: 'ZCode', logo: '/logos/zcode.png' },
  { key: 'codex', name: 'Codex', logo: '/logos/codex.png' },
  { key: 'kimi-code', name: 'Kimi Code', logo: '/logos/kimi-code.png' },
  { key: 'grok-build', name: 'Grok Build', logo: '/logos/grok-build.png' },
  { key: 'hermes', name: 'Hermes', logo: '/logos/hermes.png' },
  { key: 'alma', name: 'Alma', logo: '/logos/alma.png' },
  { key: 'claude-code', name: 'Claude Code', logo: '/logos/claude-code.png' },
  { key: 'mini-swe-agent', name: 'mini-SWE-agent', logo: '/logos/mini-swe-agent.png' },
  { key: 'pi', name: 'pi', logo: '/logos/pi.png' },
  { key: 'cline', name: 'Cline', logo: '/logos/cline.png' },
  { key: 'maka', name: 'Maka', logo: '/logos/maka.png' },
  { key: 'opencode', name: 'opencode', logo: '/logos/opencode.png' },
  { key: 'deepseek-harness', name: 'DeepSeek Harness', logo: '/logos/deepseek-harness.png' },
  { key: 'oh-my-pi', name: 'oh-my-pi', logo: '/logos/oh-my-pi.png' },
  { key: 'copilot-cli', name: 'Copilot CLI', logo: '/logos/copilot-cli.png' },
  { key: 'minimax-code', name: 'MiniMax Code', logo: '/logos/minimax-code.jpg' },
  { key: 'antigravity-cli', name: 'Antigravity CLI', logo: '/logos/antigravity-cli.png' },
  { key: 'exo', name: 'Exo', logo: '/logos/exo.png' },
  { key: 'gemini-cli', name: 'Gemini CLI', logo: '/logos/gemini-cli.png', unranked: true },
  { key: 'goose', name: 'Goose', logo: '/logos/goose.png', unranked: true },
  { key: 'openhands', name: 'OpenHands', logo: '/logos/openhands.png', unranked: true },
];
