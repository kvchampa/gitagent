import { writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { exportToLangGraph } from '../adapters/langgraph.js';
import { AgentManifest } from '../utils/loader.js';
import { error, info } from '../utils/format.js';

interface RunOptions {
  prompt?: string;
}

export function runWithLangGraph(agentDir: string, _manifest: AgentManifest, _options: RunOptions = {}): void {
  const script = exportToLangGraph(agentDir);
  const tmpFile = join(tmpdir(), `gitagent-langgraph-${randomBytes(4).toString('hex')}.py`);

  writeFileSync(tmpFile, script, 'utf-8');

  info(`Running LangGraph agent from "${agentDir}"...`);
  info('Make sure langgraph, langchain-core, and a model package are installed.');

  try {
    const result = spawnSync('python3', [tmpFile], {
      stdio: 'inherit',
      cwd: agentDir,
      env: { ...process.env },
    });

    if (result.error) {
      error(`Failed to run Python: ${result.error.message}`);
      info('Install: pip install langgraph langchain-core langchain-openai');
      process.exit(1);
    }

    process.exit(result.status ?? 0);
  } finally {
    try { unlinkSync(tmpFile); } catch { /* ignore */ }
  }
}