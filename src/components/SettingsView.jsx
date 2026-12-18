import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Download,
  Server,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { requestAiConnectionTest } from '../utils/apiClient.js';

export function SettingsView({
  backendHealth,
  onClearTenders,
  onExportBackup,
  onRefreshHealth,
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [testResult, setTestResult] = useState(null);

  async function handleTestLiveAi() {
    setTestingAi(true);
    setTestResult(null);
    try {
      const res = await requestAiConnectionTest();
      setTestResult({
        ok: true,
        provider: res.provider,
        model: res.model,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        status: err.status || null,
        code: err.code || null,
        message: err instanceof Error ? err.message : 'Live AI check failed.',
        details: err.details || null,
      });
    } finally {
      setTestingAi(false);
    }
  }

  return (
    <div className="page-enter">
      <div className="page-header stagger-1">
        <div>
          <div className="eyebrow">Platform &amp; Configuration</div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Inspect live AI backend configuration, test API connectivity, and manage
            local workspace data.
          </p>
        </div>
      </div>

      <div className="two-col-grid stagger-2">
        <section className="surface">
          <div className="surface-header">
            <div className="surface-title">
              <Server size={17} style={{ color: 'var(--accent-primary)' }} />
              Live AI Backend Status
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onRefreshHealth}
              >
                Recheck
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleTestLiveAi}
                disabled={testingAi}
              >
                <Activity size={13} />
                {testingAi ? 'Testing...' : 'Test Live AI'}
              </button>
            </div>
          </div>
          <div className="surface-body" style={{ display: 'grid', gap: 14 }}>
            <div className="notice notice-primary">
              <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                API keys are read strictly on the Node backend via environment variables
                and are <strong>never</strong> exposed in frontend code.
              </div>
            </div>

            {testResult && testResult.ok && (
              <div className="notice notice-green" role="status">
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Live AI Responded:</strong>{' '}
                  <span className="mono">
                    {testResult.provider} / {testResult.model}
                  </span>{' '}
                  in <span className="mono">{testResult.latencyMs}ms</span>.
                </div>
              </div>
            )}

            {testResult && !testResult.ok && (
              <div className="notice notice-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      marginBottom: 4,
                    }}
                  >
                    <strong>API Test Returned Error</strong>
                    {testResult.status && (
                      <span className="badge badge-red mono">
                        HTTP {testResult.status}
                      </span>
                    )}
                    {testResult.code && (
                      <span className="badge badge-neutral mono">
                        {testResult.code}
                      </span>
                    )}
                  </div>
                  <div style={{ wordBreak: 'break-word' }}>{testResult.message}</div>
                  {testResult.details && (
                    <pre
                      className="mono"
                      style={{
                        marginTop: 8,
                        padding: 10,
                        borderRadius: 6,
                        backgroundColor: 'var(--code-bg)',
                        color: 'var(--code-text)',
                        fontSize: 11.5,
                        whiteSpace: 'pre-wrap',
                        overflowX: 'auto',
                      }}
                    >
                      {testResult.details}
                    </pre>
                  )}
                </div>
              </div>
            )}

            <dl
              style={{
                margin: 0,
                display: 'grid',
                gridTemplateColumns: 'minmax(115px, 145px) minmax(0, 1fr)',
                rowGap: 10,
                columnGap: 12,
                fontSize: 13,
              }}
            >
              <dt style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                API Endpoint
              </dt>
              <dd style={{ margin: 0, fontWeight: 700, minWidth: 0 }}>
                {backendHealth.ok ? 'Connected (/api/health)' : 'Offline'}
              </dd>

              <dt style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                AI Status
              </dt>
              <dd style={{ margin: 0, minWidth: 0 }}>
                {backendHealth.aiConfigured ? (
                  <span className="badge badge-green">Live AI Connected</span>
                ) : (
                  <span className="badge badge-red">API Key Not Configured</span>
                )}
              </dd>

              <dt style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                Provider / Model
              </dt>
              <dd
                className="mono"
                style={{ margin: 0, minWidth: 0, wordBreak: 'break-word' }}
              >
                {backendHealth.aiConfigured
                  ? `${backendHealth.provider} / ${backendHealth.model}`
                  : 'Unconfigured'}
              </dd>
            </dl>

            <div
              style={{
                backgroundColor: 'var(--code-bg)',
                color: 'var(--code-text)',
                borderRadius: 8,
                padding: 14,
                fontSize: 12,
                minWidth: 0,
                overflowX: 'auto',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  marginBottom: 6,
                  color: 'var(--accent-primary)',
                }}
              >
                Required Server Environment Configuration (.env)
              </div>
              <pre className="mono" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
{`GEMINI_API_KEY=your_server_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# Or OpenAI-compatible:
OPENAI_API_KEY=your_server_key_here
OPENAI_MODEL=gpt-4o-mini`}
              </pre>
            </div>
          </div>
        </section>

        <section className="surface">
          <div className="surface-header">
            <div className="surface-title">Workspace Data Management</div>
          </div>
          <div className="surface-body" style={{ display: 'grid', gap: 16 }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>
              Business profile details, AI tender analyses, and preparation checklists are
              persisted locally in your browser&apos;s{' '}
              <span className="mono">localStorage</span>.
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onExportBackup}
              >
                <Download size={14} />
                Export Workspace JSON
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  style={{ border: '1px solid var(--error-border)' }}
                  onClick={() => setConfirmClear(true)}
                >
                  <Trash2 size={14} />
                  Clear Analysed Tenders
                </button>
              ) : (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-danger-ghost"
                    style={{
                      backgroundColor: 'var(--error-soft)',
                      border: '1px solid var(--error-border)',
                    }}
                    onClick={() => {
                      onClearTenders();
                      setConfirmClear(false);
                    }}
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmClear(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
