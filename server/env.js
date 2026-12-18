import fs from 'node:fs';
import path from 'node:path';

/**
 * Loads .env variables into process.env (without overriding existing shell vars).
 * Only called on the Node backend so secrets are never exposed to Vite client bundles.
 */
export function loadServerEnv(rootDir = process.cwd()) {
  const envFiles = ['.env', '.env.local'];
  for (const filename of envFiles) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env) || process.env[key] === '') {
        process.env[key] = val;
      }
    }
  }
}

export function getAiConfig() {
  loadServerEnv();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();

  if (geminiKey) {
    return {
      configured: true,
      provider: 'gemini',
      apiKey: geminiKey,
      model: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    };
  }

  if (openaiKey) {
    return {
      configured: true,
      provider: 'openai',
      apiKey: openaiKey,
      baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
      model: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim(),
    };
  }

  return {
    configured: false,
    provider: 'unconfigured',
    model: 'none',
  };
}
