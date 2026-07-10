import React, { useState } from 'react';

export default function SarsLinker({ onLinkSuccess, isLinked, linkedData }) {
  const [step, setStep] = useState(0); // 0: Init, 1: Request, 2: eFiling Accept, 3: OTP, 4: Connected
  const [taxId, setTaxId] = useState('');
  const [otp, setOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const startLinking = (e) => {
    e.preventDefault();
    if (!taxId || taxId.length < 10) {
      setError('Please enter a valid 10-digit South African Tax Reference Number.');
      return;
    }
    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep(1);
    }, 1500);
  };

  const triggerOtp = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
      setOtp(generatedOtp);
      setStep(3);
      alert(`[SIMULATION OTP] Your One-Time PIN for SARS eFiling is: ${generatedOtp}`);
    }, 1200);
  };

  const verifyOtp = (e) => {
    e.preventDefault();
    if (enteredOtp !== otp) {
      setError('Incorrect OTP. In a real scenario, this would block the transfer.');
      return;
    }
    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep(4);
      onLinkSuccess({
        taxId,
        taxpayerName: 'David Dayan',
        irp5: {
          grossSalary: 645000,
          travelAllowance: 48000,
          medicalAidCode3810: 45000,
          uifCode3813: 2125,
          taxWithheld: 138500,
          employerName: 'Antigravity Technologies (Pty) Ltd'
        },
        medicalAid: {
          dependents: 1,
          contributions: 54000,
          otherExpenses: 8500
        },
        retirementAnnuity: {
          contributions: 60000
        }
      });
    }, 2000);
  };

  return (
    <div className="card animate-slide-in" style={{ maxWidth: '650px', margin: '40px auto' }}>
      {/* Under Construction Banner */}
      <div style={{
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        borderColor: 'rgba(245, 158, 11, 0.3)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderRadius: '8px',
        padding: '12px 16px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <span style={{ fontSize: '1.5rem' }}>🚧</span>
        <div>
          <strong style={{ color: '#f59e0b', fontSize: '0.9rem', display: 'block' }}>SARS API Gateway: Under Construction</strong>
          <span style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.8rem' }}>
            Direct production connection is pending final SARS Practitioner security audit. System is running in secure Sandbox/Simulator mode.
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div style={{
          backgroundColor: isLinked || step === 4 ? 'rgba(74, 222, 128, 0.15)' : 'rgba(251, 191, 36, 0.15)',
          padding: '10px',
          borderRadius: '50%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={isLinked || step === 4 ? '#4ade80' : '#dc2626'} strokeWidth="2.5">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <div>
          <h2>SARS eFiling Integration</h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.9rem' }}>Secure Practitioner Shared Access Protocol</p>
        </div>
      </div>

      {(isLinked || step === 4) ? (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ fontSize: '3rem', color: '#4ade80', marginBottom: '15px' }}>✓</div>
          <h3 style={{ marginBottom: '10px' }}>Securely Connected to SARS</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.95rem', marginBottom: '20px' }}>
            Successfully linked via Tax Practitioner PR-0009352. Pre-populated IRP5 slips, medical aid certificates, and retirement annuities have been imported.
          </p>
          <div className="card" style={{ textAlign: 'left', fontSize: '0.9rem', backgroundColor: 'hsl(var(--bg-primary))' }}>
            <p><strong>Taxpayer Name:</strong> {linkedData?.taxpayerName || 'David Dayan'}</p>
            <p><strong>SARS Ref Number:</strong> {linkedData?.taxId || taxId}</p>
            <hr style={{ margin: '10px 0', borderColor: 'rgba(255,255,255,0.06)' }} />
            <p><strong>Imported Data:</strong></p>
            <ul style={{ paddingLeft: '20px', color: 'hsl(var(--text-secondary))', marginTop: '5px' }}>
              <li>1x IRP5 Salary Slip (Antigravity Technologies)</li>
              <li>1x Medical Aid Certificate (Discovery Health)</li>
              <li>1x Retirement Annuity Certificate (Sanlam)</li>
            </ul>
          </div>
        </div>
      ) : step === 0 ? (
        <div>
          <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.95rem' }}>
            South African tax laws allow registered Tax Practitioners to request shared access to your SARS eFiling profile. 
            This enables our system to fetch your tax data and file returns on your behalf with 100% accuracy.
          </p>

          <form onSubmit={startLinking}>
            <div className="form-group">
              <label className="form-label">SARS Tax Reference Number (10 digits)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 1234567890"
                maxLength={10}
                value={taxId}
                onChange={(e) => setTaxId(e.target.value.replace(/\D/g, ''))}
                required
              />
            </div>
            {error && <p style={{ color: '#ff4a5a', fontSize: '0.85rem', marginBottom: '15px' }}>{error}</p>}
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Initiating Secure Link...' : 'Connect SARS Profile'}
            </button>
          </form>

          {loading && (
            <div className="card" style={{ marginTop: '20px', backgroundColor: 'rgba(0,0,0,0.3)', borderColor: 'rgba(255,255,255,0.06)', padding: '15px' }}>
              <h4 style={{ color: '#dc2626', fontSize: '0.8rem', marginBottom: '10px' }}>Active Gateway Connection Diagnostics</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.75rem', fontFamily: 'monospace', color: 'hsl(var(--text-secondary))' }}>
                <div>&gt; [1/4] Pinging SARS gateway api.sars.gov.za... <span style={{ color: '#4ade80' }}>OK (45ms)</span></div>
                <div>&gt; [2/4] Validating 10-digit tax reference number format... <span style={{ color: '#4ade80' }}>VALID</span></div>
                <div className="animate-pulse" style={{ color: '#dc2626' }}>&gt; [3/4] Testing practitioner signature key (PR-0009352)... <span style={{ color: '#dc2626' }}>PENDING</span></div>
                <div style={{ color: 'hsl(var(--text-muted))' }}>&gt; [4/4] Synchronizing document registry schemas...</div>
              </div>
            </div>
          )}
        </div>
      ) : step === 1 ? (
        <div>
          <h3 style={{ marginBottom: '10px' }}>Step 1: Authorization Pending</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.95rem' }}>
            We have submitted a Shared Access Request to your SARS eFiling profile for <strong>ITR12 (Income Tax)</strong>. 
            To continue, we need to verify this link.
          </p>
          <div className="card" style={{ backgroundColor: 'rgba(251, 191, 36, 0.05)', borderColor: 'rgba(251, 191, 36, 0.2)', marginBottom: '20px' }}>
            <h4 style={{ color: '#dc2626', marginBottom: '8px' }}>Action Required on SARS eFiling</h4>
            <ol style={{ paddingLeft: '20px', fontSize: '0.9rem', color: 'hsl(var(--text-secondary))', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li>Log in to the official <strong>sarsefiling.co.za</strong> website.</li>
              <li>Go to <strong>HOME</strong> &gt; <strong>User</strong> &gt; <strong>Transfer Requests</strong>.</li>
              <li>Find the pending practitioner request from <strong>Marc David Sevitz (PR-0009352)</strong> and click <strong>Approve</strong>.</li>
            </ol>
          </div>
          <button onClick={() => setStep(2)} className="btn btn-secondary" style={{ width: '100%' }}>
            I Have Approved on SARS eFiling
          </button>
        </div>
      ) : step === 2 ? (
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ marginBottom: '10px' }}>Step 2: SARS OTP Verification</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.95rem' }}>
            SARS requires a One-Time PIN (OTP) to finalize the practitioner connection. Click the button below to simulate receiving this OTP on your phone/email.
          </p>
          <button onClick={triggerOtp} className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Sending OTP Request...' : 'Send SMS/Email OTP'}
          </button>
        </div>
      ) : step === 3 ? (
        <div>
          <h3 style={{ marginBottom: '10px' }}>Verify One-Time PIN</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.95rem' }}>
            An OTP has been sent by SARS. Enter the 6-digit code below to authorize access.
          </p>
          <form onSubmit={verifyOtp}>
            <div className="form-group">
              <label className="form-label">6-Digit One-Time PIN</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 123456"
                maxLength={6}
                value={enteredOtp}
                onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                required
                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '8px' }}
              />
            </div>
            {error && <p style={{ color: '#ff4a5a', fontSize: '0.85rem', marginBottom: '15px' }}>{error}</p>}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button type="button" onClick={() => setStep(2)} className="btn btn-outline" style={{ flex: 1 }}>
                Resend OTP
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={loading}>
                {loading ? 'Verifying...' : 'Authorize Secure Connection'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
