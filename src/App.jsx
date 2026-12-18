import React, { useEffect, useMemo, useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { Sidebar } from './components/Sidebar.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { MyTendersView } from './components/MyTendersView.jsx';
import { TenderAnalysisView } from './components/TenderAnalysisView.jsx';
import { BusinessProfileView } from './components/BusinessProfileView.jsx';
import { DocumentsView } from './components/DocumentsView.jsx';
import { SettingsView } from './components/SettingsView.jsx';
import {
  clearTendersStorage,
  getInitialTheme,
  loadBusinessProfile,
  loadTenders,
  persistTheme,
  saveBusinessProfile,
  saveTenders,
} from './utils/storage.js';
import { extractPdfText } from './utils/pdfExtractor.js';
import { buildReadinessReport } from './utils/readinessEngine.js';
import {
  fetchBackendHealth,
  requestAiReadiness,
  requestTenderAnalysis,
} from './utils/apiClient.js';

const VIEW_LABELS = {
  dashboard: 'Dashboard',
  tenders: 'My Tenders',
  analysis: 'Tender Analysis Report',
  documents: 'Documents',
  profile: 'Business Profile',
  settings: 'Settings',
};

export default function App() {
  const [theme, setTheme] = useState(() => getInitialTheme());
  const [activeView, setActiveView] = useState('dashboard');
  const [selectedTenderId, setSelectedTenderId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [businessProfile, setBusinessProfile] = useState(() => loadBusinessProfile());
  const [tenders, setTenders] = useState(() => loadTenders());
  const [backendHealth, setBackendHealth] = useState({
    ok: false,
    aiConfigured: false,
    provider: 'unconfigured',
    model: 'none',
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressState, setProgressState] = useState(null);
  const [analysisError, setAnalysisError] = useState(null);
  const [isRefreshingReadiness, setIsRefreshingReadiness] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    persistTheme(theme);
  }, [theme]);

  async function refreshHealth() {
    const status = await fetchBackendHealth();
    setBackendHealth(status);
  }

  useEffect(() => {
    refreshHealth();
  }, []);

  const tendersWithReadiness = useMemo(() => {
    return tenders.map((tender) => ({
      ...tender,
      readiness: buildReadinessReport(
        tender,
        businessProfile,
        tender.aiReadinessOverrides || null
      ),
    }));
  }, [tenders, businessProfile]);

  const activeTenderWithReadiness = useMemo(() => {
    if (!selectedTenderId) return null;
    return tendersWithReadiness.find((t) => t.id === selectedTenderId) || null;
  }, [tendersWithReadiness, selectedTenderId]);

  function handleSaveProfile(nextProfile) {
    const saved = saveBusinessProfile(nextProfile);
    setBusinessProfile(saved);
    setTenders((prev) => {
      const updated = prev.map((t) =>
        t.aiReadinessOverrides ? { ...t, aiReadinessOverrides: null } : t
      );
      saveTenders(updated);
      return updated;
    });
  }

  function handleToggleChecklist(tenderId, checklistId) {
    setTenders((prev) => {
      const updated = prev.map((t) => {
        if (t.id !== tenderId) return t;
        const current = t.checklistState || {};
        return {
          ...t,
          checklistState: {
            ...current,
            [checklistId]: !current[checklistId],
          },
        };
      });
      saveTenders(updated);
      return updated;
    });
  }

  function handleDeleteTender(tenderId) {
    setTenders((prev) => {
      const updated = prev.filter((t) => t.id !== tenderId);
      saveTenders(updated);
      return updated;
    });
    if (selectedTenderId === tenderId) {
      setSelectedTenderId(null);
      setActiveView('tenders');
    }
  }

  function toErrorState(err, fallbackMsg) {
    if (!err) return null;
    if (typeof err === 'string') return { message: err };
    return {
      message: err.message || fallbackMsg,
      status: err.status || null,
      code: err.code || null,
      details: err.details || null,
    };
  }

  async function handleAnalyzeFile(file) {
    setAnalysisError(null);
    setIsProcessing(true);
    setProgressState({ stage: 'Validating PDF document...', percent: 10 });

    try {
      const extracted = await extractPdfText(file, ({ currentPage, totalPages, percent }) => {
        setProgressState({
          stage: `Extracting text from page ${currentPage} of ${totalPages}...`,
          percent: Math.min(55, Math.max(14, Math.round(percent * 0.5))),
        });
      });

      setProgressState({
        stage: 'Analysing tender clauses via live AI backend...',
        percent: 72,
      });

      const apiResult = await requestTenderAnalysis(file.name, extracted.pages);
      if (!apiResult || !apiResult.configured || apiResult.mode !== 'live_ai') {
        throw new Error(
          'Live AI analysis is unavailable: server did not return a verified AI response.'
        );
      }

      setProgressState({
        stage: 'Computing business readiness & preparation checklist...',
        percent: 90,
      });

      const newTender = {
        id: `tender_${Date.now()}`,
        fileName: file.name,
        analysisMode: 'live_ai',
        provider: apiResult.provider,
        model: apiResult.model,
        analyzedAt: new Date().toISOString(),
        pageCount: extracted.pageCount,
        metadata: apiResult.metadata,
        requirements: apiResult.requirements || [],
        checklistState: {},
        aiReadinessOverrides: null,
      };

      if (newTender.requirements.length > 0) {
        try {
          const aiReady = await requestAiReadiness({
            tenderMetadata: newTender.metadata,
            requirements: newTender.requirements,
            businessProfile,
          });
          if (aiReady.configured) {
            newTender.aiReadinessOverrides = aiReady;
          }
        } catch (readyErr) {
          setAnalysisError(
            toErrorState(
              readyErr,
              'Live AI readiness check failed; showing profile-matched readiness instead.'
            )
          );
        }
      }

      setTenders((prev) => {
        const updated = [newTender, ...prev];
        saveTenders(updated);
        return updated;
      });

      setProgressState({ stage: 'Analysis complete', percent: 100 });
      setSelectedFile(null);
      setSelectedTenderId(newTender.id);
      setActiveView('analysis');
    } catch (err) {
      setAnalysisError(
        toErrorState(err, 'Unable to complete live AI tender analysis.')
      );
    } finally {
      setIsProcessing(false);
      setProgressState(null);
    }
  }

  async function handleRefreshAiReadiness(tender) {
    setIsRefreshingReadiness(true);
    setAnalysisError(null);
    try {
      const aiReady = await requestAiReadiness({
        tenderMetadata: tender.metadata,
        requirements: tender.requirements,
        businessProfile,
      });
      if (aiReady.configured) {
        setTenders((prev) => {
          const updated = prev.map((t) =>
            t.id === tender.id ? { ...t, aiReadinessOverrides: aiReady } : t
          );
          saveTenders(updated);
          return updated;
        });
      }
    } catch (err) {
      setAnalysisError(
        toErrorState(err, 'Live AI readiness assessment failed.')
      );
    } finally {
      setIsRefreshingReadiness(false);
    }
  }

  function handleViewTender(tenderId) {
    setSelectedTenderId(tenderId);
    setActiveView('analysis');
  }

  function handleClearTenders() {
    const empty = clearTendersStorage();
    setTenders(empty);
    setSelectedTenderId(null);
    setActiveView('dashboard');
  }

  function handleExportBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      businessProfile,
      tenders,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bidready-workspace-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
        }}
        tenderCount={tenders.length}
        businessProfile={businessProfile}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div className="breadcrumb">
              <span className="breadcrumb-root">BidReady</span>
              <span className="breadcrumb-sep">/</span>
              <span className="breadcrumb-current">
                {VIEW_LABELS[activeView] || 'Workspace'}
              </span>
            </div>
          </div>

          <div className="topbar-right">
            <div className="theme-switcher" role="group" aria-label="Color theme">
              <button
                type="button"
                className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                aria-label="Switch to Light Mode"
              >
                <Sun size={13} />
                <span className="theme-btn-label">Light</span>
              </button>
              <button
                type="button"
                className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                aria-label="Switch to Dark Mode"
              >
                <Moon size={13} />
                <span className="theme-btn-label">Dark</span>
              </button>
            </div>

            <button
              type="button"
              className={`ai-status-pill ${
                backendHealth.aiConfigured ? 'live' : 'unconfigured'
              }`}
              onClick={() => setActiveView('settings')}
              title="View AI backend settings"
            >
              <span className="status-dot" />
              <span className="ai-pill-full">
                {backendHealth.aiConfigured
                  ? `Live AI (${backendHealth.model})`
                  : 'AI Key Required'}
              </span>
              <span className="ai-pill-short">
                {backendHealth.aiConfigured ? 'Live AI' : 'AI Setup'}
              </span>
            </button>
          </div>
        </header>

        <main className="workspace-content">
          {activeView === 'dashboard' && (
            <DashboardView
              tendersWithReadiness={tendersWithReadiness}
              selectedFile={selectedFile}
              onSelectFile={setSelectedFile}
              onAnalyzeFile={handleAnalyzeFile}
              isProcessing={isProcessing}
              progressState={progressState}
              aiConfigured={backendHealth.aiConfigured}
              onViewTender={handleViewTender}
              onNavigate={setActiveView}
              analysisError={analysisError}
              onDismissError={() => setAnalysisError(null)}
              businessProfile={businessProfile}
            />
          )}

          {activeView === 'tenders' && (
            <MyTendersView
              tendersWithReadiness={tendersWithReadiness}
              onViewTender={handleViewTender}
              onDeleteTender={handleDeleteTender}
              onGoToUpload={() => setActiveView('dashboard')}
            />
          )}

          {activeView === 'analysis' && activeTenderWithReadiness && (
            <TenderAnalysisView
              tender={activeTenderWithReadiness}
              readiness={activeTenderWithReadiness.readiness}
              businessProfile={businessProfile}
              onBack={() => setActiveView('tenders')}
              onToggleChecklist={handleToggleChecklist}
              onEditProfile={() => setActiveView('profile')}
              aiConfigured={backendHealth.aiConfigured}
              onRefreshAiReadiness={handleRefreshAiReadiness}
              isRefreshingReadiness={isRefreshingReadiness}
              analysisError={analysisError}
              onDismissError={() => setAnalysisError(null)}
            />
          )}

          {activeView === 'analysis' && !activeTenderWithReadiness && (
            <MyTendersView
              tendersWithReadiness={tendersWithReadiness}
              onViewTender={handleViewTender}
              onDeleteTender={handleDeleteTender}
              onGoToUpload={() => setActiveView('dashboard')}
            />
          )}

          {activeView === 'documents' && (
            <DocumentsView
              businessProfile={businessProfile}
              tendersWithReadiness={tendersWithReadiness}
              onViewTender={handleViewTender}
              onEditProfile={() => setActiveView('profile')}
            />
          )}

          {activeView === 'profile' && (
            <BusinessProfileView
              profile={businessProfile}
              onSave={handleSaveProfile}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              backendHealth={backendHealth}
              onClearTenders={handleClearTenders}
              onExportBackup={handleExportBackup}
              onRefreshHealth={refreshHealth}
            />
          )}
        </main>
      </div>
    </div>
  );
}
