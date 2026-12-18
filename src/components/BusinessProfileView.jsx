import React, { useState } from 'react';
import { CheckCircle2, Plus, Save, X } from 'lucide-react';

const BUSINESS_TYPES = [
  'Proprietorship',
  'Partnership Firm',
  'Limited Liability Partnership (LLP)',
  'Private Limited Company (MSME)',
  'One Person Company (OPC)',
  'Public Limited Company',
];

const CERT_PRESETS = [
  'ISO 9001:2015',
  'ISO 14001:2015',
  'BIS CRS (IS 10322)',
  'NABL Test Report',
  'NSIC Registration',
  'OEM MAF Authorization',
  'CE / RoHS Compliance',
];

export function BusinessProfileView({ profile, onSave }) {
  const [form, setForm] = useState(() => ({
    ...profile,
    certificates: Array.isArray(profile.certificates) ? profile.certificates : [],
  }));
  const [newCert, setNewCert] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedNotice(false);
  }

  function addCertificate(certName) {
    const clean = certName.trim();
    if (!clean) return;
    if (form.certificates.some((c) => c.toLowerCase() === clean.toLowerCase())) return;
    updateField('certificates', [...form.certificates, clean]);
    setNewCert('');
  }

  function removeCertificate(certName) {
    updateField(
      'certificates',
      form.certificates.filter((c) => c !== certName)
    );
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSave({
      ...form,
      yearsExperience: form.yearsExperience === '' ? '' : Number(form.yearsExperience) || 0,
      annualTurnoverLakhs:
        form.annualTurnoverLakhs === '' ? '' : Number(form.annualTurnoverLakhs) || 0,
    });
    setSavedNotice(true);
  }

  return (
    <div className="page-enter">
      <div className="page-header stagger-1">
        <div>
          <div className="eyebrow">MSME Qualification Record</div>
          <h1 className="page-title">Business Profile</h1>
          <p className="page-subtitle">
            Stored locally in your browser to evaluate tender eligibility and readiness
            across your analysed tenders.
          </p>
        </div>
      </div>

      {savedNotice && (
        <div className="notice notice-green" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Business profile saved locally.</strong> Readiness scores and
            evidence checks across saved tenders have been refreshed.
          </div>
        </div>
      )}

      <form className="surface stagger-2" onSubmit={handleSubmit}>
        <div className="surface-header">
          <div className="surface-title">Company Qualification Sections</div>
          <button type="submit" className="btn btn-primary">
            <Save size={15} />
            Save Business Profile
          </button>
        </div>

        <div className="surface-body">
          <section className="profile-section-row">
            <div>
              <h2 className="profile-section-title">Business Information</h2>
              <p className="profile-section-desc">
                Legal entity name and constitution used on tender cover sheets.
              </p>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="bp-name">
                  Business Name
                </label>
                <input
                  id="bp-name"
                  type="text"
                  className="input"
                  required
                  value={form.businessName || ''}
                  onChange={(e) => updateField('businessName', e.target.value)}
                  placeholder="e.g., SuryaTech Electrical & Infra Pvt. Ltd."
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="bp-type">
                  Business Type
                </label>
                <select
                  id="bp-type"
                  className="select"
                  value={form.businessType || BUSINESS_TYPES[0]}
                  onChange={(e) => updateField('businessType', e.target.value)}
                >
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="profile-section-row">
            <div>
              <h2 className="profile-section-title">Registrations</h2>
              <p className="profile-section-desc">
                Tax and MSME registrations used to verify statutory compliance and EMD
                exemptions.
              </p>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="bp-gst-status">
                  GST Registration
                </label>
                <select
                  id="bp-gst-status"
                  className="select"
                  value={form.gstRegistered || 'Yes'}
                  onChange={(e) => updateField('gstRegistered', e.target.value)}
                >
                  <option value="Yes">Yes — Active GSTIN</option>
                  <option value="No">No — Not Registered</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="bp-gst-num">
                  GSTIN
                </label>
                <input
                  id="bp-gst-num"
                  type="text"
                  className="input mono"
                  disabled={form.gstRegistered !== 'Yes'}
                  value={form.gstNumber || ''}
                  onChange={(e) => updateField('gstNumber', e.target.value.toUpperCase())}
                  placeholder="e.g., 27AABCS1429B1Z5"
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="bp-udyam-status">
                  Udyam Registration
                </label>
                <select
                  id="bp-udyam-status"
                  className="select"
                  value={form.udyamRegistered || 'Yes'}
                  onChange={(e) => updateField('udyamRegistered', e.target.value)}
                >
                  <option value="Yes">Yes — Registered MSME</option>
                  <option value="No">No — Non-Udyam</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="bp-udyam-num">
                  Udyam Registration Number
                </label>
                <input
                  id="bp-udyam-num"
                  type="text"
                  className="input mono"
                  disabled={form.udyamRegistered !== 'Yes'}
                  value={form.udyamNumber || ''}
                  onChange={(e) => updateField('udyamNumber', e.target.value.toUpperCase())}
                  placeholder="e.g., UDYAM-MH-19-0048210"
                />
              </div>
            </div>
          </section>

          <section className="profile-section-row">
            <div>
              <h2 className="profile-section-title">Financial Information</h2>
              <p className="profile-section-desc">
                Three-year average annual turnover compared against tender thresholds.
              </p>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="bp-turnover">
                  Annual Turnover (INR Lakhs)
                </label>
                <input
                  id="bp-turnover"
                  type="number"
                  min="0"
                  step="0.5"
                  className="input mono"
                  value={form.annualTurnoverLakhs ?? ''}
                  onChange={(e) => updateField('annualTurnoverLakhs', e.target.value)}
                  placeholder="e.g., 62"
                />
                <span className="form-hint">1 Crore = 100 Lakhs.</span>
              </div>
            </div>
          </section>

          <section className="profile-section-row">
            <div>
              <h2 className="profile-section-title">Previous Experience</h2>
              <p className="profile-section-desc">
                Supply track record, government/PSU orders, and CRAC certificates.
              </p>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="bp-years">
                  Years of Supply Experience
                </label>
                <input
                  id="bp-years"
                  type="number"
                  min="0"
                  max="100"
                  className="input mono"
                  value={form.yearsExperience ?? ''}
                  onChange={(e) => updateField('yearsExperience', e.target.value)}
                  placeholder="e.g., 4"
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="bp-experience">
                  Completed Orders &amp; Past Performance Summary
                </label>
                <textarea
                  id="bp-experience"
                  rows={3}
                  className="textarea"
                  value={form.previousExperience || ''}
                  onChange={(e) => updateField('previousExperience', e.target.value)}
                  placeholder="Summarize completed supply orders, order values, buyer departments, and CRACs held..."
                />
              </div>
            </div>
          </section>

          <section className="profile-section-row">
            <div>
              <h2 className="profile-section-title">Certificates</h2>
              <p className="profile-section-desc">
                Quality certifications, BIS registrations, NABL lab reports, and OEM
                authorizations.
              </p>
            </div>
            <div>
              <div className="cert-chips">
                {form.certificates.map((cert) => (
                  <span key={cert} className="cert-chip">
                    {cert}
                    <button
                      type="button"
                      onClick={() => removeCertificate(cert)}
                      aria-label={`Remove ${cert}`}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
                {form.certificates.length === 0 && (
                  <span className="form-hint">No certificates listed yet.</span>
                )}
              </div>

              <div className="cert-add-row">
                <input
                  type="text"
                  className="input"
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCertificate(newCert);
                    }
                  }}
                  placeholder="Add certificate (e.g., ISO 9001:2015, BIS CRS)"
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => addCertificate(newCert)}
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {CERT_PRESETS.filter((p) => !form.certificates.includes(p)).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: '1px dashed var(--border-strong)' }}
                    onClick={() => addCertificate(preset)}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="profile-section-row">
            <div>
              <h2 className="profile-section-title">Technical Capabilities</h2>
              <p className="profile-section-desc">
                Product lines, technical ratings, manufacturing capacity, and warranty
                coverage.
              </p>
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="bp-tech">
                Relevant Technical Capabilities
              </label>
              <textarea
                id="bp-tech"
                rows={3}
                className="textarea"
                value={form.technicalCapabilities || ''}
                onChange={(e) => updateField('technicalCapabilities', e.target.value)}
                placeholder="Describe goods supplied, technical specifications, installation capacity, and warranty support..."
              />
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}
