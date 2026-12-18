export async function fetchBackendHealth() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { ok: false, aiConfigured: false, provider: 'unconfigured', model: 'none' };
    }
    return await res.json();
  } catch {
    return { ok: false, aiConfigured: false, provider: 'unconfigured', model: 'none' };
  }
}

function buildApiError(data, status, fallbackMessage) {
  const err = new Error(data?.error || `${fallbackMessage} (HTTP ${status}).`);
  err.code = data?.code || `HTTP_${status}`;
  err.status = status;
  err.details = data?.details || null;
  return err;
}

export async function requestTenderAnalysis(fileName, pages) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, pages }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw buildApiError(data, res.status, 'Tender analysis request failed');
  }
  return data;
}

export async function requestAiReadiness({ tenderMetadata, requirements, businessProfile }) {
  const res = await fetch('/api/readiness', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tenderMetadata, requirements, businessProfile }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw buildApiError(data, res.status, 'Readiness assessment request failed');
  }
  return data;
}

export async function requestAiConnectionTest() {
  const res = await fetch('/api/test-ai', { method: 'POST' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw buildApiError(data, res.status, 'Live AI connection test failed');
  }
  return data;
}
