import React from 'react';
import {
  LayoutDashboard,
  FileText,
  FolderCheck,
  Building2,
  Settings,
  ShieldCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tenders', label: 'My Tenders', icon: FileText },
  { id: 'documents', label: 'Documents', icon: FolderCheck },
  { id: 'profile', label: 'Business Profile', icon: Building2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeView,
  onNavigate,
  tenderCount,
  businessProfile,
  mobileOpen,
  onCloseMobile,
}) {
  const initials = (businessProfile?.businessName || 'BR')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand-block">
            <div className="brand-row">
              <div className="brand-mark" aria-hidden="true">
                <ShieldCheck size={18} strokeWidth={2.3} />
              </div>
              <div>
                <div className="brand-name">BidReady</div>
                <div className="brand-tagline">Understand. Prepare. BidReady.</div>
              </div>
            </div>
          </div>

          <div className="nav-section-label">Workspace</div>
          <nav className="sidebar-nav" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeView === item.id ||
                (item.id === 'tenders' && activeView === 'analysis');
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onNavigate(item.id);
                    onCloseMobile();
                  }}
                >
                  <span className="nav-item-left">
                    <Icon size={16} strokeWidth={2} />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'tenders' && (
                    <span className="nav-count">{tenderCount}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="entity-pill-btn"
            onClick={() => {
              onNavigate('profile');
              onCloseMobile();
            }}
            title="Manage MSME Business Profile"
          >
            <div className="entity-avatar">{initials || 'BR'}</div>
            <div className="entity-meta">
              <div className="entity-name">
                {businessProfile?.businessName || 'Configure Business Profile'}
              </div>
              <div className="entity-sub">
                {businessProfile?.udyamRegistered === 'Yes' ? 'Udyam MSME' : 'Entity'} •{' '}
                {businessProfile?.gstRegistered === 'Yes' ? 'GST Active' : 'GST Pending'}
              </div>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
}
