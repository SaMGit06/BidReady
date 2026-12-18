import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileText,
  FileUp,
  RotateCw,
  Settings,
  X,
} from 'lucide-react';
import { validatePdfFile } from '../utils/pdfExtractor.js';

const BUILTIN_SAMPLE_URL = '/Sample_GeM_LED_StreetLights_Tender.pdf';
const BUILTIN_SAMPLE_NAME = 'Sample_GeM_LED_StreetLights_Tender.pdf';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const PIPELINE_STEPS = [
  { key: 'validate', label: 'Validate PDF', threshold: 10 },
  { key: 'extract', label: 'Extract Text', threshold: 45 },
  { key: 'analyse', label: 'Live AI Analysis', threshold: 75 },
  { key: 'assess', label: 'Readiness Score', threshold: 95 },
];

export function TenderUploadCard({
  selectedFile,
  onSelectFile,
  onAnalyzeFile,
  isProcessing,
  progressState,
  aiConfigured,
  analysisError,
  onDismissError,
  onOpenSettings,
}) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [loadingSample, setLoadingSample] = useState(false);

  async function handleFileSelection(file) {
    setValidationError('');
    if (onDismissError) onDismissError();
    if (!file) return;
    const result = await validatePdfFile(file);
    if (!result.valid) {
      onSelectFile(null);
      setValidationError(result.error);
      return;
    }
    onSelectFile(file);
  }

  async function handleLoadBuiltinPdf() {
    setValidationError('');
    if (onDismissError) onDismissError();
    setLoadingSample(true);
    try {
      const res = await fetch(BUILTIN_SAMPLE_URL);
      if (!res.ok) {
        throw new Error(`Could not load built-in tender PDF (HTTP ${res.status}).`);
      }
      const blob = await res.blob();
      const file = new File([blob], BUILTIN_SAMPLE_NAME, { type: 'application/pdf' });
      await handleFileSelection(file);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to load built-in tender PDF.'
      );
    } finally {
      setLoadingSample(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    if (isProcessing) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileSelection(file);
  }

  const pct = progressState?.percent || 0;
  const errorMsg =
    typeof analysisError === 'string' ? analysisError : analysisError?.message;

  return (
    <section className="upload-hero" aria-label="Tender document upload">
      <div className="surface-header">
        <div className="surface-title">
          <FileUp size={17} style={{ color: 'var(--accent-primary)' }} />
          Tender Document Workspace
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleLoadBuiltinPdf}
            disabled={isProcessing || loadingSample}
            title="Load built-in GeM tender PDF file for Live AI analysis"
          >
            <FileText size={13} />
            {loadingSample ? 'Loading...' : 'Load Sample PDF'}
          </button>
          <a
            href={BUILTIN_SAMPLE_URL}
            download={BUILTIN_SAMPLE_NAME}
            className="btn btn-ghost btn-sm"
            title="Download built-in tender PDF"
          >
            <Download size={13} />
            PDF
          </a>
          <span className={`badge ${aiConfigured ? 'badge-primary' : 'badge-red'}`}>
            {aiConfigured ? 'Live AI Ready' : 'AI Key Required'}
          </span>
        </div>
      </div>

      <div
        className="surface-body"
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div>
          {!aiConfigured && (
            <div className="notice notice-error" style={{ marginBottom: 14 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <strong>Live AI Unavailable:</strong> No{' '}
                <span className="mono">GEMINI_API_KEY</span> or{' '}
                <span className="mono">OPENAI_API_KEY</span> is configured on the server.
                Configure a server API key to run tender analysis.
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onOpenSettings}
              >
                <Settings size={13} />
                Configure
              </button>
            </div>
          )}

          <div
            className={`upload-dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isProcessing) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => !isProcessing && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isProcessing) {
                fileInputRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelection(file);
                e.target.value = '';
              }}
            />
            <div className="upload-icon-box">
              <FileUp size={21} />
            </div>
            <div className="upload-title">Drag and drop your government tender PDF</div>
            <div className="upload-sub">
              Text-based GeM, CPP Portal &amp; State e-Procurement PDFs (max 50 MB) or
              load the built-in GeM sample PDF above
            </div>
            <div style={{ marginTop: 14 }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
              >
                Browse files
              </button>
            </div>
          </div>

          {validationError && (
            <div className="notice notice-error" style={{ marginTop: 12 }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{validationError}</span>
            </div>
          )}

          {selectedFile && (
            <div className="selected-file-bar">
              <div className="selected-file-info">
                <FileText
                  size={18}
                  style={{ color: 'var(--accent-primary)', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="selected-file-name">{selectedFile.name}</div>
                  <div className="selected-file-meta mono">
                    {formatBytes(selectedFile.size)} • PDF Validated
                  </div>
                </div>
                <span className="badge badge-green">
                  <CheckCircle2 size={11} /> Ready
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {!isProcessing && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      onSelectFile(null);
                      if (onDismissError) onDismissError();
                    }}
                    aria-label="Clear selected file"
                  >
                    <X size={15} />
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isProcessing}
                  onClick={() => onAnalyzeFile(selectedFile)}
                >
                  {isProcessing ? 'Analysing...' : 'Analyse Tender'}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="notice notice-error" role="alert" style={{ marginTop: 12 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 4,
                  }}
                >
                  <strong>AI API Error</strong>
                  {analysisError?.status && (
                    <span className="badge badge-red mono">
                      HTTP {analysisError.status}
                    </span>
                  )}
                  {analysisError?.code && (
                    <span className="badge badge-neutral mono">
                      {analysisError.code}
                    </span>
                  )}
                </div>
                <div style={{ wordBreak: 'break-word' }}>{errorMsg}</div>
                {analysisError?.details && (
                  <details style={{ marginTop: 8 }}>
                    <summary
                      style={{
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      View Raw API Response
                    </summary>
                    <pre
                      className="mono"
                      style={{
                        marginTop: 6,
                        padding: 10,
                        borderRadius: 6,
                        backgroundColor: 'var(--code-bg)',
                        color: 'var(--code-text)',
                        fontSize: 11.5,
                        whiteSpace: 'pre-wrap',
                        overflowX: 'auto',
                      }}
                    >
                      {analysisError.details}
                    </pre>
                  </details>
                )}
                <div style={{ marginTop: 6, fontSize: 12, opacity: 0.9 }}>
                  Your uploaded PDF is preserved above so you can retry or inspect Settings.
                </div>
              </div>
              {selectedFile && !isProcessing && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onAnalyzeFile(selectedFile)}
                >
                  <RotateCw size={13} />
                  Retry
                </button>
              )}
            </div>
          )}

          {isProcessing && progressState && (
            <div className="pipeline-box" aria-live="polite">
              <div className="pipeline-header">
                <span>{progressState.stage}</span>
                <span className="mono tabular">{pct}%</span>
              </div>
              <div className="pipeline-track">
                <div
                  className="pipeline-fill"
                  style={{ width: `${Math.max(8, pct)}%` }}
                />
              </div>
              <div className="pipeline-stages">
                {PIPELINE_STEPS.map((st, idx) => {
                  const isDone = pct >= st.threshold;
                  const isCurrent =
                    !isDone &&
                    (idx === 0 || pct >= PIPELINE_STEPS[idx - 1].threshold);
                  return (
                    <div
                      key={st.key}
                      className={`pipeline-step ${
                        isDone ? 'done' : isCurrent ? 'active' : ''
                      }`}
                    >
                      <Check size={11} />
                      <span>{st.label}</span>
                    </div>
                  );
                })}
              </div>

              <div
                style={{ marginTop: 12, display: 'grid', gap: 8 }}
                aria-hidden="true"
              >
                <div className="skeleton-line" style={{ width: '78%' }} />
                <div className="skeleton-line" style={{ width: '54%' }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
