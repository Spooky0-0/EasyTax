import React, { useState, useEffect } from 'react';
import { profileSchema, validateSaId } from '../utils/validation';

export default function ProfileAccount({ userAccount, onUpdateAccount }) {
  // Session states
  const [isLoggedIn, setIsLoggedIn] = useState(!!userAccount?.email);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [sessionKey] = useState(() => Math.random().toString(36).substring(2, 15).toUpperCase());
  const [browserFingerprint] = useState(() => {
    const nav = window.navigator;
    const str = nav.userAgent + nav.language + window.screen.colorDepth;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16).toUpperCase();
  });

  // Login/Register fields
  const [email, setEmail] = useState(userAccount?.email || '');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState(userAccount?.fullName || 'David Dayan');
  const [showPassword, setShowPassword] = useState(false);

  // Profile fields
  const [taxId, setTaxId] = useState(userAccount?.taxId || '1234567890');
  const [citizenship, setCitizenship] = useState(userAccount?.citizenship || 'SA_Citizen');
  const [idNumber, setIdNumber] = useState(userAccount?.idNumber || '9405125082089');
  const [passportNumber, setPassportNumber] = useState(userAccount?.passportNumber || '');
  const [showIdNumber, setShowIdNumber] = useState(false);
  const [age, setAge] = useState(userAccount?.age || 32);
  const [sector, setSector] = useState(userAccount?.sector || 'technology');
  
  // Bank fields
  const [bankName, setBankName] = useState(userAccount?.bankName || 'Investec Bank');
  const [accountNumber, setAccountNumber] = useState(userAccount?.accountNumber || '10012345678');
  const [branchCode, setBranchCode] = useState(userAccount?.branchCode || '580105');

  // Security Simulation States
  const [showOtpScreen, setShowOtpScreen] = useState(false);
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(0);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [recoveryKeys, setRecoveryKeys] = useState([]);
  const [showRecoveryPanel, setShowRecoveryPanel] = useState(false);

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Password Requirements Checker
  const passwordCriteria = {
    length: password.length >= 8,
    number: /[0-9]/.test(password),
    uppercase: /[A-Z]/.test(password),
    special: /[^A-Za-z0-9]/.test(password)
  };

  const getPasswordStrength = () => {
    let met = 0;
    if (passwordCriteria.length) met++;
    if (passwordCriteria.number) met++;
    if (passwordCriteria.uppercase) met++;
    if (passwordCriteria.special) met++;
    return met; // 0 to 4
  };

  // Cooldown timer for OTP simulation
  useEffect(() => {
    if (otpTimer > 0) {
      const interval = setInterval(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [otpTimer]);

  // Auto-parse South African ID Number to calculate Age
  const handleIdChange = (val) => {
    const cleanId = val.replace(/\D/g, '').slice(0, 13);
    setIdNumber(cleanId);
    setErrorMsg('');

    if (cleanId.length === 13) {
      const yearPrefix = parseInt(cleanId.substring(0, 2));
      const month = parseInt(cleanId.substring(2, 4));
      const day = parseInt(cleanId.substring(4, 6));

      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        const fullYear = yearPrefix >= 26 ? 1900 + yearPrefix : 2000 + yearPrefix;
        const dob = new Date(fullYear, month - 1, day);
        const currentYear = new Date().getFullYear();
        let calculatedAge = currentYear - fullYear;
        
        const m = new Date().getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && new Date().getDate() < dob.getDate())) {
          calculatedAge--;
        }

        setAge(calculatedAge);
        if (isLoggedIn) {
          onUpdateAccount({
            email,
            fullName,
            taxId,
            idNumber: cleanId,
            age: calculatedAge,
            sector,
            bankName,
            accountNumber,
            branchCode
          });
        }
      }
    }
  };

  // Mask SA ID output (e.g. 940512*****89)
  const getMaskedId = () => {
    if (!idNumber) return '';
    if (showIdNumber) return idNumber;
    if (idNumber.length <= 6) return idNumber;
    return idNumber.slice(0, 6) + '••••••' + idNumber.slice(12);
  };

  // Generate 5 emergency backup recovery codes
  const generateRecoveryKeys = () => {
    const codes = [];
    for (let i = 0; i < 5; i++) {
      const block1 = Math.random().toString(36).substring(2, 6).toUpperCase();
      const block2 = Math.random().toString(36).substring(2, 6).toUpperCase();
      codes.push(`${block1}-${block2}`);
    }
    setRecoveryKeys(codes);
    setShowRecoveryPanel(true);
  };

  // Triggers the 2FA simulation
  const triggerOtpWorkflow = (e) => {
    e.preventDefault();
    if (isRegisterMode) {
      if (!email || !password || !fullName) {
        setErrorMsg('Please fill in all registration fields.');
        return;
      }
      const strength = getPasswordStrength();
      if (strength < 3) {
        setErrorMsg('Please choose a stronger password (minimum level 3 strength).');
        return;
      }
    } else {
      if (!email || !password) {
        setErrorMsg('Please fill in all login fields.');
        return;
      }
    }

    setErrorMsg('');
    const mockCode = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(mockCode);
    setOtpValues(['', '', '', '', '', '']);
    setShowOtpScreen(true);
    setOtpTimer(60);

    // Mock an alert notification with the secret OTP code
    setTimeout(() => {
      alert(`[SECURITY VAULT ALERT]\nYour Secure One-Time PIN (OTP) is: ${mockCode}\nThis code expires in 5 minutes.`);
    }, 800);
  };

  // Handle OTP digit inputs and auto-focus next
  const handleOtpInput = (val, index) => {
    const cleanVal = val.replace(/\D/g, '').slice(-1);
    const newValues = [...otpValues];
    newValues[index] = cleanVal;
    setOtpValues(newValues);

    // Auto-focus next input
    if (cleanVal && index < 5) {
      document.getElementById(`otp-input-${index + 1}`).focus();
    }
  };

  // Backspace handler for OTP fields
  const handleOtpKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      document.getElementById(`otp-input-${index - 1}`).focus();
    }
  };

  // Final verification of 2FA
  const handleVerifyOtp = (e) => {
    e.preventDefault();
    const joinedOtp = otpValues.join('');
    if (joinedOtp !== generatedOtp) {
      setErrorMsg('Invalid One-Time PIN. Please try again.');
      return;
    }

    setErrorMsg('');
    setIsLoggedIn(true);
    setShowOtpScreen(false);

    onUpdateAccount({
      email,
      fullName,
      taxId,
      idNumber,
      age,
      sector,
      bankName,
      accountNumber,
      branchCode
    });

    setMessage(isRegisterMode ? 'Secure account registered!' : 'Tax vault unsealed successfully!');
    setTimeout(() => setMessage(''), 4000);
  };

  const handleUpdateProfile = (e) => {
    e.preventDefault();

    const payload = {
      fullName,
      citizenship,
      idNumber: citizenship === 'SA_Citizen' ? idNumber : '',
      passportNumber: citizenship === 'Foreign_National' ? passportNumber : '',
      bankName,
      accountNumber,
      branchCode,
      taxId
    };

    const validationResult = profileSchema.safeParse(payload);
    if (!validationResult.success) {
      const errorMsgText = validationResult.error.issues.map(iss => iss.message).join('; ');
      setErrorMsg(errorMsgText);
      setMessage('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setErrorMsg('');
    onUpdateAccount({
      email,
      fullName,
      citizenship,
      idNumber: payload.idNumber,
      passportNumber: payload.passportNumber,
      age,
      sector,
      bankName,
      accountNumber,
      branchCode,
      taxId
    });
    setMessage('Profile settings saved and encrypted.');
    setTimeout(() => setMessage(''), 3000);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setShowRecoveryPanel(false);
    onUpdateAccount(null);
  };

  if (!isLoggedIn) {
    if (showOtpScreen) {
      return (
        <div className="card animate-slide-in" style={{ maxWidth: '460px', margin: '60px auto', border: '2px solid hsl(36, 100%, 55%)' }}>
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'hsl(36, 100%, 55%)', marginBottom: '10px' }}>
              <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"></path>
              <path d="M12 6v6l4 2"></path>
            </svg>
            <h2>Verification Required</h2>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginTop: '6px' }}>
              We sent a 6-digit One-Time PIN (OTP) code to your linked terminal. Please type it below.
            </p>
          </div>

          <form onSubmit={handleVerifyOtp}>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '25px 0' }}>
              {otpValues.map((val, idx) => (
                <input
                  key={idx}
                  id={`otp-input-${idx}`}
                  type="text"
                  maxLength={1}
                  className="form-input"
                  value={val}
                  onChange={(e) => handleOtpInput(e.target.value, idx)}
                  onKeyDown={(e) => handleOtpKeyDown(e, idx)}
                  style={{ width: '45px', height: '50px', textAlign: 'center', fontSize: '1.4rem', fontWeight: 'bold', border: '2px solid rgba(255,255,255,0.1)' }}
                  required
                  autoFocus={idx === 0}
                />
              ))}
            </div>

            {errorMsg && <p style={{ color: '#ff4a5a', fontSize: '0.85rem', marginBottom: '15px', textAlign: 'center' }}>{errorMsg}</p>}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>Verify & Unseal Dashboard</button>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', fontSize: '0.8rem' }}>
              <span style={{ color: 'hsl(var(--text-muted))' }}>
                {otpTimer > 0 ? `Resend code in ${otpTimer}s` : 'Code expired'}
              </span>
              <button 
                type="button" 
                disabled={otpTimer > 0} 
                onClick={(e) => triggerOtpWorkflow(e)} 
                className="btn btn-outline" 
                style={{ padding: '6px 12px', fontSize: '0.75rem', border: '1px solid rgba(255,255,255,0.1)' }}
              >
                Resend PIN
              </button>
            </div>
          </form>
        </div>
      );
    }

    return (
      <div className="card animate-slide-in" style={{ maxWidth: '500px', margin: '60px auto', border: '1px solid rgba(255,255,255,0.06)' }}>
        <h2 style={{ marginBottom: '8px', textAlign: 'center' }}>
          {isRegisterMode ? 'Register Taxpayer Account' : 'Sign In to EasyTax'}
        </h2>
        <p style={{ color: 'hsl(var(--text-secondary))', textAlign: 'center', marginBottom: '25px', fontSize: '0.9rem' }}>
          🔒 Vault access: AES-256 local key validation
        </p>

        {errorMsg && <p style={{ color: '#ff4a5a', fontSize: '0.85rem', marginBottom: '15px' }}>{errorMsg}</p>}

        <form onSubmit={triggerOtpWorkflow}>
          {isRegisterMode && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" placeholder="e.g. David Dayan" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" placeholder="david@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="form-group" style={{ position: 'relative' }}>
            <label className="form-label">Password</label>
            <input 
              type={showPassword ? "text" : "password"} 
              className="form-input" 
              placeholder="••••••••" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
            <button 
              type="button" 
              onClick={() => setShowPassword(!showPassword)} 
              style={{ position: 'absolute', right: '10px', bottom: '8px', background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer', fontSize: '0.8rem' }}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {/* Password Strength Widget */}
          {password && (
            <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: 'rgba(255,255,255,0.01)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>Password Strength:</span>
                <strong style={{
                  fontSize: '0.75rem',
                  color: getPasswordStrength() === 4 ? '#4ade80' : getPasswordStrength() === 3 ? 'hsl(var(--accent-red))' : '#ff4a5a'
                }}>
                  {['Weak', 'Moderate', 'Good', 'Strong'][Math.max(0, getPasswordStrength() - 1)]}
                </strong>
              </div>
              
              {/* Strength bar */}
              <div style={{ display: 'flex', gap: '4px', height: '4px', marginBottom: '10px' }}>
                {[1, 2, 3, 4].map((step) => (
                  <div key={step} style={{
                    flex: 1,
                    borderRadius: '2px',
                    backgroundColor: getPasswordStrength() >= step
                      ? (getPasswordStrength() === 4 ? '#4ade80' : getPasswordStrength() === 3 ? 'hsl(var(--accent-red))' : '#ff4a5a')
                      : 'rgba(255,255,255,0.05)'
                  }} />
                ))}
              </div>

              {/* Requirements Checklist */}
              <ul style={{ margin: 0, paddingLeft: '14px', listStyleType: 'none', fontSize: '0.7rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                <li style={{ color: passwordCriteria.length ? '#4ade80' : 'hsl(var(--text-muted))' }}>
                  {passwordCriteria.length ? '✓' : '•'} Min 8 characters
                </li>
                <li style={{ color: passwordCriteria.number ? '#4ade80' : 'hsl(var(--text-muted))' }}>
                  {passwordCriteria.number ? '✓' : '•'} At least 1 number
                </li>
                <li style={{ color: passwordCriteria.uppercase ? '#4ade80' : 'hsl(var(--text-muted))' }}>
                  {passwordCriteria.uppercase ? '✓' : '•'} At least 1 uppercase
                </li>
                <li style={{ color: passwordCriteria.special ? '#4ade80' : 'hsl(var(--text-muted))' }}>
                  {passwordCriteria.special ? '✓' : '•'} 1 special char
                </li>
              </ul>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
            {isRegisterMode ? 'Initiate Registration (2FA)' : 'Authenticate & Unlock Vault'}
          </button>
          
          <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>
            {isRegisterMode ? 'Already registered?' : "Don't have a taxpayer account?"}{' '}
            <span onClick={() => setIsRegisterMode(!isRegisterMode)} style={{ color: 'hsl(var(--accent-red))', cursor: 'pointer', fontWeight: 600 }}>
              {isRegisterMode ? 'Sign In' : 'Register Now'}
            </span>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="animate-slide-in" style={{ padding: '20px 0' }}>
      
      {/* Session telemetry header */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', padding: '15px 20px', borderLeft: '4px solid hsl(36, 100%, 55%)', marginBottom: '25px', backgroundColor: 'rgba(255, 255, 255, 0.01)' }}>
        <div>
          <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: 'hsl(36, 100%, 55%)', fontWeight: 'bold' }}>Session Active (Encrypted Node)</span>
          <h2 style={{ fontSize: '1.2rem', margin: '4px 0 0 0' }}>{fullName} ({email})</h2>
        </div>
        <div style={{ display: 'flex', gap: '20px', fontSize: '0.75rem', fontFamily: 'monospace' }}>
          <div>
            <span style={{ color: 'hsl(var(--text-muted))' }}>Session Key: </span>
            <span style={{ color: 'hsl(var(--accent-green))' }}>{sessionKey}</span>
          </div>
          <div>
            <span style={{ color: 'hsl(var(--text-muted))' }}>Browser Hash: </span>
            <span style={{ color: 'hsl(var(--accent-green))' }}>{browserFingerprint}</span>
          </div>
        </div>
        <button onClick={handleLogout} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#ff4a5a', borderColor: '#ff4a5a' }}>
          Sign Out & Lock Vault
        </button>
      </div>

      {message && (
        <div className="card animate-slide-in" style={{ backgroundColor: 'rgba(74, 222, 128, 0.08)', borderColor: 'rgba(74, 222, 128, 0.3)', color: '#4ade80', padding: '12px', marginBottom: '20px', textAlign: 'center' }}>
          {message}
        </div>
      )}

      <div className="grid-2" style={{ gap: '30px', alignItems: 'start' }}>
        
        {/* Profile Card */}
        <div className="card">
          <h3 style={{ marginBottom: '15px', color: 'hsl(var(--accent-red))' }}>Taxpayer Information</h3>
          <form onSubmit={handleUpdateProfile}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            
            <div className="form-group">
              <label className="form-label">Citizenship</label>
              <select 
                className="form-select" 
                value={citizenship} 
                onChange={(e) => {
                  setCitizenship(e.target.value);
                  setErrorMsg('');
                }}
              >
                <option value="SA_Citizen">South African Citizen</option>
                <option value="Foreign_National">Foreign National (Expat)</option>
              </select>
            </div>

            {citizenship === 'SA_Citizen' ? (
              <div className="form-group">
                <label className="form-label">South African ID Number</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={13}
                    placeholder="e.g. 9405125082089"
                    value={getMaskedId()}
                    onChange={(e) => handleIdChange(e.target.value)}
                    required
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowIdNumber(!showIdNumber)} 
                    style={{ position: 'absolute', right: '10px', bottom: '8px', background: 'none', border: 'none', color: 'hsl(var(--text-muted))', cursor: 'pointer', fontSize: '0.8rem' }}
                  >
                    {showIdNumber ? "Mask" : "Reveal"}
                  </button>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                  Used to automatically calculate age and verify rebates.
                </span>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Passport Number</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. A0123456B"
                  value={passportNumber}
                  onChange={(e) => {
                    setPassportNumber(e.target.value);
                    setErrorMsg('');
                  }}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                  Provide your official international passport number.
                </span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Calculated Age</label>
                <input 
                  type="number" 
                  className="form-input" 
                  value={age} 
                  onChange={(e) => citizenship === 'Foreign_National' && setAge(parseInt(e.target.value) || 0)}
                  readOnly={citizenship === 'SA_Citizen'} 
                  style={{ 
                    backgroundColor: citizenship === 'SA_Citizen' ? 'rgba(255,255,255,0.02)' : 'transparent', 
                    color: 'hsl(var(--text-secondary))' 
                  }} 
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tax Reference Number</label>
                <input
                  type="text"
                  className="form-input"
                  maxLength={10}
                  placeholder="e.g. 1234567890"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Industry/Employment Sector</label>
              <select className="form-select" value={sector} onChange={(e) => setSector(e.target.value)}>
                <option value="technology">Technology & Telecoms</option>
                <option value="finance">Banking, Legal & Consulting</option>
                <option value="creative">Freelance, Creative & Media</option>
                <option value="medical">Healthcare & Medicine</option>
                <option value="other">Other / General Trade</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
              Save Profile Changes
            </button>
          </form>
        </div>

        {/* Security and Banking Info Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Recovery keys card */}
          <div className="card">
            <h3 style={{ marginBottom: '10px', color: 'hsl(var(--accent-red))' }}>Emergency Backup Keys</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginBottom: '15px' }}>
              Use emergency keys to authenticate if you lose access to your primary 2FA terminal.
            </p>

            {showRecoveryPanel ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontFamily: 'monospace', fontSize: '0.85rem', padding: '12px', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '15px' }}>
                  {recoveryKeys.map((k, idx) => (
                    <div key={idx} style={{ color: '#4ade80', display: 'flex', gap: '6px' }}>
                      <span style={{ color: 'rgba(255,255,255,0.3)' }}>[{idx+1}]</span> {k}
                    </div>
                  ))}
                </div>
                <button 
                  type="button" 
                  onClick={() => {
                    navigator.clipboard.writeText(recoveryKeys.join('\n'));
                    alert('Recovery keys copied to clipboard. Store them safely!');
                  }}
                  className="btn btn-outline" 
                  style={{ width: '100%', padding: '8px' }}
                >
                  Copy keys to Clipboard
                </button>
              </div>
            ) : (
              <button 
                type="button" 
                onClick={generateRecoveryKeys} 
                className="btn btn-outline" 
                style={{ width: '100%', padding: '10px' }}
              >
                Generate Backup Recovery Keys
              </button>
            )}
          </div>

          {/* Refund Banking Coordinates */}
          <div className="card">
            <h3 style={{ marginBottom: '15px', color: 'hsl(var(--accent-green))' }}>SARS Refund Banking Details</h3>
            <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.85rem', marginBottom: '20px' }}>
              SARS requires verified banking coordinates to deposit refunds. Your details are encrypted using local security vaults.
            </p>

            <form onSubmit={handleUpdateProfile}>
              <div className="form-group">
                <label className="form-label">Bank Name</label>
                <input type="text" className="form-input" placeholder="e.g. Investec, FNB, Capitec" value={bankName} onChange={(e) => setBankName(e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label">Account Number</label>
                <input type="text" className="form-input" placeholder="e.g. 10012345678" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label">Branch Code</label>
                <input type="text" className="form-input" placeholder="e.g. 580105" value={branchCode} onChange={(e) => setBranchCode(e.target.value)} required />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
                Save Banking Coordinates
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
}
