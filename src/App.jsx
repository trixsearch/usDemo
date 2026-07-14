import { useState, useMemo } from "react";
import { uscisData } from "./data";
import "./App.css";

const fmt = (n) =>
  n === 0 ? "Free" : `$${n.toLocaleString("en-US", { minimumFractionDigits: 0 })}`;

function StepIndicator({ current, total }) {
  return (
    <div className="step-indicator">
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className={`step-dot ${i < current ? "done" : i === current ? "active" : ""}`}>
          <span>{i + 1}</span>
        </div>
      ))}
      <div className="step-line" style={{ width: `${((current) / (total - 1)) * 100}%` }} />
    </div>
  );
}

const STEPS = ["Case Type", "Applicants", "Filing & Services", "Add-ons", "Summary"];

export default function App() {
  const [step, setStep] = useState(0);
  const [selectedCase, setSelectedCase] = useState(null);
  const [dependents, setDependents] = useState(0);
  const [filingMethod, setFilingMethod] = useState(uscisData.filingMethods[0]);
  const [serviceOption, setServiceOption] = useState(uscisData.serviceOptions[0]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedPackage, setSelectedPackage] = useState(uscisData.legalPackages[0]);
  const [waiverChecked, setWaiverChecked] = useState([]);
  const [filterCategory, setFilterCategory] = useState("All");

  const categories = ["All", ...new Set(uscisData.caseTypes.map((c) => c.category))];

  const filteredCases = filterCategory === "All"
    ? uscisData.caseTypes
    : uscisData.caseTypes.filter((c) => c.category === filterCategory);

  const availableServiceOptions = useMemo(() => {
    if (!selectedCase) return [uscisData.serviceOptions[0]];
    return uscisData.serviceOptions.filter(
      (s) => s.fee === 0 || (s.availableFor && s.availableFor.includes(selectedCase.name))
    );
  }, [selectedCase]);

  const breakdown = useMemo(() => {
    if (!selectedCase) return null;
    const { baseFee, dependentRule } = selectedCase;
    const { firstFree, feePerAdditional } = dependentRule;
    const billableDeps = Math.max(0, dependents - firstFree);
    const depFee = billableDeps * feePerAdditional;
    const filingFee = filingMethod.additionalFee;
    const serviceFee = serviceOption.fee;
    const addOnFee = selectedServices.reduce((s, id) => {
      const svc = uscisData.additionalServices.find((a) => a.id === id);
      return s + (svc ? svc.fee : 0);
    }, 0);
    const pkgFee = selectedPackage.fee;
    const subtotal = baseFee + depFee + filingFee + serviceFee + addOnFee + pkgFee;
    const waiverEligible = waiverChecked.length > 0;
    return { baseFee, depFee, filingFee, serviceFee, addOnFee, pkgFee, subtotal, waiverEligible };
  }, [selectedCase, dependents, filingMethod, serviceOption, selectedServices, selectedPackage, waiverChecked]);

  const toggleService = (id) =>
    setSelectedServices((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const toggleWaiver = (id) =>
    setWaiverChecked((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const canNext = () => {
    if (step === 0) return !!selectedCase;
    return true;
  };

  const handleEmailSummary = () => {
    if (!breakdown || !selectedCase) return;
    const addOnNames = selectedServices.map((id) => {
      const s = uscisData.additionalServices.find((a) => a.id === id);
      return s ? s.name : "";
    }).filter(Boolean);

    const body = [
      `USCIS Fee Calculation Summary`,
      `================================`,
      `Case Type: ${selectedCase.name}`,
      `Processing Time: ${selectedCase.processingTime}`,
      `Filing Method: ${filingMethod.name}`,
      `Dependents: ${dependents}`,
      `Processing Speed: ${serviceOption.name}`,
      `Legal Package: ${selectedPackage.name}`,
      `Additional Services: ${addOnNames.length ? addOnNames.join(", ") : "None"}`,
      `Fee Waiver Eligible: ${breakdown.waiverEligible ? "Yes" : "No"}`,
      ``,
      `Fee Breakdown`,
      `--------------`,
      `Base Filing Fee:       $${breakdown.baseFee}`,
      breakdown.depFee > 0    ? `Dependent Fees:        $${breakdown.depFee}` : null,
      breakdown.filingFee > 0 ? `Filing Method Fee:     $${breakdown.filingFee}` : null,
      breakdown.serviceFee > 0 ? `Processing Fee:        $${breakdown.serviceFee}` : null,
      breakdown.addOnFee > 0  ? `Additional Services:   $${breakdown.addOnFee}` : null,
      breakdown.pkgFee > 0    ? `Legal Package:         $${breakdown.pkgFee}` : null,
      ``,
      `ESTIMATED TOTAL:       $${breakdown.subtotal}`,
      ``,
      `* This is an estimate only. Verify current fees at uscis.gov`,
    ].filter((l) => l !== null).join("%0D%0A");

    window.location.href = `mailto:?subject=USCIS%20Fee%20Calculation%20Summary&body=${body}`;
  };

  const reset = () => {
    setStep(0); setSelectedCase(null); setDependents(0);
    setFilingMethod(uscisData.filingMethods[0]);
    setServiceOption(uscisData.serviceOptions[0]);
    setSelectedServices([]); setSelectedPackage(uscisData.legalPackages[0]);
    setWaiverChecked([]); setFilterCategory("All");
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">🏛️</span>
            <div>
              <div className="logo-title">USCIS Fee Calculator</div>
              <div className="logo-sub">Green Card & Immigration Services</div>
            </div>
          </div>
          <div className="header-badge">
            <span className="badge-dot" />
            2025 Fee Schedule
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="hero-tag">Official Fee Estimator</div>
        <h1>Calculate Your Immigration Fees</h1>
        <p>Get an accurate estimate for your USCIS application fees in under 2 minutes. No account required.</p>
        <div className="hero-stats">
          <div className="stat"><strong>9</strong><span>Case Types</span></div>
          <div className="stat-divider" />
          <div className="stat"><strong>100%</strong><span>Accurate</span></div>
          <div className="stat-divider" />
          <div className="stat"><strong>Free</strong><span>To Use</span></div>
        </div>
      </section>

      {/* Calculator */}
      <main className="calculator">
        <div className="calc-header">
          <StepIndicator current={step} total={STEPS.length} />
          <div className="step-labels">
            {STEPS.map((s, i) => (
              <span key={i} className={`step-label ${i === step ? "active" : i < step ? "done" : ""}`}>{s}</span>
            ))}
          </div>
        </div>

        <div className="calc-body">
          {/* Step 0: Case Type */}
          {step === 0 && (
            <div className="step-content">
              <div className="step-title">
                <h2>Select Your Case Type</h2>
                <p>Choose the immigration category that best describes your situation</p>
              </div>
              <div className="filter-bar">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={`filter-btn ${filterCategory === cat ? "active" : ""}`}
                    onClick={() => setFilterCategory(cat)}
                  >{cat}</button>
                ))}
              </div>
              <div className="case-grid">
                {filteredCases.map((c) => (
                  <button
                    key={c.id}
                    className={`case-card ${selectedCase?.id === c.id ? "selected" : ""}`}
                    onClick={() => { setSelectedCase(c); setServiceOption(uscisData.serviceOptions[0]); }}
                  >
                    <div className="case-card-top">
                      <span className="case-icon">{c.icon}</span>
                      <span className={`case-category cat-${c.category.toLowerCase()}`}>{c.category}</span>
                    </div>
                    <div className="case-name">{c.name}</div>
                    <div className="case-desc">{c.description}</div>
                    <div className="case-footer">
                      <div className="case-fee">
                        <span className="fee-label">Base Fee</span>
                        <span className="fee-value">{fmt(c.baseFee)}</span>
                      </div>
                      <div className="case-time">⏱ {c.processingTime}</div>
                    </div>
                    {c.premiumAvailable && <div className="premium-badge">Premium Available</div>}
                    {selectedCase?.id === c.id && <div className="selected-check">✓</div>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Applicants */}
          {step === 1 && selectedCase && (
            <div className="step-content">
              <div className="step-title">
                <h2>Applicant Details</h2>
                <p>Tell us about the number of applicants in your case</p>
              </div>
              <div className="selected-case-banner">
                <span>{selectedCase.icon}</span>
                <div>
                  <strong>{selectedCase.name}</strong>
                  <span>Base fee: {fmt(selectedCase.baseFee)}</span>
                </div>
              </div>
              <div className="form-section">
                <label className="form-label">Number of Dependents (excluding primary applicant)</label>
                <div className="counter-row">
                  <button className="counter-btn" onClick={() => setDependents(Math.max(0, dependents - 1))}>−</button>
                  <span className="counter-val">{dependents}</span>
                  <button className="counter-btn" onClick={() => setDependents(dependents + 1)}>+</button>
                </div>
                {selectedCase.dependentRule.firstFree > 0 && (
                  <div className="info-note">
                    ℹ️ First {selectedCase.dependentRule.firstFree} dependent(s) included at no extra charge.
                    Additional dependents: {fmt(selectedCase.dependentRule.feePerAdditional)} each.
                  </div>
                )}
                {selectedCase.dependentRule.firstFree === 0 && selectedCase.dependentRule.feePerAdditional > 0 && (
                  <div className="info-note">
                    ℹ️ Each dependent: {fmt(selectedCase.dependentRule.feePerAdditional)}
                  </div>
                )}
              </div>
              <div className="form-section">
                <label className="form-label">Fee Waiver Eligibility</label>
                <p className="form-hint">Check all that apply — you may qualify for a fee waiver</p>
                <div className="waiver-list">
                  {uscisData.feeWaiverEligibility.map((w) => (
                    <label key={w.id} className={`waiver-item ${waiverChecked.includes(w.id) ? "checked" : ""}`}>
                      <input type="checkbox" checked={waiverChecked.includes(w.id)} onChange={() => toggleWaiver(w.id)} />
                      <span>{w.name}</span>
                    </label>
                  ))}
                </div>
                {waiverChecked.length > 0 && (
                  <div className="waiver-alert">
                    ⚠️ You may qualify for a fee waiver. Consult an immigration attorney to apply.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Filing & Services */}
          {step === 2 && selectedCase && (
            <div className="step-content">
              <div className="step-title">
                <h2>Filing Method & Processing</h2>
                <p>Choose how you want to file and your processing speed</p>
              </div>
              <div className="form-section">
                <label className="form-label">Filing Method</label>
                <div className="option-cards">
                  {uscisData.filingMethods.map((m) => (
                    <button
                      key={m.id}
                      className={`option-card ${filingMethod.id === m.id ? "selected" : ""}`}
                      onClick={() => setFilingMethod(m)}
                    >
                      <div className="option-name">{m.name}</div>
                      <div className="option-desc">{m.description}</div>
                      <div className="option-fee">{m.additionalFee === 0 ? "No extra fee" : `+${fmt(m.additionalFee)}`}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-section">
                <label className="form-label">Processing Speed</label>
                <div className="option-cards">
                  {availableServiceOptions.map((s) => (
                    <button
                      key={s.id}
                      className={`option-card ${serviceOption.id === s.id ? "selected" : ""}`}
                      onClick={() => setServiceOption(s)}
                    >
                      <div className="option-name">{s.name}</div>
                      <div className="option-desc">{s.description}</div>
                      <div className="option-fee">{s.fee === 0 ? "Included" : `+${fmt(s.fee)}`}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Add-ons */}
          {step === 3 && (
            <div className="step-content">
              <div className="step-title">
                <h2>Additional Services</h2>
                <p>Select any additional services you may need</p>
              </div>
              <div className="form-section">
                <label className="form-label">Optional Services</label>
                <div className="addon-list">
                  {uscisData.additionalServices.map((s) => (
                    <label key={s.id} className={`addon-item ${selectedServices.includes(s.id) ? "checked" : ""}`}>
                      <input type="checkbox" checked={selectedServices.includes(s.id)} onChange={() => toggleService(s.id)} />
                      <div className="addon-info">
                        <span className="addon-name">{s.name}</span>
                        <span className="addon-desc">{s.description}</span>
                      </div>
                      <span className="addon-fee">{fmt(s.fee)}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-section">
                <label className="form-label">Legal Assistance Package</label>
                <div className="pkg-grid">
                  {uscisData.legalPackages.map((p) => (
                    <button
                      key={p.id}
                      className={`pkg-card ${selectedPackage.id === p.id ? "selected" : ""}`}
                      onClick={() => setSelectedPackage(p)}
                    >
                      {p.id === 3 && <div className="pkg-popular">Most Popular</div>}
                      <div className="pkg-name">{p.name}</div>
                      <div className="pkg-desc">{p.description}</div>
                      <div className="pkg-fee">{fmt(p.fee)}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Summary */}
          {step === 4 && breakdown && (
            <div className="step-content">
              <div className="step-title">
                <h2>Fee Summary</h2>
                <p>Your estimated total cost for {selectedCase.name}</p>
              </div>
              <div className="summary-layout">
                <div className="summary-card">
                  <div className="summary-header">
                    <span className="summary-icon">{selectedCase.icon}</span>
                    <div>
                      <div className="summary-case">{selectedCase.name}</div>
                      <div className="summary-time">⏱ Estimated: {selectedCase.processingTime}</div>
                    </div>
                  </div>
                  <div className="breakdown-list">
                    <div className="breakdown-row">
                      <span>Base Filing Fee</span>
                      <span>{fmt(breakdown.baseFee)}</span>
                    </div>
                    {breakdown.depFee > 0 && (
                      <div className="breakdown-row">
                        <span>Dependent Fees ({dependents} dependent{dependents !== 1 ? "s" : ""})</span>
                        <span>{fmt(breakdown.depFee)}</span>
                      </div>
                    )}
                    {breakdown.filingFee > 0 && (
                      <div className="breakdown-row">
                        <span>{filingMethod.name}</span>
                        <span>+{fmt(breakdown.filingFee)}</span>
                      </div>
                    )}
                    {breakdown.serviceFee > 0 && (
                      <div className="breakdown-row">
                        <span>{serviceOption.name}</span>
                        <span>+{fmt(breakdown.serviceFee)}</span>
                      </div>
                    )}
                    {selectedServices.map((id) => {
                      const svc = uscisData.additionalServices.find((a) => a.id === id);
                      return svc ? (
                        <div key={id} className="breakdown-row">
                          <span>{svc.name}</span>
                          <span>+{fmt(svc.fee)}</span>
                        </div>
                      ) : null;
                    })}
                    {breakdown.pkgFee > 0 && (
                      <div className="breakdown-row">
                        <span>{selectedPackage.name}</span>
                        <span>+{fmt(breakdown.pkgFee)}</span>
                      </div>
                    )}
                    <div className="breakdown-total">
                      <span>Estimated Total</span>
                      <span>{fmt(breakdown.subtotal)}</span>
                    </div>
                  </div>
                  {breakdown.waiverEligible && (
                    <div className="waiver-alert">
                      ⚠️ Based on your selections, you may qualify for a fee waiver. Consult an immigration attorney.
                    </div>
                  )}
                </div>
                <div className="summary-side">
                  <div className="disclaimer-card">
                    <div className="disclaimer-title">⚠️ Important Disclaimer</div>
                    <p>This calculator provides estimates only. Actual USCIS fees may vary. Always verify current fees at <strong>uscis.gov</strong> before filing.</p>
                  </div>
                  <div className="next-steps-card">
                    <div className="next-steps-title">📋 Next Steps</div>
                    <ol>
                      <li>Verify fees at uscis.gov</li>
                      <li>Gather required documents</li>
                      <li>Complete your application forms</li>
                      <li>Submit with payment</li>
                    </ol>
                  </div>
                  <button className="btn-email" onClick={handleEmailSummary}>📧 Email Summary</button>
                  <button className="btn-reset" onClick={reset}>Start New Calculation</button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        {step < 4 && (
          <div className="calc-nav">
            <button className="btn-secondary" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
              ← Back
            </button>
            {breakdown && step > 0 && (
              <div className="running-total">
                Running Total: <strong>{fmt(breakdown.subtotal)}</strong>
              </div>
            )}
            <button className="btn-primary" onClick={() => setStep(step + 1)} disabled={!canNext()}>
              {step === 3 ? "View Summary →" : "Continue →"}
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <p>© 2025 USCIS Fee Calculator · For informational purposes only · Not affiliated with USCIS or the U.S. Government</p>
        <p>Always verify fees at <a href="https://www.uscis.gov" target="_blank" rel="noreferrer">uscis.gov</a></p>
      </footer>
    </div>
  );
}
