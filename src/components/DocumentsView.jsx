import React from 'react';
import { ArrowRight, Building2, FileWarning, FolderCheck } from 'lucide-react';
import { StatusBadge } from './StatusBadge.jsx';

export function DocumentsView({
  businessProfile,
  tendersWithReadiness,
  onViewTender,
  onEditProfile,
}) {
  const coreDocs = [
    {
      name: 'GST Registration Certificate',
      present: businessProfile.gstRegistered === 'Yes' && Boolean(businessProfile.gstNumber?.trim()),
      detail:
        businessProfile.gstRegistered === 'Yes'
          ? businessProfile.gstNumber || 'Add GSTIN in Business Profile'
          : 'Not registered',
    },
    {
      name: 'Udyam Registration (MSME)',
      present:
        businessProfile.udyamRegistered === 'Yes' &&
        Boolean(businessProfile.udyamNumber?.trim()),
      detail:
        businessProfile.udyamRegistered === 'Yes'
          ? businessProfile.udyamNumber || 'Add Udyam number in Business Profile'
          : 'Not registered',
    },
    {
      name: 'CA Turnover & Balance Sheet Proof',
      present: Number(businessProfile.annualTurnoverLakhs) > 0,
      detail: businessProfile.annualTurnoverLakhs
        ? `INR ${businessProfile.annualTurnoverLakhs} Lakhs reported`
        : 'Turnover figure missing',
    },
    {
      name: 'Past Supply Orders & CRACs',
      present: Boolean(businessProfile.previousExperience?.trim()),
      detail: businessProfile.yearsExperience
        ? `${businessProfile.yearsExperience} years supply experience`
        : 'Experience details missing',
    },
  ];

  const pendingAcrossTenders = [];
  for (const t of tendersWithReadiness) {
    for (const doc of t.readiness.missingDocuments) {
      pendingAcrossTenders.push({
        tenderId: t.id,
        tenderTitle: t.metadata.title,
        ...doc,
      });
    }
  }

  return (
    <div className="page-enter">
      <div className="page-header stagger-1">
        <div>
          <div className="eyebrow">Compliance &amp; Evidence</div>
          <h1 className="page-title">Documents</h1>
          <p className="page-subtitle">
            Track standing MSME credentials alongside tender-specific documents that
            require preparation.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onEditProfile}>
          <Building2 size={15} />
          Edit Business Profile
        </button>
      </div>

      <div className="two-col-grid stagger-2">
        <section className="surface">
          <div className="surface-header">
            <div className="surface-title">
              <FolderCheck size={17} style={{ color: 'var(--success)' }} />
              Core MSME Credentials
            </div>
          </div>
          <div className="surface-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {coreDocs.map((doc) => (
              <div
                key={doc.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  padding: '12px 14px',
                  border: '1px solid var(--border)',
                  borderRadius: 7,
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{doc.name}</div>
                  <div
                    className="mono"
                    style={{
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {doc.detail}
                  </div>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <StatusBadge status={doc.present ? 'GREEN' : 'RED'} />
                </div>
              </div>
            ))}

            <div style={{ marginTop: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8 }}>
                Declared Certificates &amp; Test Reports
              </div>
              <div className="cert-chips">
                {(businessProfile.certificates || []).length > 0 ? (
                  businessProfile.certificates.map((c) => (
                    <span key={c} className="cert-chip">
                      {c}
                    </span>
                  ))
                ) : (
                  <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                    No certificates recorded in profile.
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="surface">
          <div className="surface-header">
            <div className="surface-title">
              <FileWarning size={17} style={{ color: 'var(--error)' }} />
              Pending Tender Documents ({pendingAcrossTenders.length})
            </div>
          </div>
          <div className="surface-body">
            {pendingAcrossTenders.length === 0 ? (
              <div className="notice notice-primary">
                {tendersWithReadiness.length === 0
                  ? 'Upload and analyse a tender PDF to track tender-specific missing documents here.'
                  : 'No missing documents flagged across your analysed tenders.'}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minWidth: 0,
                }}
              >
                {pendingAcrossTenders.map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      padding: '11px 13px',
                      border: '1px solid var(--border)',
                      borderRadius: 7,
                      backgroundColor: 'var(--bg-elevated)',
                      minWidth: 0,
                    }}
                  >
                    <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 13,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {item.document}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--text-secondary)',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {item.tenderTitle} • <span className="mono">{item.pageRef}</span>
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexShrink: 0,
                      }}
                    >
                      <StatusBadge status={item.severity} />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onViewTender(item.tenderId)}
                        aria-label={`Open ${item.tenderTitle}`}
                      >
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
