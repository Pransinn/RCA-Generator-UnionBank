import React, { useState } from 'react';
import { generateRCADraft } from './api';
import { downloadRCAPDF, downloadRCADoc } from './pdfExport';

const INITIAL_FORM = {
  incidentTitle: '',
  severity: '',
  reportedDateTime: '',
  resolvedDateTime: '',
  durationHours: '',
  durationMinutes: '',
  systemsAffected: '',
  estimatedAmountAffected: '',
  incidentDetection: '',
  problemStatement: '',
  immediateAction: '',
  rootCauseDetails: '',
  correctiveActions: '',
  preventiveActions: '',
  preparedBy: '',
  reviewedBy: ''
};

function formatHumanDateTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function formatDurationLabel(hours, minutes) {
  const h = Number(hours) || 0;
  const m = Number(minutes) || 0;
  if (h === 0 && m === 0) return 'Not specified';
  const parts = [];
  if (h > 0) parts.push(`${h} ${h === 1 ? 'hour' : 'hours'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'minute' : 'minutes'}`);
  return parts.join(' and ');
}

export default function App() {
  const [step, setStep] = useState('form');
  const [aiStatus, setAiStatus] = useState('');
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [reviewSections, setReviewSections] = useState({
    problemStatement: '',
    immediateAction: '',
    rootCauseAnalysis: '',
    correctiveActions: '',
    preventiveActions: ''
  });

  const handleFieldChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const next = { ...prev, [name]: value };

      if (
        (name === 'reportedDateTime' || name === 'resolvedDateTime') &&
        next.reportedDateTime &&
        next.resolvedDateTime
      ) {
        const start = new Date(next.reportedDateTime);
        const end = new Date(next.resolvedDateTime);
        const diffMs = end.getTime() - start.getTime();
        if (!Number.isNaN(diffMs) && diffMs >= 0) {
          const totalMins = Math.floor(diffMs / 60000);
          next.durationHours = String(Math.floor(totalMins / 60));
          next.durationMinutes = String(totalMins % 60);
        }
      }

      return next;
    });
  };

  const handleSectionChange = (e) => {
    const { name, value } = e.target;
    setReviewSections((prev) => ({ ...prev, [name]: value }));
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setStep('generating');

    const payload = {
      ...formData,
      reportedFormatted: formatHumanDateTime(formData.reportedDateTime),
      resolvedFormatted: formatHumanDateTime(formData.resolvedDateTime),
      incidentDuration: formatDurationLabel(
        formData.durationHours,
        formData.durationMinutes
      )
    };

    const result = await generateRCADraft(payload);
    setReviewSections(result.fields);
    setAiStatus(result.source || '');
    setStep('review');
  };

  const handleResetAll = () => {
    setFormData(INITIAL_FORM);
    setAiStatus('');
    setStep('form');
  };

  const getExportMeta = () => ({
    incidentTitle: formData.incidentTitle,
    severity: formData.severity,
    reportedFormatted: formatHumanDateTime(formData.reportedDateTime),
    resolvedFormatted: formatHumanDateTime(formData.resolvedDateTime),
    durationFormatted: formatDurationLabel(
      formData.durationHours,
      formData.durationMinutes
    ),
    systemsAffected: formData.systemsAffected,
    estimatedAmountAffected: formData.estimatedAmountAffected,
    incidentDetection: formData.incidentDetection,
    preparedBy: formData.preparedBy,
    reviewedBy: formData.reviewedBy
  });

  const handleExportOfficialPDF = () => {
    downloadRCAPDF(getExportMeta(), reviewSections);
  };

  const handleExportOfficialDoc = () => {
    downloadRCADoc(getExportMeta(), reviewSections);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-wrap">
            <div className="ub-logo-badge" aria-hidden="true">
              UB
            </div>
            <div className="brand">
              <h1>AI-Powered RCA Generator</h1>
              <p>UnionBank ITSG – Service Management • Guided RCA & Document Export</p>
            </div>
          </div>

          <div className="steps-bar" aria-label="RCA Workflow Progress">
            <span className={`step-pill ${step === 'form' ? 'active' : ''}`}>
              1. Incident Form
            </span>
            <span className={`step-pill ${step === 'generating' ? 'active' : ''}`}>
              2. Generating Draft
            </span>
            <span className={`step-pill ${step === 'review' ? 'active' : ''}`}>
              3. Review & Export
            </span>
          </div>
        </div>
      </header>

      <main className="main-container">
        {step === 'form' && (
          <section className="card" aria-labelledby="form-heading">
            <div className="card-header">
              <h2 id="form-heading">Step 1: Incident Data Entry</h2>
              <p>
                Enter the incident details below in any language or shorthand. The AI engine will translate, correct grammar, and structure your RCA draft.
              </p>
            </div>

            <form onSubmit={handleGenerate}>
              <div className="form-grid">
                <div className="section-divider">Incident Overview</div>

                <div className="field-group">
                  <label htmlFor="incidentTitle">
                    System | Channel | Incident Title *
                  </label>
                  <input
                    id="incidentTitle"
                    name="incidentTitle"
                    type="text"
                    required
                    value={formData.incidentTitle}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="severity">Severity *</label>
                  <select
                    id="severity"
                    name="severity"
                    required
                    value={formData.severity}
                    onChange={handleFieldChange}
                  >
                    <option value="">Select severity level</option>
                    <option value="Low Severity">Low Severity</option>
                    <option value="Medium Severity">Medium Severity</option>
                    <option value="High Severity">High Severity</option>
                    <option value="Critical Severity">Critical Severity</option>
                  </select>
                </div>

                <div className="section-divider">Timeline & Duration</div>

                <div className="field-group">
                  <label htmlFor="reportedDateTime">
                    Reported Date & Time *{' '}
                    <span className="field-hint">(Calendar & Clock)</span>
                  </label>
                  <input
                    id="reportedDateTime"
                    name="reportedDateTime"
                    type="datetime-local"
                    required
                    value={formData.reportedDateTime}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="resolvedDateTime">
                    Resolved Date & Time{' '}
                    <span className="field-hint">(Calendar & Clock)</span>
                  </label>
                  <input
                    id="resolvedDateTime"
                    name="resolvedDateTime"
                    type="datetime-local"
                    value={formData.resolvedDateTime}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label>
                    Incident Duration *{' '}
                    <span className="field-hint">(Auto-calculates or enter manually)</span>
                  </label>
                  <div className="duration-box">
                    <div className="duration-unit">
                      <input
                        id="durationHours"
                        name="durationHours"
                        type="number"
                        min="0"
                        aria-label="Duration Hours"
                        required
                        value={formData.durationHours}
                        onChange={handleFieldChange}
                      />
                      <span>hrs</span>
                    </div>
                    <div className="duration-unit">
                      <input
                        id="durationMinutes"
                        name="durationMinutes"
                        type="number"
                        min="0"
                        max="59"
                        aria-label="Duration Minutes"
                        required
                        value={formData.durationMinutes}
                        onChange={handleFieldChange}
                      />
                      <span>mins</span>
                    </div>
                  </div>
                </div>

                <div className="field-group">
                  <label htmlFor="incidentDetection">Incident Detection *</label>
                  <input
                    id="incidentDetection"
                    name="incidentDetection"
                    type="text"
                    required
                    value={formData.incidentDetection}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="section-divider">Impact & Technical Details</div>

                <div className="field-group">
                  <label htmlFor="systemsAffected">Systems / Services Affected *</label>
                  <input
                    id="systemsAffected"
                    name="systemsAffected"
                    type="text"
                    required
                    value={formData.systemsAffected}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="estimatedAmountAffected">Estimated Amount Affected</label>
                  <input
                    id="estimatedAmountAffected"
                    name="estimatedAmountAffected"
                    type="text"
                    value={formData.estimatedAmountAffected}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group full-width">
                  <label htmlFor="problemStatement">Problem Statement *</label>
                  <textarea
                    id="problemStatement"
                    name="problemStatement"
                    required
                    value={formData.problemStatement}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group full-width">
                  <label htmlFor="immediateAction">Immediate Action Taken *</label>
                  <textarea
                    id="immediateAction"
                    name="immediateAction"
                    required
                    value={formData.immediateAction}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group full-width">
                  <label htmlFor="rootCauseDetails">Root Cause Analysis *</label>
                  <textarea
                    id="rootCauseDetails"
                    name="rootCauseDetails"
                    required
                    value={formData.rootCauseDetails}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="correctiveActions">Corrective Action Plans *</label>
                  <textarea
                    id="correctiveActions"
                    name="correctiveActions"
                    required
                    value={formData.correctiveActions}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="preventiveActions">Preventive Action Plans *</label>
                  <textarea
                    id="preventiveActions"
                    name="preventiveActions"
                    required
                    value={formData.preventiveActions}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="section-divider">Document Sign-Off</div>

                <div className="field-group">
                  <label htmlFor="preparedBy">Prepared by *</label>
                  <input
                    id="preparedBy"
                    name="preparedBy"
                    type="text"
                    required
                    value={formData.preparedBy}
                    onChange={handleFieldChange}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="reviewedBy">Reviewed and Approved by *</label>
                  <input
                    id="reviewedBy"
                    name="reviewedBy"
                    type="text"
                    required
                    value={formData.reviewedBy}
                    onChange={handleFieldChange}
                  />
                </div>
              </div>

              <div className="actions-row">
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="btn btn-secondary"
                >
                  Clear Form
                </button>
                <button type="submit" className="btn btn-primary">
                  Generate RCA Draft
                </button>
              </div>
            </form>
          </section>
        )}

        {step === 'generating' && (
          <section className="card loading-box" aria-live="polite">
            <div className="spinner" />
            <h2>Generating Standardized RCA Draft...</h2>
            <p>Translating, fixing grammar, and structuring your incident into the UnionBank ITSG template.</p>
          </section>
        )}

        {step === 'review' && (
          <section className="card" aria-labelledby="review-heading">
            <div className="review-toolbar">
              <div
                className="card-header"
                style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: 0 }}
              >
                <h2 id="review-heading">Step 2: Review & Edit RCA Draft</h2>
                <p>
                  Click inside any box below to edit text, then choose <strong>.doc</strong> or <strong>.pdf</strong> to download.
                  {aiStatus && (
                    <span
                      style={{
                        display: 'inline-block',
                        marginLeft: '8px',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        backgroundColor: aiStatus.includes('Offline') ? '#fee2e2' : '#dcfce7',
                        color: aiStatus.includes('Offline') ? '#991b1b' : '#166534'
                      }}
                    >
                      {aiStatus}
                    </span>
                  )}
                </p>
              </div>

              <div
                className="actions-row"
                style={{ borderTop: 'none', marginTop: 0, paddingTop: 0 }}
              >
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="btn btn-secondary"
                >
                  Back to Form
                </button>
                <button
                  type="button"
                  onClick={handleExportOfficialDoc}
                  className="btn btn-primary"
                >
                  Download Word (.doc)
                </button>
                <button
                  type="button"
                  onClick={handleExportOfficialPDF}
                  className="btn btn-success"
                >
                  Download PDF (.pdf)
                </button>
              </div>
            </div>

            <div className="ub-template-sheet">
              <div className="ub-sheet-header">
                <div>
                  <h3 className="ub-sheet-title">{formData.incidentTitle}</h3>
                  <p className="ub-sheet-severity">{formData.severity}</p>
                </div>
                <div className="ub-internal-badge">
                  <strong>INTERNAL USE ONLY</strong>
                  <span>ITSG – Service Management</span>
                </div>
              </div>

              <div className="ub-two-col">
                <div className="ub-col">
                  <div className="ub-box">
                    <h4 className="ub-box-heading">Problem Statement</h4>
                    <textarea
                      name="problemStatement"
                      rows={3}
                      value={reviewSections.problemStatement}
                      onChange={handleSectionChange}
                    />
                  </div>

                  <div className="ub-box">
                    <h4 className="ub-box-heading">
                      Incident Duration{' '}
                      <span className="subnote">
                        ({formatDurationLabel(formData.durationHours, formData.durationMinutes)})
                      </span>
                    </h4>
                    <div style={{ fontSize: '0.88rem' }}>
                      <div>
                        <strong>Reported Date/Time:</strong>{' '}
                        {formatHumanDateTime(formData.reportedDateTime) || 'N/A'}
                      </div>
                      <div>
                        <strong>Resolved Date/Time:</strong>{' '}
                        {formatHumanDateTime(formData.resolvedDateTime) || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="ub-box">
                    <h4 className="ub-box-heading">Systems/Services Affected</h4>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '8px' }}>
                      {formData.systemsAffected}
                    </div>
                    <h4 className="ub-box-heading">Estimated Amount Affected</h4>
                    <div style={{ fontSize: '0.88rem' }}>
                      {formData.estimatedAmountAffected || 'N/A'}
                    </div>
                  </div>

                  <div className="ub-box grow">
                    <h4 className="ub-box-heading">Root Cause Analysis:</h4>
                    <textarea
                      name="rootCauseAnalysis"
                      rows={7}
                      value={reviewSections.rootCauseAnalysis}
                      onChange={handleSectionChange}
                    />
                  </div>

                  <div className="ub-box">
                    <h4 className="ub-box-dark-heading">Prepared by:</h4>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {formData.preparedBy}
                    </div>
                  </div>
                </div>

                <div className="ub-col">
                  <div className="ub-box">
                    <h4 className="ub-box-heading">Incident Detection</h4>
                    <div style={{ fontSize: '0.9rem' }}>{formData.incidentDetection}</div>
                  </div>

                  <div className="ub-box">
                    <h4 className="ub-box-heading">Immediate Action Taken</h4>
                    <textarea
                      name="immediateAction"
                      rows={4}
                      value={reviewSections.immediateAction}
                      onChange={handleSectionChange}
                    />
                  </div>

                  <div className="ub-box grow">
                    <h4 className="ub-box-heading">Action Plans</h4>
                    <p
                      style={{
                        margin: '0 0 8px',
                        fontSize: '0.75rem',
                        fontStyle: 'italic',
                        color: '#4b5563'
                      }}
                    >
                      Place corrective and preventive actions here including target dates and
                      responsible team, and PBI ticket if available.
                    </p>

                    <h5 className="ub-box-dark-heading">Corrective:</h5>
                    <textarea
                      name="correctiveActions"
                      rows={4}
                      value={reviewSections.correctiveActions}
                      onChange={handleSectionChange}
                      style={{ marginBottom: '10px' }}
                    />

                    <h5 className="ub-box-dark-heading">Preventive:</h5>
                    <textarea
                      name="preventiveActions"
                      rows={4}
                      value={reviewSections.preventiveActions}
                      onChange={handleSectionChange}
                    />
                  </div>

                  <div className="ub-box">
                    <h4 className="ub-box-dark-heading">Reviewed and Approved by:</h4>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {formData.reviewedBy}
                    </div>
                  </div>
                </div>
              </div>

              <div className="ub-sheet-footer">
                <div>
                  <strong>IMPORTANT :</strong>{' '}
                  <em>
                    The details reflected in this document is for UnionBank Use only and shall NOT
                    be shared as an official document /statements to clients.
                  </em>
                  <div style={{ marginTop: '2px', fontWeight: 600 }}>RCA v3.2</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800 }}>
                  <span
                    style={{
                      background: '#ff6b00',
                      color: '#fff',
                      padding: '2px 6px',
                      borderRadius: '4px'
                    }}
                  >
                    UB
                  </span>
                  <span>UnionBank</span>
                </div>
              </div>
              <div className="ub-footer-bar" />
            </div>
          </section>
        )}
      </main>

      <footer className="footer">
        UnionBank ITSG – Service Management • AI-Powered RCA Generator
      </footer>
    </div>
  );
}