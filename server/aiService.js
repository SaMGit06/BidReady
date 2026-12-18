import { getAiConfig } from './env.js';

const REQUIREMENT_CATEGORIES = [
  'eligibility',
  'financial',
  'technical',
  'certificates',
  'experience',
  'submission',
];

const MAX_CHARS_PER_CHUNK = 16000;

/**
 * Splits extracted PDF pages into bounded character chunks while preserving [PAGE N] markers.
 */
export function chunkPages(pages) {
  const chunks = [];
  let currentText = '';
  let startPage = null;
  let endPage = null;

  for (const page of pages) {
    const pageNum = Number(page.pageNumber) || 1;
    const text = (page.text || '').trim();
    if (!text) continue;

    const block = `\n[PAGE ${pageNum}]\n${text}\n`;

    if (block.length > MAX_CHARS_PER_CHUNK) {
      if (currentText) {
        chunks.push({ text: currentText, startPage, endPage });
        currentText = '';
        startPage = null;
        endPage = null;
      }
      // Split oversized single page cleanly into sub-blocks with the same page tag
      for (let i = 0; i < text.length; i += MAX_CHARS_PER_CHUNK - 100) {
        const slice = text.slice(i, i + (MAX_CHARS_PER_CHUNK - 100));
        chunks.push({
          text: `\n[PAGE ${pageNum}]\n${slice}\n`,
          startPage: pageNum,
          endPage: pageNum,
        });
      }
      continue;
    }

    if (currentText.length + block.length > MAX_CHARS_PER_CHUNK && currentText) {
      chunks.push({ text: currentText, startPage, endPage });
      currentText = block;
      startPage = pageNum;
      endPage = pageNum;
    } else {
      if (startPage === null) startPage = pageNum;
      endPage = pageNum;
      currentText += block;
    }
  }

  if (currentText) {
    chunks.push({ text: currentText, startPage, endPage });
  }

  return chunks;
}

function safeJsonParse(rawText) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('AI response was not valid JSON.');
  }
}

function extractProviderError(rawText, status) {
  try {
    const parsed = JSON.parse(rawText);
    const msg =
      parsed?.error?.message ||
      parsed?.message ||
      rawText;
    const providerStatus = parsed?.error?.status || parsed?.error?.code || null;
    return {
      message: String(msg || `HTTP ${status}`).trim(),
      providerStatus: providerStatus ? String(providerStatus) : null,
    };
  } catch {
    return {
      message: rawText ? rawText.slice(0, 600).trim() : `HTTP ${status}`,
      providerStatus: null,
    };
  }
}

async function callModelJson(config, systemPrompt, userPrompt) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);

  try {
    if (config.provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model
      )}:generateContent`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        const parsedErr = extractProviderError(errBody, res.status);
        const err = new Error(`Gemini API error (${res.status}): ${parsedErr.message}`);
        err.statusCode = res.status;
        err.code = parsedErr.providerStatus || `GEMINI_HTTP_${res.status}`;
        err.details = errBody.slice(0, 800);
        throw err;
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        const blockReason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason;
        const err = new Error(
          `Gemini API returned an empty response${blockReason ? ` (${blockReason})` : ''}.`
        );
        err.statusCode = 502;
        err.code = 'EMPTY_AI_RESPONSE';
        throw err;
      }
      return safeJsonParse(text);
    }

    if (config.provider === 'openai') {
      const res = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: config.model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        const parsedErr = extractProviderError(errBody, res.status);
        const err = new Error(`OpenAI-compatible API error (${res.status}): ${parsedErr.message}`);
        err.statusCode = res.status;
        err.code = parsedErr.providerStatus || `OPENAI_HTTP_${res.status}`;
        err.details = errBody.slice(0, 800);
        throw err;
      }

      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) {
        const err = new Error('OpenAI-compatible API returned an empty response.');
        err.statusCode = 502;
        err.code = 'EMPTY_AI_RESPONSE';
        throw err;
      }
      return safeJsonParse(text);
    }

    const err = new Error('No AI provider configured.');
    err.statusCode = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeExtractedRequirements(items) {
  if (!Array.isArray(items)) return [];
  const seen = new Set();
  const normalized = [];

  for (const item of items) {
    if (!item || typeof item.title !== 'string') continue;
    const category = REQUIREMENT_CATEGORIES.includes(item.category)
      ? item.category
      : 'eligibility';
    const title = item.title.trim();
    if (!title) continue;

    const dedupeKey = `${category}::${title.toLowerCase().slice(0, 80)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    normalized.push({
      id: `req_${normalized.length + 1}`,
      category,
      title,
      detail: typeof item.detail === 'string' ? item.detail.trim() : '',
      sourceQuote: typeof item.sourceQuote === 'string' ? item.sourceQuote.trim() : '',
      pageRef: typeof item.pageRef === 'string' && item.pageRef.trim() ? item.pageRef.trim() : 'Page Ref Unavailable',
      mandatory: item.mandatory !== false,
      matchKey: typeof item.matchKey === 'string' ? item.matchKey.trim() : 'general',
    });
  }

  return normalized;
}

