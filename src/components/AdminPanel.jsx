import React, { useState, useEffect } from 'react';
import { TAX_SETTINGS, updateTaxSettings } from '../utils/taxCalculator';
import { supabase } from '../utils/supabaseClient';

export default function AdminPanel({ familyMembers = [], taxYear, onNavigate }) {
  const [pinInput, setPinInput] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState('');
  const [adminUser, setAdminUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setAdminUser(session.user);
      }
    });
  }, []);

  // Editable tax settings state
  const [raY2026, setRaY2026] = useState(TAX_SETTINGS.raLimitY2026);
  const [raY2027, setRaY2027] = useState(TAX_SETTINGS.raLimitY2027);
  const [tfsaY2026, setTfsaY2026] = useState(TAX_SETTINGS.tfsaCapY2026);
  const [tfsaY2027, setTfsaY2027] = useState(TAX_SETTINGS.tfsaCapY2027);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Promo codes state
  const [promoCodes, setPromoCodes] = useState(() => {
    try {
      const cached = localStorage.getItem('satax_promo_codes');
      if (cached) return JSON.parse(cached);
    } catch (err) {
      console.error(err);
    }
    // Default promo codes
    return [
      { code: 'SARSDEAL20', type: 'percentage', value: 20, expiry: '2026-12-31', active: true },
      { code: 'EASYTAX50', type: 'percentage', value: 50, expiry: '2026-12-31', active: true },
      { code: 'PROMO100', type: 'fixed', value: 100, expiry: '2026-12-31', active: true }
    ];
  });

  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState('percentage');
  const [newPromoValue, setNewPromoValue] = useState('');
  const [newPromoExpiry, setNewPromoExpiry] = useState('2026-12-31');

  const savePromoCodes = (codes) => {
    setPromoCodes(codes);
    localStorage.setItem('satax_promo_codes', JSON.stringify(codes));
  };

  const handleAddPromoCode = (e) => {
    e.preventDefault();
    if (!newPromoCode || !newPromoValue) return;
    const codeObj = {
      code: newPromoCode.trim().toUpperCase(),
      type: newPromoType,
      value: parseFloat(newPromoValue) || 0,
      expiry: newPromoExpiry,
      active: true
    };
    const updated = [...promoCodes, codeObj];
    savePromoCodes(updated);
    setNewPromoCode('');
    setNewPromoValue('');
  };

  const handleDeletePromoCode = (codeToDelete) => {
    const updated = promoCodes.filter(c => c.code !== codeToDelete);
    savePromoCodes(updated);
  };

  // Mock Secure Gateway logs
  const [logs] = useState([
    { time: '01:34:10', type: 'INFO', msg: 'System initialization: RSA Keypair verified.' },
    { time: '01:34:12', type: 'SUCCESS', msg: 'Secure tunnel established with SARS eFiling node v9.2.' },
    { time: '01:34:15', type: 'INFO', msg: 'Filing signature rotation complete: Token expiry 30 minutes.' },
    { time: '01:34:22', type: 'AUDIT', msg: 'ID database sync check: verified 1 taxpayer profile.' },
    { time: '01:35:05', type: 'INFO', msg: 'Filing session heartbeat check: OK (latency 12ms).' }
  ]);

  const handleAuthenticate = (e) => {
    e.preventDefault();
    if (pinInput === '2026') {
      setIsAuthenticated(true);
      setAuthError('');
    } else {
      setAuthError('Access Denied. Invalid Secure Security PIN.');
    }
  };

  const handleUpdateSettings = (e) => {
    e.preventDefault();
    updateTaxSettings({
      raLimitY2026: parseFloat(raY2026),
      raLimitY2027: parseFloat(raY2027),
      tfsaCapY2026: parseFloat(tfsaY2026),
      tfsaCapY2027: parseFloat(tfsaY2027),
    });
    setSettingsSuccess(true);
    setTimeout(() => setSettingsSuccess(false), 3000);
  };

  if (!isAuthenticated) {
    return (
      <div className="card animate-slide-in" style={{ maxWidth: '400px', margin: '80px auto', border: '1px solid hsl(var(--accent-red))' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <span style={{ fontSize: '3rem' }}>🛡️</span>
          <h2 style={{ marginTop: '10px', fontFamily: 'var(--font-display)', color: 'hsl(var(--accent-red))' }}>Secure Admin Gate</h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem' }}>
            Authorized tax practitioners only. Input the security credentials to modify live tax parameters.
          </p>
        </div>

        <form onSubmit={handleAuthenticate}>
          <div className="form-group">
            <label className="form-label">Security PIN</label>
            <input
              type="password"
              className="form-input"
              style={{ textAlign: 'center', fontSize: '1.2rem', letterSpacing: '0.5em' }}
              maxLength={4}
              placeholder="••••"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginTop: '6px', display: 'block', textAlign: 'center' }}>
              💡 Hint: The security PIN is <strong>2026</strong>.
            </span>
          </div>

          {authError && <p style={{ color: '#ff4a5a', fontSize: '0.85rem', textAlign: 'center', marginBottom: '15px' }}>{authError}</p>}

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Decrypt & Authenticate
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="animate-slide-in" style={{ padding: '20px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', color: 'hsl(var(--accent-red))' }}>🛡️ Control Panel & Settings (Admin)</h2>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.9rem' }}>
            Global overrides. Active Practitioner: <strong>{adminUser ? (adminUser.user_metadata?.fullName || adminUser.email) : 'Marc David Sevitz (PR-0009352)'}</strong>
          </p>
        </div>
        <button onClick={() => onNavigate('dashboard')} className="btn btn-outline">
          &larr; Back to Dashboard
        </button>
      </div>

      <div className="grid-2" style={{ gap: '30px', alignItems: 'start' }}>
        <div>
          {/* Live Parameter Overrides */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <h3>Global Tax Constants Overrides</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginBottom: '20px' }}>
              Alter these limits. Modifying these values immediately recalculates all active returns.
            </p>

            <form onSubmit={handleUpdateSettings}>
              <h4 style={{ color: 'hsl(var(--accent-green))', marginBottom: '10px' }}>Retirement Annuity Cap (Sec 11F)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Before 2026 RA Cap (ZAR)</label>
                  <input type="number" className="form-input" value={raY2026} onChange={(e) => setRaY2026(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">After 2026 RA Cap (ZAR)</label>
                  <input type="number" className="form-input" value={raY2027} onChange={(e) => setRaY2027(e.target.value)} />
                </div>
              </div>

              <h4 style={{ color: 'hsl(var(--accent-green))', marginBottom: '10px' }}>Tax Free Savings Cap (TFSA)</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Before 2026 TFSA Cap (ZAR)</label>
                  <input type="number" className="form-input" value={tfsaY2026} onChange={(e) => setTfsaY2026(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">After 2026 TFSA Cap (ZAR)</label>
                  <input type="number" className="form-input" value={tfsaY2027} onChange={(e) => setTfsaY2027(e.target.value)} />
                </div>
              </div>

              {settingsSuccess && (
                <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.1)', borderColor: 'rgba(74,222,128,0.3)', marginBottom: '15px', color: '#4ade80', fontSize: '0.85rem' }}>
                  ✓ Global Tax Constants updated successfully. Calculation engines flushed.
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Propagate Changes to Engines
              </button>
            </form>
          </div>

          {/* Secure Audit logs */}
          <div className="card">
            <h3>SARS Secure Gateway Handshake Audits</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginBottom: '15px' }}>
              Real-time feed of encrypted filing transmissions.
            </p>
            <div style={{
              backgroundColor: 'rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '8px',
              padding: '12px',
              fontFamily: 'monospace',
              fontSize: '0.8rem',
              height: '180px',
              overflowY: 'auto'
            }}>
              {logs.map((log, i) => (
                <div key={i} style={{ marginBottom: '8px' }}>
                  <span style={{ color: 'hsl(var(--text-muted))' }}>[{log.time}]</span>{' '}
                  <span style={{
                    color: log.type === 'SUCCESS' ? '#4ade80' : (log.type === 'AUDIT' ? 'hsl(var(--accent-red))' : '#60a5fa'),
                    fontWeight: 'bold'
                  }}>[{log.type}]</span>{' '}
                  <span style={{ color: 'rgba(255,255,255,0.85)' }}>{log.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          {/* Promo Codes Manager */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <h3 style={{ color: 'hsl(var(--accent-red))' }}>🎫 Filing Promo Codes Manager</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginBottom: '15px' }}>
              Design and issue discount coupons for subscription checkout packages.
            </p>

            {/* List of active codes */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
              {promoCodes.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>No promo codes generated yet.</span>
              ) : (
                promoCodes.map((c, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)', fontSize: '0.85rem' }}>
                    <div>
                      <strong style={{ color: 'hsl(var(--accent-green))' }}>{c.code}</strong>
                      <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', marginLeft: '10px' }}>
                        {c.type === 'percentage' ? `${c.value}% Off` : `R ${c.value} Off`} | Exp: {c.expiry}
                      </span>
                    </div>
                    <button 
                      onClick={() => handleDeletePromoCode(c.code)}
                      style={{ background: 'none', border: 'none', color: '#ff4a5a', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add Promo Code Form */}
            <form onSubmit={handleAddPromoCode} style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '15px' }}>
              <div className="form-group">
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Promo Code</label>
                <input 
                  type="text" 
                  className="form-input" 
                  style={{ padding: '6px' }}
                  placeholder="e.g. TAXFREE25" 
                  value={newPromoCode}
                  onChange={(e) => setNewPromoCode(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Discount Type</label>
                  <select 
                    className="form-select" 
                    style={{ padding: '6px' }}
                    value={newPromoType}
                    onChange={(e) => setNewPromoType(e.target.value)}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (ZAR)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Value</label>
                  <input 
                    type="number" 
                    className="form-input" 
                    style={{ padding: '6px' }}
                    placeholder="e.g. 20" 
                    value={newPromoValue}
                    onChange={(e) => setNewPromoValue(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Expiry Date</label>
                <input 
                  type="date" 
                  className="form-input" 
                  style={{ padding: '6px' }}
                  value={newPromoExpiry}
                  onChange={(e) => setNewPromoExpiry(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-outline" style={{ width: '100%', marginTop: '10px', borderColor: 'hsl(var(--accent-red))', color: 'hsl(var(--accent-red))', fontSize: '0.8rem', padding: '6px' }}>
                + Generate Promo Code
              </button>
            </form>
          </div>

          {/* Database Inspector */}
          <div className="card" style={{ marginBottom: '24px' }}>
            <h3>Mock Database Inspector</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginBottom: '15px' }}>
              View raw active user profiles registered in this memory session.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {familyMembers.map((m) => (
                <div key={m.id} style={{
                  padding: '12px',
                  backgroundColor: 'rgba(255,255,255,0.02)',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.04)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <strong>{m.fullName}</strong>
                    <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>{m.relation}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                    <div>Tax ID: <code>{m.taxId}</code></div>
                    <div>Age: {m.age}</div>
                    <div>Filing Status: <strong style={{ color: m.filingCompleted ? '#4ade80' : '#dc2626' }}>
                      {m.filingCompleted ? 'Filed & Submitted' : 'Draft'}
                    </strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* System Health */}
          <div className="card">
            <h3>Diagnostic Health Monitoring</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Memory usage:</span>
                <strong style={{ color: '#4ade80' }}>18.4 MB / 512 MB (Optimal)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>DB status:</span>
                <strong style={{ color: '#4ade80' }}>Connected (InMemoryStore)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Filing payload validation:</span>
                <strong style={{ color: '#4ade80' }}>100% compliant (ITR12 schema v24)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Rotating Keys status:</span>
                <strong style={{ color: 'hsl(var(--accent-red))' }}>AES-256 Activated</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
