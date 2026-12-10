// The agents the site compares, in the order they appear in the matrix and in each column.
export interface AgentDef {
  key: string;
  name: string;
}

export const AGENTS: AgentDef[] = [
  { key: 'claude-code', name: 'Claude Code' },
  { key: 'codex', name: 'Codex' },
  { key: 'gemini-cli', name: 'Gemini CLI' },
  { key: 'copilot-cli', name: 'Copilot CLI' },
  { key: 'antigravity-cli', name: 'Antigravity CLI' },
  { key: 'opencode', name: 'opencode' },
  { key: 'pi', name: 'pi' },
  { key: 'oh-my-pi', name: 'oh-my-pi' },
  { key: 'hermes', name: 'Hermes' },
  { key: 'goose', name: 'Goose' },
  { key: 'cline', name: 'Cline' },
  { key: 'openhands', name: 'OpenHands' },
  { key: 'kimi-code', name: 'Kimi Code' },
  { key: 'deepseek-harness', name: 'DeepSeek Harness' },
  { key: 'minimax-code', name: 'MiniMax Code' },
  { key: 'zcode', name: 'ZCode' },
  { key: 'grok-build', name: 'Grok Build' },
  { key: 'mini-swe-agent', name: 'mini-SWE-agent' },
  { key: 'maka', name: 'Maka' },
  { key: 'exo', name: 'Exo' },
  { key: 'alma', name: 'Alma' },
];