const EXTRACTION_SYSTEM_PROMPT = `You are a precision Indian government tender analyst assisting MSMEs with goods and equipment supply tenders (GeM, CPP Portal, State e-Procurement, PSU tenders).

CRITICAL ACCURACY RULES:
1. ONLY extract facts and requirements explicitly present in the provided tender text.
2. NEVER invent, assume, or extrapolate requirements, monetary values, dates, or page numbers.
3. If a metadata field is not stated in the chunk, return null for that field.
4. Every requirement MUST cite the exact [PAGE N] marker from the text (e.g., "Page 3" or "Pages 4-5").
5. Classify every requirement into exactly one category:
   - "eligibility" (entity type, MSME/MSE relaxation, blacklisting declaration, OEM/reseller authorization, Make in India / Class-I/II local supplier)
   - "financial" (annual turnover, EMD/Bid Security, ePBG/Performance Bank Guarantee, net worth, solvency, MSE EMD exemption)
   - "technical" (product specifications, standards like BIS/IS/IEC, warranty, installation/commissioning, delivery timeline, inspection)
   - "certificates" (GST, PAN, Udyam, ISO 9001/14001, BIS/ISI, Test Reports/NABL, OEM MAF)
   - "experience" (past performance years, similar goods supply orders, CRAC/completion certificates, quantity criteria)
   - "submission" (bid validity, two-bid/packet system, signed declarations, Annexures, online portal upload instructions, pre-bid/deadline rules)
6. Set "matchKey" to one of:
   "business_type", "gst", "udyam", "turnover", "experience", "certificates", "technical_capability", "emd", "declaration", "general".

Return strict JSON matching this shape:
{
  "metadata": {
    "title": string | null,
    "referenceNumber": string | null,
    "issuingAuthority": string | null,
    "submissionDeadline": string | null,
    "estimatedValue": string | null,
    "summary": string | null
  },
  "requirements": [
    {
      "category": "eligibility" | "financial" | "technical" | "certificates" | "experience" | "submission",
      "title": "Short requirement headline",
      "detail": "Exact factual requirement from tender",
      "sourceQuote": "Short verbatim phrase from the PDF",
      "pageRef": "Page X",
      "mandatory": true | false,
      "matchKey": "gst" | "udyam" | "turnover" | "experience" | "certificates" | "technical_capability" | "business_type" | "emd" | "declaration" | "general"
    }
  ]
}`;

