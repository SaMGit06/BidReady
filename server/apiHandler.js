import { getAiConfig } from './env.js';
import {
  analyzeTenderWithAi,
  assessReadinessWithAi,
  testAiConnection,
} from './aiService.js';

function readJsonBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request payload exceeds 10 MB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

/**
 * Shared HTTP handler used by both Vite dev middleware and standalone Node server.
 */
export async function handleApiRequest(req, res) {
  const urlPath = (req.url || '').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/health') {
    const config = getAiConfig();
    sendJson(res, 200, {
      ok: true,
      aiConfigured: config.configured,
      provider: config.provider,
      model: config.model,
    });
    return true;
  }

  if (req.method === 'POST' && urlPath === '/api/analyze') {
    try {
      const body = await readJsonBody(req);
      if (!body || !Array.isArray(body.pages) || body.pages.length === 0) {
        sendJson(res, 400, { error: 'Request must include extracted PDF pages.' });
        return true;
      }
      const result = await analyzeTenderWithAi({
        fileName: typeof body.fileName === 'string' ? body.fileName : 'tender.pdf',
        pages: body.pages,
      });
      sendJson(res, 200, result);
    } catch (err) {
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 502;
      sendJson(res, status, {
        error: err instanceof Error ? err.message : 'Failed to analyze tender document.',
        code: err?.code || 'ANALYSIS_FAILED',
        details: err?.details || null,
      });
    }
    return true;
  }

  if (req.method === 'POST' && urlPath === '/api/test-ai') {
    try {
      const result = await testAiConnection();
      sendJson(res, 200, result);
    } catch (err) {
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 502;
      sendJson(res, status, {
        error: err instanceof Error ? err.message : 'Live AI connection check failed.',
        code: err?.code || 'AI_TEST_FAILED',
        details: err?.details || null,
      });
    }
    return true;
  }

  if (req.method === 'POST' && urlPath === '/api/readiness') {
    try {
      const body = await readJsonBody(req);
      if (!body || !Array.isArray(body.requirements) || !body.businessProfile) {
        sendJson(res, 400, {
          error: 'Request must include requirements and businessProfile.',
        });
        return true;
      }
      const result = await assessReadinessWithAi({
        tenderMetadata: body.tenderMetadata || {},
        requirements: body.requirements,
        businessProfile: body.businessProfile,
      });
      sendJson(res, 200, result);
    } catch (err) {
      const status = typeof err?.statusCode === 'number' ? err.statusCode : 502;
      sendJson(res, status, {
        error: err instanceof Error ? err.message : 'Failed to assess readiness.',
        code: err?.code || 'READINESS_FAILED',
        details: err?.details || null,
      });
    }
    return true;
  }

  return false;
}
