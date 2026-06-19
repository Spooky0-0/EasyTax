import React, { useState } from 'react';

export default function OcrVerificationOverlay({ docName, docCategory, ocrData, onVerificationComplete, onCancel }) {
  const [verifiedFields, setVerifiedFields] = useState({});
  const [editedValues, setEditedValues] = useState(
    Object.keys(ocrData).reduce((acc, key) => {
      acc[key] = ocrData[key].value;
      return acc;
    }, {})
  );

  const handleVerify = (code) => {
    setVerifiedFields(prev => ({ ...prev, [code]: true }));
  };

  const handleValueChange = (code, val) => {
    // Numeric clearable pattern support
    const numVal = val === '' ? 0 : parseFloat(val);
    setEditedValues(prev => ({ ...prev, [code]: numVal || 0 }));
    setVerifiedFields(prev => ({ ...prev, [code]: false })); // Reset verification on change
  };

  const handleVerifyAll = () => {
    const allVerified = Object.keys(ocrData).reduce((acc, code) => {
      acc[code] = true;
      return acc;
    }, {});
    setVerifiedFields(allVerified);
  };

  const isFullyVerified = Object.keys(ocrData).every(code => verifiedFields[code] === true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFullyVerified) return;
    onVerificationComplete(editedValues);
  };

  // Render high-fidelity mock document preview depending on category
  const renderMockDocument = () => {
    const highlightStyle = (code) => ({
      position: 'absolute',
      backgroundColor: verifiedFields[code] 
        ? 'rgba(34, 197, 94, 0.15)' 
        : 'rgba(251, 191, 36, 0.15)',
      border: verifiedFields[code] 
        ? '2px solid #22c55e' 
        : '2px dashed #dc2626',
      borderRadius: '4px',
      boxShadow: verifiedFields[code] 
        ? '0 0 10px rgba(34, 197, 94, 0.4)' 
        : '0 0 10px rgba(251, 191, 36, 0.4)',
      transition: 'all 0.3s ease',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#000',
      fontWeight: 'bold',
      fontSize: '0.65rem'
    });

    if (docCategory === 'IRP5') {
      return (
        <div style={{ position: 'relative', width: '100%', minHeight: '520px', backgroundColor: '#f8fafc', color: '#1e293b', padding: '24px', fontFamily: 'Courier New, monospace', fontSize: '0.8rem', border: '1px solid #e2e8f0', borderRadius: '6px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px double #000', paddingBottom: '10px', marginBottom: '15px' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 'bold', fontSize: '1rem', color: '#0f172a' }}>SARS IRP5 / IT3(a)</h3>
              <span style={{ fontSize: '0.7rem' }}>EMPLOYEE INCOME TAX CERTIFICATE</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>YEAR: 2026</strong><br />
              <span style={{ fontSize: '0.7rem' }}>ORIGINAL RETURN</span>
            </div>
          </div>

          {/* Employer/Employee Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
            <div>
              <strong>EMPLOYER DETAILS:</strong><br />
              Acme Corporation (Pty) Ltd<br />
              PAYE Ref: 7430192837<br />
              Address: 152 West St, Sandton, 2196
            </div>
            <div>
              <strong>EMPLOYEE DETAILS:</strong><br />
              Name: David Dayan<br />
              ID: 9405125082089<br />
              Tax Ref: 1234567890
            </div>
          </div>

          {/* Table of Income Codes */}
          <div style={{ border: '1px solid #94a3b8', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#fff', marginBottom: '15px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', fontWeight: 'bold', backgroundColor: '#e2e8f0', padding: '6px 10px', borderBottom: '1px solid #94a3b8' }}>
              <span>CODE</span>
              <span>DESCRIPTION</span>
              <span style={{ textAlign: 'right' }}>VALUE (ZAR)</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', position: 'relative' }}>
              <span>3601</span>
              <span>Gross Salary / Income</span>
              <span style={{ textAlign: 'right' }}>R 645,000.00</span>
              {/* Highlight Overlay */}
              <div 
                style={{ ...highlightStyle('3601'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('3601')}
                title="Verify Gross Salary"
              >
                {verifiedFields['3601'] ? '✓ 3601' : 'Verify'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', borderBottom: '1px solid #e2e8f0', position: 'relative' }}>
              <span>3701</span>
              <span>Travel Allowance</span>
              <span style={{ textAlign: 'right' }}>R  48,000.00</span>
              {/* Highlight Overlay */}
              <div 
                style={{ ...highlightStyle('3701'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('3701')}
                title="Verify Travel Allowance"
              >
                {verifiedFields['3701'] ? '✓ 3701' : 'Verify'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', position: 'relative' }}>
              <span>4102</span>
              <span>PAYE Tax Withheld</span>
              <span style={{ textAlign: 'right' }}>R 138,500.00</span>
              {/* Highlight Overlay */}
              <div 
                style={{ ...highlightStyle('4102'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('4102')}
                title="Verify PAYE Withheld"
              >
                {verifiedFields['4102'] ? '✓ 4102' : 'Verify'}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '30px', textAlign: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '10px' }}>
            SARS SECURITY MARK: 0x9F32187CBE4A9023 - GENERATED CLIENT-SIDE
          </div>
        </div>
      );
    }

    if (docCategory === 'MedicalAid') {
      return (
        <div style={{ position: 'relative', width: '100%', minHeight: '520px', backgroundColor: '#f8fafc', color: '#1e293b', padding: '24px', fontFamily: 'Arial, sans-serif', fontSize: '0.8rem', border: '1px solid #e2e8f0', borderRadius: '6px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #0284c7', paddingBottom: '10px', marginBottom: '15px' }}>
            <div>
              <svg width="120" height="24" viewBox="0 0 120 24" fill="none">
                <rect width="12" height="24" rx="2" fill="#0284c7" />
                <rect x="16" width="6" height="24" rx="1" fill="#38bdf8" />
                <text x="28" y="17" fill="#0f172a" fontFamily="var(--font-display)" fontWeight="bold" fontSize="14px">Discovery Health</text>
              </svg>
              <div style={{ fontSize: '0.65rem', color: '#64748b', marginTop: '2px' }}>TAX CERTIFICATE FOR THE YEAR ENDING 28 FEBRUARY 2026</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong style={{ color: '#0284c7' }}>SECTION 6A & 6B</strong><br />
              <span style={{ fontSize: '0.7rem' }}>Medical Scheme Reference: 00928/A</span>
            </div>
          </div>

          {/* Member Info */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '15px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
            <div>
              <strong>MAIN MEMBER:</strong><br />
              David Dayan<br />
              Membership No: 92837482<br />
              Address: 152 West St, Sandton, 2196
            </div>
            <div>
              <strong>DEPENDENTS:</strong><br />
              Count: <strong>1</strong> (Spouse / Dependent)<br />
              Name: Sarah Dayan
            </div>
          </div>

          {/* Contributions list */}
          <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#fff', marginBottom: '20px' }}>
            <div style={{ backgroundColor: '#f1f5f9', padding: '8px 12px', borderBottom: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
              <span>TAX CERTIFICATE DETAILS</span>
              <span>CODE / VALUE</span>
            </div>
            
            <div style={{ padding: '12px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              <div>
                <strong>Total contributions paid for current tax year</strong><br />
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Code 4005 (Reflects March 2025 - Feb 2026)</span>
              </div>
              <span style={{ fontWeight: 'bold', paddingRight: '120px' }}>R 54,000.00</span>
              <div 
                style={{ ...highlightStyle('4005'), right: '10px', top: '10px', width: '100px', height: '26px' }}
                onClick={() => handleVerify('4005')}
              >
                {verifiedFields['4005'] ? '✓ 4005' : 'Verify'}
              </div>
            </div>

            <div style={{ padding: '12px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              <div>
                <strong>Number of registered dependents</strong><br />
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Excluding the main member</span>
              </div>
              <span style={{ fontWeight: 'bold', paddingRight: '120px' }}>1</span>
              <div 
                style={{ ...highlightStyle('dependents'), right: '10px', top: '10px', width: '100px', height: '26px' }}
                onClick={() => handleVerify('dependents')}
              >
                {verifiedFields['dependents'] ? '✓ Deps' : 'Verify'}
              </div>
            </div>

            <div style={{ padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
              <div>
                <strong>Claims not recovered from the medical scheme</strong><br />
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Code 4020 (Qualified out-of-pocket expenses)</span>
              </div>
              <span style={{ fontWeight: 'bold', paddingRight: '120px' }}>R 12,000.00</span>
              <div 
                style={{ ...highlightStyle('4020'), right: '10px', top: '10px', width: '100px', height: '26px' }}
                onClick={() => handleVerify('4020')}
              >
                {verifiedFields['4020'] ? '✓ 4020' : 'Verify'}
              </div>
            </div>
          </div>

          <div style={{ backgroundColor: 'rgba(2, 132, 199, 0.03)', border: '1px solid rgba(2, 132, 199, 0.1)', borderRadius: '6px', padding: '12px', fontSize: '0.75rem', color: '#0369a1' }}>
            ℹ️ Discovery Health verifies that this statement complies with Section 12B of the Income Tax Act. Please keep this certificate safe for your records.
          </div>
        </div>
      );
    }

    if (docCategory === 'MedicalAid_2027') {
      // Keep same category support
      return null;
    }

    if (docCategory === 'Bookkeeping') {
      return (
        <div style={{ position: 'relative', width: '100%', minHeight: '520px', backgroundColor: '#f8fafc', color: '#1e293b', padding: '24px', fontFamily: 'Courier New, monospace', fontSize: '0.8rem', border: '1px solid #e2e8f0', borderRadius: '6px', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px double #000', paddingBottom: '10px', marginBottom: '15px' }}>
            <div>
              <h3 style={{ margin: 0, fontWeight: 'bold', fontSize: '1.1rem', color: '#0f172a' }}>INVESTEC PRIVATE BANK</h3>
              <span style={{ fontSize: '0.7rem' }}>TAX ACCOUNT STATEMENT</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <strong>STATEMENT PERIOD: MAR 2026</strong><br />
              <span style={{ fontSize: '0.7rem' }}>ACCOUNT: 10012345678</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
            <div>
              <strong>CLIENT INFORMATION:</strong><br />
              David Dayan<br />
              Tax Ref: 1234567890
            </div>
            <div>
              <strong>BANK SUMMARY:</strong><br />
              Investec Cash Balance: R 85,400.00<br />
              Home Loan Ref: Nedbank Bond
            </div>
          </div>

          <div style={{ border: '1px solid #94a3b8', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#fff', marginBottom: '15px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', fontWeight: 'bold', backgroundColor: '#e2e8f0', padding: '6px 10px', borderBottom: '1px solid #94a3b8' }}>
              <span>DATE</span>
              <span>DESCRIPTION</span>
              <span style={{ textAlign: 'right' }}>AMOUNT (ZAR)</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', borderBottom: '1px solid #cbd5e1', position: 'relative' }}>
              <span>01 MAR</span>
              <span>Salary Deposit Acme Corp</span>
              <span style={{ textAlign: 'right' }}>R 50,000.00</span>
              <div 
                style={{ ...highlightStyle('salary'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('salary')}
              >
                {verifiedFields['salary'] ? '✓ Salary' : 'Verify'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', borderBottom: '1px solid #cbd5e1', position: 'relative' }}>
              <span>05 MAR</span>
              <span>Nedbank Bond Interest</span>
              <span style={{ textAlign: 'right' }}>-R  6,500.00</span>
              <div 
                style={{ ...highlightStyle('bond_int'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('bond_int')}
              >
                {verifiedFields['bond_int'] ? '✓ Interest' : 'Verify'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', borderBottom: '1px solid #cbd5e1', position: 'relative' }}>
              <span>05 MAR</span>
              <span>Nedbank Bond Principal</span>
              <span style={{ textAlign: 'right' }}>-R  2,500.00</span>
              <div 
                style={{ ...highlightStyle('bond_prin'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('bond_prin')}
              >
                {verifiedFields['bond_prin'] ? '✓ Principal' : 'Verify'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', borderBottom: '1px solid #cbd5e1', position: 'relative' }}>
              <span>12 MAR</span>
              <span>Discovery Health Scheme</span>
              <span style={{ textAlign: 'right' }}>-R  4,200.00</span>
              <div 
                style={{ ...highlightStyle('medical'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('medical')}
              >
                {verifiedFields['medical'] ? '✓ Medical' : 'Verify'}
              </div>
            </div>


            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 120px', padding: '8px 10px', position: 'relative' }}>
              <span>15 MAR</span>
              <span>Trf EasyEquities Portfolio</span>
              <span style={{ textAlign: 'right' }}>-R  5,000.00</span>
              <div 
                style={{ ...highlightStyle('investment'), right: '5px', top: '4px', width: '115px', height: '22px' }}
                onClick={() => handleVerify('investment')}
              >
                {verifiedFields['investment'] ? '✓ Invest' : 'Verify'}
              </div>
            </div>
          </div>

          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '30px', textAlign: 'center', borderTop: '1px dashed #cbd5e1', paddingTop: '10px' }}>
            SECURE AUDIT HASH: 0x8A731F21BE4D7023
          </div>
        </div>
      );
    }


    // Default RA or fallback
    return (
      <div style={{ position: 'relative', width: '100%', minHeight: '520px', backgroundColor: '#f8fafc', color: '#1e293b', padding: '24px', fontFamily: 'Trebuchet MS, sans-serif', fontSize: '0.8rem', border: '1px solid #e2e8f0', borderRadius: '6px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #b45309', paddingBottom: '10px', marginBottom: '15px' }}>
          <div>
            <h3 style={{ margin: 0, color: '#b45309', fontWeight: 'bold' }}>ALLAN GRAY RETIREMENT</h3>
            <span style={{ fontSize: '0.65rem', color: '#64748b' }}>RETIREMENT ANNUITY FUND CERTIFICATE</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong>TAX YEAR: 2026</strong><br />
            <span style={{ fontSize: '0.7rem' }}>S11F COMPLIANCE STATEMENT</span>
          </div>
        </div>

        {/* Member details */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '15px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
          <div>
            <strong>TAXPAYER:</strong><br />
            David Dayan<br />
            Policy Ref: AG-RA-92847291<br />
            Address: 152 West St, Sandton, 2196
          </div>
          <div>
            <strong>FUND DETAILS:</strong><br />
            Allan Gray RA Fund<br />
            SARS FS-No: 18/20/4/109<br />
            Registration: 12/8/37841
          </div>
        </div>

        {/* Contributions table */}
        <div style={{ border: '1px solid #cbd5e1', borderRadius: '4px', overflow: 'hidden', backgroundColor: '#fff', marginBottom: '20px' }}>
          <div style={{ backgroundColor: '#f1f5f9', padding: '8px 12px', borderBottom: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>SARS TAX CODE</span>
            <span>VALUE (ZAR)</span>
          </div>

          <div style={{ padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
            <div>
              <strong>Current year contributions paid</strong><br />
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>SARS Code 4006 (Section 11F retirement deduction pool)</span>
            </div>
            <span style={{ fontWeight: 'bold', paddingRight: '120px', fontSize: '1rem' }}>R 60,000.00</span>
            {/* Highlight Overlay */}
            <div 
              style={{ ...highlightStyle('4006'), right: '10px', top: '12px', width: '100px', height: '28px' }}
              onClick={() => handleVerify('4006')}
              title="Verify RA Contribution"
            >
              {verifiedFields['4006'] ? '✓ 4006' : 'Verify'}
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: 'rgba(180, 83, 9, 0.03)', border: '1px solid rgba(180, 83, 9, 0.1)', borderRadius: '6px', padding: '12px', fontSize: '0.75rem', color: '#9a3412', marginTop: '30px' }}>
          ⚠️ Retirement Annuity contributions are aggregated across all active policies. The maximum deductible limit is R350,000 for Y2026 and R430,000 for Y2027. Carryforward limits are calculated automatically.
        </div>
      </div>
    );
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, width: '100vw', height: '100vh',
      backgroundColor: 'rgba(11, 15, 23, 0.98)',
      zIndex: 9999, display: 'flex', flexDirection: 'column',
      padding: '24px', boxSizing: 'border-box', color: '#f8fafc',
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '15px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#4ade80', boxShadow: '0 0 8px #4ade80' }}></span>
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-red))', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Human-in-the-Loop Terminal</span>
          </div>
          <h2 style={{ margin: '5px 0 0 0', fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 'bold' }}>
            🛡️ POPIA Audit & Verification Terminal
          </h2>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
            Source Document: <strong style={{ color: '#fff' }}>{docName}</strong> (Categorized as {docCategory})
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            type="button" 
            onClick={handleVerifyAll} 
            className="btn btn-outline" 
            style={{ padding: '6px 14px', fontSize: '0.8rem', borderColor: 'rgba(255,255,255,0.2)', color: '#fff' }}
          >
            Verify All
          </button>
          <button 
            type="button" 
            onClick={onCancel} 
            className="btn" 
            style={{ padding: '6px 14px', fontSize: '0.8rem', backgroundColor: 'transparent', border: '1px solid #ef4444', color: '#ef4444' }}
          >
            Cancel Import
          </button>
        </div>
      </div>

      {/* Split Screen Panel */}
      <div style={{ display: 'flex', flex: 1, gap: '24px', overflow: 'hidden' }}>
        
        {/* Left Screen: Mock PDF Layout */}
        <div style={{ flex: 1.2, border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', overflow: 'hidden', display: 'flex', flexDirection: 'column', backgroundColor: '#0f172a', position: 'relative' }}>
          <div style={{ padding: '10px 16px', backgroundColor: '#1e293b', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
            <span>📄 Original Document Preview (Simulated Extract)</span>
            <span style={{ color: 'hsl(var(--accent-red))', fontSize: '0.75rem' }}>Double-click fields to self-verify</span>
          </div>
          <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
            {renderMockDocument()}
          </div>
        </div>

        {/* Right Screen: Interactive Form validation */}
        <div className="card" style={{ flex: 0.8, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', margin: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.06)', backdropFilter: 'blur(10px)', padding: '24px' }}>
          
          <div style={{ overflowY: 'auto', flex: 1, paddingRight: '5px' }}>
            <h4 style={{ margin: '0 0 15px 0', color: 'hsl(var(--accent-green))', fontSize: '0.95rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px' }}>
              Extracted SARS Codes & Fields
            </h4>
            
            <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))', marginBottom: '20px', lineHeight: '1.4' }}>
              The OCR pipeline identified the following parameters. Please compare them with the document preview on the left and check them off.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {Object.keys(ocrData).map(code => {
                const item = ocrData[code];
                const isVerified = verifiedFields[code] === true;
                return (
                  <div 
                    key={code} 
                    style={{
                      padding: '12px 16px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255,255,255,0.02)',
                      border: `1px solid ${isVerified ? 'rgba(34, 197, 94, 0.3)' : 'rgba(255,255,255,0.06)'}`,
                      boxShadow: isVerified ? '0 0 10px rgba(34, 197, 94, 0.05)' : 'none',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'hsl(var(--accent-red))' }}>
                        {item.label}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: item.confidence > 90 ? '#4ade80' : '#dc2626', backgroundColor: 'rgba(0,0,0,0.2)', padding: '2px 6px', borderRadius: '4px' }}>
                        Confidence: {item.confidence}%
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.8rem', color: 'rgba(255,255,255,0.4)' }}>
                          R
                        </span>
                        <input
                          type={code === 'dependents' ? 'number' : 'text'}
                          className="form-input"
                          style={{
                            width: '100%',
                            padding: '6px 10px 6px 25px',
                            fontSize: '0.85rem',
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            borderColor: isVerified ? 'rgba(34, 197, 94, 0.5)' : 'rgba(255,255,255,0.1)'
                          }}
                          value={editedValues[code] === 0 ? '' : editedValues[code]}
                          onChange={(e) => handleValueChange(code, e.target.value)}
                          placeholder="0.00"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleVerify(code)}
                        className="btn"
                        style={{
                          padding: '6px 14px',
                          fontSize: '0.78rem',
                          minWidth: '100px',
                          backgroundColor: isVerified ? '#22c55e' : 'transparent',
                          color: isVerified ? '#000' : '#fff',
                          border: `1px solid ${isVerified ? '#22c55e' : 'rgba(255,255,255,0.2)'}`,
                          fontWeight: isVerified ? 700 : 'normal'
                        }}
                      >
                        {isVerified ? '✓ Verified' : 'Verify'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </form>
          </div>

          {/* Action Footer */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '15px', marginTop: '15px' }}>
            <button
              onClick={handleSubmit}
              className="btn btn-primary"
              style={{
                width: '100%',
                backgroundColor: isFullyVerified ? 'hsl(var(--accent-green))' : 'rgba(255,255,255,0.04)',
                color: isFullyVerified ? '#fff' : 'rgba(255,255,255,0.2)',
                border: isFullyVerified ? '1px solid hsl(var(--accent-green))' : '1px solid rgba(255,255,255,0.04)',
                cursor: isFullyVerified ? 'pointer' : 'not-allowed',
                fontWeight: 'bold',
                padding: '10px',
                fontSize: '0.9rem'
              }}
              disabled={!isFullyVerified}
            >
              Inject Verified Metrics to Engine
            </button>
            
            <p style={{ fontSize: '0.7rem', color: 'hsl(var(--text-muted))', textAlign: 'center', marginTop: '10px', lineHeight: '1.4' }}>
              🛡️ POPIA Section 11 Notice: By injecting these audited fields, you confirm that you have visually verified them against the source document.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