export async function analyzeTenderWithAi({ fileName, pages }) {
  const config = getAiConfig();
  if (!config.configured) {
    const err = new Error(
      'Live AI analysis is unavailable: no GEMINI_API_KEY or OPENAI_API_KEY is configured on the server.'
    );
    err.statusCode = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const chunks = chunkPages(pages);
  if (chunks.length === 0) {
    throw new Error('No readable text found in the uploaded PDF pages.');
  }

  const mergedMeta = {
    title: null,
    referenceNumber: null,
    issuingAuthority: null,
    submissionDeadline: null,
    estimatedValue: null,
    summary: null,
  };
  const allRequirements = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const userPrompt = `File: ${fileName}
Chunk ${i + 1} of ${chunks.length} (Pages ${chunk.startPage} to ${chunk.endPage})

Extract tender metadata (if present in this chunk) and all explicit requirements with their exact [PAGE N] references.

TENDER TEXT:
${chunk.text}`;

    const parsed = await callModelJson(config, EXTRACTION_SYSTEM_PROMPT, userPrompt);

    if (parsed?.metadata) {
      for (const key of Object.keys(mergedMeta)) {
        if (!mergedMeta[key] && typeof parsed.metadata[key] === 'string' && parsed.metadata[key].trim()) {
          mergedMeta[key] = parsed.metadata[key].trim();
        }
      }
    }

    if (Array.isArray(parsed?.requirements)) {
      allRequirements.push(...parsed.requirements);
    }
  }

  return {
    configured: true,
    mode: 'live_ai',
    provider: config.provider,
    model: config.model,
    chunksProcessed: chunks.length,
    metadata: {
      title: mergedMeta.title || fileName.replace(/\.pdf$/i, ''),
      referenceNumber: mergedMeta.referenceNumber || 'Not specified in extracted text',
      issuingAuthority: mergedMeta.issuingAuthority || 'Not specified in extracted text',
      submissionDeadline: mergedMeta.submissionDeadline || 'Not specified in extracted text',
      estimatedValue: mergedMeta.estimatedValue || null,
      summary:
        mergedMeta.summary ||
        `Extracted ${allRequirements.length} requirements across ${pages.length} PDF pages.`,
    },
    requirements: normalizeExtractedRequirements(allRequirements),
  };
}

const READINESS_SYSTEM_PROMPT = `You are a tender preparation advisor for Indian MSMEs.
Compare the provided BUSINESS PROFILE (user-provided information) against each TENDER REQUIREMENT (document facts).

RULES:
1. Never claim guaranteed eligibility, bid qualification, or legal compliance.
2. Assign each requirement one status:
   - "GREEN": Clear evidence is explicitly present in the user-provided business profile.
   - "RED": Required evidence/registration/turnover/certificate is explicitly missing or below threshold in the business profile.
   - "AMBER": Partial information, threshold unclear, declaration/document needs preparation or manual verification against tender annexures.
3. For each item provide a concise 1-2 sentence assessment distinguishing document facts vs user profile data.
4. Also return 3-5 recommended next actions.

Return strict JSON:
{
  "assessments": [
    {
      "requirementId": "req_1",
      "status": "GREEN" | "RED" | "AMBER",
      "userEvidence": "What the business profile states",
      "inference": "Clear explanation without guaranteeing legal eligibility",
      "missingDocument": "Document name if missing or needs prep, else null"
    }
  ],
  "recommendedActions": ["Action 1", "Action 2"]
}`;

export async function assessReadinessWithAi({ tenderMetadata, requirements, businessProfile }) {
  const config = getAiConfig();
  if (!config.configured) {
    const err = new Error(
      'Live AI readiness assessment is unavailable: no GEMINI_API_KEY or OPENAI_API_KEY is configured on the server.'
    );
    err.statusCode = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const userPrompt = `TENDER:
${JSON.stringify(tenderMetadata, null, 2)}

BUSINESS PROFILE (User-Provided Information):
${JSON.stringify(businessProfile, null, 2)}

EXTRACTED REQUIREMENTS (Document Facts):
${JSON.stringify(
    requirements.map((r) => ({
      id: r.id,
      category: r.category,
      title: r.title,
      detail: r.detail,
      pageRef: r.pageRef,
      mandatory: r.mandatory,
    })),
    null,
    2
  )}`;

  const parsed = await callModelJson(config, READINESS_SYSTEM_PROMPT, userPrompt);

  return {
    configured: true,
    mode: 'live_ai',
    provider: config.provider,
    model: config.model,
    assessments: Array.isArray(parsed?.assessments) ? parsed.assessments : [],
    recommendedActions: Array.isArray(parsed?.recommendedActions) ? parsed.recommendedActions : [],
  };
}

export async function testAiConnection() {
  const config = getAiConfig();
  if (!config.configured) {
    const err = new Error(
      'No GEMINI_API_KEY or OPENAI_API_KEY is configured on the server.'
    );
    err.statusCode = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const startedAt = Date.now();
  const parsed = await callModelJson(
    config,
    'Return strict JSON: {"ok": true}',
    'Reply with {"ok": true}.'
  );
  return {
    ok: Boolean(parsed?.ok ?? true),
    provider: config.provider,
    model: config.model,
    latencyMs: Date.now() - startedAt,
  };
}
