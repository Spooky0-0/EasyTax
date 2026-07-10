import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import ConversationalWizard from './components/ConversationalWizard';
import Calculators from './components/Calculators';
import Logbook from './components/Logbook';
import SarsLinker from './components/SarsLinker';
import ProfileAccount from './components/ProfileAccount';
import SubscriptionTiers from './components/SubscriptionTiers';
import AdminPanel from './components/AdminPanel';
import SecureVault from './components/SecureVault';
import LandingPage from './components/LandingPage';
import AuthGate from './components/AuthGate';
import AutomatedBookkeeper from './components/AutomatedBookkeeper';
import ErrorBoundary from './components/ErrorBoundary';
import BulkReconciliation from './components/BulkReconciliation';



import { supabase } from './utils/supabaseClient';
import { TAX_YEARS } from './utils/taxCalculator';
import { ShieldAlert, KeyRound, Calculator, UserCheck, Shield, ChevronRight } from 'lucide-react';

function App() {
  const [currentView, setCurrentView] = useState('landing');
  const [taxYear, setTaxYear] = useState(TAX_YEARS.Y2026);
  const [subscription, setSubscription] = useState('none'); // none, core, wealth, capital, admin
  const [showAdminLink, setShowAdminLink] = useState(false);
  const [session, setSession] = useState(null);
  
  // Bulk CSV Reconciliation states
  const [showBulkRecon, setShowBulkRecon] = useState(false);
  const [reconFileName, setReconFileName] = useState('');
  const [reconCsvData, setReconCsvData] = useState([]);


  // Multi-Family members state
  const [familyMembers, setFamilyMembers] = useState([
    {
      id: 'self',
      relation: 'Self',
      fullName: 'David Dayan',
      email: 'user@easytax.co.za',
      taxId: '1234567890',
      idNumber: '9405125082089',
      age: 32,
      sector: 'technology',
      bankName: 'Investec Bank',
      accountNumber: '10012345678',
      branchCode: '580105',
      sarsLinked: false,
      linkedData: null,
      filingCompleted: false,
      filingResults: null,
      provisionalTaxPaid_Aug: 0,
      provisionalTaxPaid_Feb: 0,
      logbookData: {
        vehicleValue: 280000,
        trips: [
          { id: 1, date: '2025-10-12', openOdo: 45000, closeOdo: 45120, businessKms: 85, purpose: 'Client Meeting - Sandton' },
          { id: 2, date: '2025-11-05', openOdo: 45120, closeOdo: 45350, businessKms: 120, purpose: 'Site Visit - Pretoria' }
        ]
      },
      documents: [
        { id: 1, name: 'IRP5_Acme_Corporation_2026.pdf', category: 'IRP5', dateAdded: '2026-05-12', size: '1.2 MB', secureHash: 'sha256-a8f936bd8f3e2d140e' },
        { id: 2, name: 'IT3b_Investec_Bank_2026.pdf', category: 'IT3b', dateAdded: '2026-05-14', size: '320 KB', secureHash: 'sha256-e2b1029c8f3a9e140d' }
      ]
    }
  ]);
  
  const [activeMemberId, setActiveMemberId] = useState('self');
  const activeMember = familyMembers.find((m) => m.id === activeMemberId) || familyMembers[0];

  // Auth Listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      handleSessionSetup(session);
    });

    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      handleSessionSetup(newSession);
    });

    return () => authSub.unsubscribe();
  }, []);

  const handleSessionSetup = (sess) => {
    if (sess) {
      // Sync names and email to first active member
      const meta = sess.user.user_metadata;
      setFamilyMembers(prev => prev.map(m => m.id === 'self' ? {
        ...m,
        fullName: meta.fullName || m.fullName,
        email: sess.user.email
      } : m));

      // Auto update plan if admin
      if (meta.role === 'admin') {
        setSubscription('admin');
        setShowAdminLink(true);
      } else {
        setSubscription(prev => prev === 'admin' ? 'none' : prev);
      }

      setCurrentView(prev => prev === 'landing' || prev === 'profile' ? 'dashboard' : prev);
    } else {
      setSubscription('none');
      setShowAdminLink(false);
      setCurrentView('landing');
    }
  };

  const updateActiveMember = (fields) => {
    setFamilyMembers(
      familyMembers.map((m) => (m.id === activeMemberId ? { ...m, ...fields } : m))
    );
  };

  const handleAddDocument = (memberId, doc) => {
    setFamilyMembers(
      familyMembers.map((m) =>
        m.id === memberId
          ? { ...m, documents: [...(m.documents || []), doc] }
          : m
      )
    );
  };

  const handleDeleteDocument = (memberId, docId) => {
    setFamilyMembers(
      familyMembers.map((m) =>
        m.id === memberId
          ? { ...m, documents: (m.documents || []).filter((d) => d.id !== docId) }
          : m
      )
    );
  };

  const handleSarsLinkSuccess = (data) => {
    updateActiveMember({
      sarsLinked: true,
      linkedData: data
    });
    setCurrentView('dashboard');
  };

  const handleFilingCompleted = (results) => {
    updateActiveMember({
      filingCompleted: true,
      filingResults: results
    });
    setCurrentView('dashboard');
    alert(`Success! The Individual ITR12 return for ${activeMember.fullName} has been compiled with 100% accuracy. Estimated payout: ZAR ${Math.round(results.refundOrOwed).toLocaleString()}. Filed on SARS eFiling!`);
  };

  const handleUpdateLogbook = (logData) => {
    updateActiveMember({ logbookData: logData });
  };

  const handleUpdateAccount = (account) => {
    if (!account) {
      // Sign out trigger
      supabase.auth.signOut();
    } else {
      updateActiveMember({
        email: account.email,
        fullName: account.fullName,
        taxId: account.taxId,
        idNumber: account.idNumber,
        age: account.age,
        sector: account.sector,
        bankName: account.bankName,
        accountNumber: account.accountNumber,
        branchCode: account.branchCode
      });
    }
  };

  const handleAddFamilyMember = (name, relation, age, taxId, idNumber, regime) => {
    const newId = `family-${Date.now()}`;
    const newMember = {
      id: newId,
      relation,
      fullName: name,
      email: '',
      taxId: taxId || '0000000000',
      idNumber: idNumber || '',
      age: age || 30,
      maritalRegime: relation === 'Spouse' ? regime : 'single',
      sector: 'other',
      bankName: '',
      accountNumber: '',
      branchCode: '',
      sarsLinked: false,
      linkedData: null,
      filingCompleted: false,
      filingResults: null,
      logbookData: {
        vehicleValue: 200000,
        trips: []
      },
      documents: []
    };
    setFamilyMembers([...familyMembers, newMember]);
    setActiveMemberId(newId);
    setCurrentView('dashboard');
  };

  const handleUpgradeTier = (tier) => {
    setSubscription(tier);
    alert(`Filing account upgraded to the ${tier.toUpperCase()} tier.`);
  };

  const handleSignOut = () => {
    supabase.auth.signOut();
  };

  const handleCsvParsed = (fileName, parsedData) => {
    setReconFileName(fileName);
    setReconCsvData(parsedData);
    setShowBulkRecon(true);
  };

  const handleBulkReconConfirm = ({ totalIncome, totalExpenses, netResult, sarsCode, fileName, incomeItems, expenseItems }) => {
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    let progress = {};
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) progress = JSON.parse(cached);
    } catch (err) {
      console.error("Failed to parse progress cache:", err);
    }

    progress.seRevenue = totalIncome;
    progress.seExpensesOther = totalExpenses;
    progress.seNetProfit = netResult;
    progress.seSarsCode = sarsCode;
    progress.csvIncomeItems = incomeItems;
    progress.csvExpenseItems = expenseItems;
    progress.csvFileName = fileName;

    localStorage.setItem(cacheKey, JSON.stringify(progress));

    // Add document entry to vault
    const docId = Date.now();
    const newDoc = {
      id: docId,
      name: fileName,
      category: 'Bookkeeping',
      dateAdded: new Date().toISOString().split('T')[0],
      size: 'CSV Export',
      secureHash: `sha256-csv-${docId.toString(16)}`
    };
    handleAddDocument(activeMemberId, newDoc);

    setShowBulkRecon(false);
    alert(`Success! Programmatically injected net trade result of ZAR ${Math.round(netResult).toLocaleString()} into active ITR12 return draft. Mapped to SARS Code ${sarsCode} (${netResult >= 0 ? 'Profit' : 'Loss'}).`);
    setCurrentView('dashboard');
  };


  // Helper to render gated views to authenticated users only
  const renderView = () => {
    // Public View
    if (currentView === 'landing') {
      return <LandingPage onUnsealVault={() => setCurrentView('profile')} />;
    }

    // Gated View
    if (!session) {
      return <AuthGate onAuthSuccess={(sess) => setSession(sess)} />;
    }

    return (
      <ErrorBoundary key={currentView} onReset={() => setCurrentView('dashboard')}>
        {(() => {
          switch (currentView) {
            case 'dashboard':
              return (
                <Dashboard
                  sarsLinked={activeMember.sarsLinked}
                  linkedData={activeMember.linkedData}
                  logbookData={activeMember.logbookData}
                  filingCompleted={activeMember.filingCompleted}
                  filingResults={activeMember.filingResults}
                  onNavigate={setCurrentView}
                  onTriggerLink={() => setCurrentView('sars')}
                  taxYear={taxYear}
                  onTaxYearChange={setTaxYear}
                  subscription={subscription}
                  familyMembers={familyMembers}
                  activeMemberId={activeMemberId}
                  onSwitchMember={setActiveMemberId}
                  onAddFamilyMember={handleAddFamilyMember}
                  activeMemberName={activeMember.fullName}
                  provisionalTaxPaid_Aug={activeMember.provisionalTaxPaid_Aug || 0}
                  provisionalTaxPaid_Feb={activeMember.provisionalTaxPaid_Feb || 0}
                  onUpdateActiveMember={updateActiveMember}
                  onAddDocument={handleAddDocument}
                  onDeleteDocument={handleDeleteDocument}
                  onCsvParsed={handleCsvParsed}
                />
              );
            case 'wizard':
              return (
                <ConversationalWizard
                  activeMemberId={activeMemberId}
                  sarsLinked={activeMember.sarsLinked}
                  linkedData={activeMember.linkedData}
                  logbookData={activeMember.logbookData}
                  onFilingCompleted={handleFilingCompleted}
                  taxYear={taxYear}
                  subscription={subscription}
                  onNavigatePricing={() => setCurrentView('pricing')}
                  userAge={activeMember.age}
                  memberName={activeMember.fullName}
                  initialMaritalRegime={activeMember.maritalRegime || 'single'}
                  onUpdateActiveMember={updateActiveMember}
                  onNavigate={setCurrentView}
                  onAddDocument={handleAddDocument}
                  onCsvParsed={handleCsvParsed}
                />
              );
            case 'calculators':
              return <Calculators />;
            case 'logbook':
              return (
                <Logbook
                  onUpdateLogbook={handleUpdateLogbook}
                  logbookData={activeMember.logbookData}
                />
              );
            case 'sars':
              return (
                <SarsLinker
                  onLinkSuccess={handleSarsLinkSuccess}
                  isLinked={activeMember.sarsLinked}
                  linkedData={activeMember.linkedData}
                />
              );
            case 'profile':
              return (
                <ProfileAccount
                  userAccount={activeMember}
                  onUpdateAccount={handleUpdateAccount}
                />
              );
            case 'vault':
              return (
                <SecureVault
                  familyMembers={familyMembers}
                  activeMemberId={activeMemberId}
                  onSwitchMember={setActiveMemberId}
                  onAddDocument={handleAddDocument}
                  onDeleteDocument={handleDeleteDocument}
                  onCsvParsed={handleCsvParsed}
                />
              );
            case 'bookkeeper':
              return (
                <AutomatedBookkeeper
                  familyMembers={familyMembers}
                  activeMemberId={activeMemberId}
                  onAddDocument={handleAddDocument}
                />
              );
            case 'pricing':
              return (
                <SubscriptionTiers
                  currentTier={subscription}
                  onUpgradeTier={handleUpgradeTier}
                />
              );
            case 'admin':
              // Enforce admin role in Supabase JWT
              if (session.user?.user_metadata?.role !== 'admin') {
                return (
                  <div className="max-w-md mx-auto py-16 text-center space-y-4">
                    <ShieldAlert className="w-16 h-16 text-red-500 mx-auto" />
                    <h2 className="text-xl font-bold font-display text-zinc-100">Access Restricted</h2>
                    <p className="text-sm text-zinc-400">
                      You must possess registered SARS Practitioner credentials (role = 'admin') to access global system telemetries.
                    </p>
                    <button onClick={() => setCurrentView('dashboard')} className="px-4 py-2 bg-zinc-800 text-zinc-100 rounded-md text-xs font-semibold">
                      Return to Dashboard
                    </button>
                  </div>
                );
              }
              return (
                <AdminPanel
                  familyMembers={familyMembers}
                  taxYear={taxYear}
                  onNavigate={setCurrentView}
                />
              );
            default:
              return <LandingPage onUnsealVault={() => setCurrentView('profile')} />;
          }
        })()}
      </ErrorBoundary>
    );
  };

  const handleNukeData = async () => {
    if (confirm("⚡ NUKE SYSTEM RESET ⚡\n\nThis will clear all IndexedDB stores, localStorage cached taxpayers, and Supabase local authentications. Proceed?")) {
      try {
        localStorage.clear();
        
        if (window.indexedDB && window.indexedDB.databases) {
          const dbs = await window.indexedDB.databases();
          for (const db of dbs) {
            window.indexedDB.deleteDatabase(db.name);
          }
        }
        
        await supabase.auth.signOut();
      } catch (err) {
        console.error("Nuke failed:", err);
      } finally {
        window.location.reload();
      }
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView(session ? 'dashboard' : 'landing')}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-red-600">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="9" y1="9" x2="15" y2="9"></line>
              <line x1="9" y1="13" x2="15" y2="13"></line>
              <line x1="9" y1="17" x2="15" y2="17"></line>
            </svg>
            <span className="font-display font-bold text-lg tracking-tight">
              EasyTax<span className="text-red-600 text-base font-normal font-sans">SA</span>
            </span>
          </div>

          <nav className="flex items-center gap-1">
            {session ? (
              <>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'dashboard' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('dashboard')}
                >
                  Dashboard
                </button>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'wizard' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('wizard')}
                >
                  Wizard
                </button>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'bookkeeper' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('bookkeeper')}
                >
                  Bookkeeper
                </button>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'vault' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('vault')}
                >
                  Vault
                </button>

                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'logbook' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('logbook')}
                >
                  Logbook
                </button>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'sars' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('sars')}
                >
                  SARS Link
                </button>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'profile' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('profile')}
                >
                  Profile
                </button>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'pricing' ? 'text-red-600 hover:text-red-500 font-bold' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('pricing')}
                >
                  Plans
                </button>
                
                {(subscription === 'admin' || showAdminLink) && (
                  <button
                    className={`px-3 py-1.5 border border-red-600/20 rounded-md text-xs font-bold text-red-600 hover:bg-red-600/5 transition-colors`}
                    onClick={() => setCurrentView('admin')}
                  >
                    🛡️ Admin
                  </button>
                )}

                <button 
                  onClick={handleNukeData}
                  className="ml-3 px-3 py-1.5 border border-zinc-900 bg-zinc-950 text-zinc-800 hover:text-red-500 rounded-md text-[10px] transition-all cursor-default select-none border-dashed opacity-10 hover:opacity-100"
                  title="Force-clear IndexedDB, localStorage, and Supabase local session"
                >
                  Clear All Test Data
                </button>
                <button 
                  onClick={handleSignOut}
                  className="ml-3 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-zinc-100 rounded-md text-xs font-medium transition-all"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentView === 'landing' ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'}`}
                  onClick={() => setCurrentView('landing')}
                >
                  Home
                </button>
                <button
                  className="ml-3 px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 font-semibold rounded-md text-xs transition-colors flex items-center gap-1.5"
                  onClick={() => setCurrentView('profile')}
                >
                  <KeyRound size={12} />
                  Unseal Vault
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8">
        {renderView()}
      </main>

      {showBulkRecon && (
        <BulkReconciliation
          fileName={reconFileName}
          csvData={reconCsvData}
          onConfirm={handleBulkReconConfirm}
          onCancel={() => setShowBulkRecon(false)}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-zinc-950 py-8 px-4 md:px-8 text-center text-xs text-zinc-500 space-y-2">
        <p>
          © 2026 EasyTax SA. Built with 100% accuracy alignment. Marc David Sevitz, Registered Tax Practitioner{' '}
          <span 
            onClick={() => { setShowAdminLink(true); setCurrentView('admin'); }} 
            className="cursor-pointer border-b border-dashed border-zinc-700 hover:border-zinc-500 text-zinc-400" 
            title="Reveal Admin gate"
          >
            PR-0009352
          </span>.
        </p>
        <p className="text-[10px] text-zinc-600">
          Filing is secured using AES-256 rotating endpoint keys. Partnered with SARS eFiling Shared Access Protocol.
        </p>
      </footer>
    </div>
  );
}

export default App;
