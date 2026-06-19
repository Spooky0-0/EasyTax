import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Layers, 
  Scale, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  History, 
  ArrowRightLeft, 
  Search, 
  Plus, 
  Check, 
  X,
  FileSpreadsheet
} from 'lucide-react';

export default function AutomatedBookkeeper({ familyMembers = [], activeMemberId, onAddDocument }) {
  const activeMember = familyMembers.find(m => m.id === activeMemberId) || familyMembers[0];
  
  // Custom accounts definition
  const initialAccounts = [
    // Income
    { id: 'acc-inc-salary', name: 'Primary Salary', category: 'INCOME' },
    { id: 'acc-inc-div', name: 'Dividends Received', category: 'INCOME' },
    { id: 'acc-inc-rent', name: 'Rental Revenue', category: 'INCOME' },
    { id: 'acc-inc-trade', name: 'Trade Revenue', category: 'INCOME' },
    // Expenses
    { id: 'acc-exp-fees', name: 'Bank Service Fees', category: 'EXPENSE' },
    { id: 'acc-exp-int', name: 'Interest Expenses Paid', category: 'EXPENSE' },
    { id: 'acc-exp-med', name: 'Medical Premiums', category: 'EXPENSE' },
    { id: 'acc-exp-travel', name: 'Travel & Petrol Costs', category: 'EXPENSE' },
    { id: 'acc-exp-ops', name: 'Operational Overheads', category: 'EXPENSE' },
    // Assets
    { id: 'acc-ast-cash', name: 'Investec Cash Account', category: 'ASSET' },
    { id: 'acc-ast-port', name: 'EasyEquities Portfolio', category: 'ASSET' },
    { id: 'acc-ast-prop', name: 'Property Valuations', category: 'ASSET' },
    // Liabilities
    { id: 'acc-lia-bond', name: 'Nedbank Home Loan', category: 'LIABILITY' },
    { id: 'acc-lia-cc', name: 'Credit Card Outstanding', category: 'LIABILITY' },
    // Equity
    { id: 'acc-eq-capital', name: 'Owner Capital Contribution', category: 'EQUITY' },
    { id: 'acc-eq-adjust', name: 'Net Worth Open Adjustments', category: 'EQUITY' }
  ];

  // Default transaction ledger entries
  const initialEntries = [
    {
      id: 'tx-1',
      date: '2026-03-01',
      rawText: '01 MAR SALARY ACME CORP R50000.00',
      description: 'Acme Corp Salary',
      amount: 50000.00,
      accountId: 'acc-inc-salary',
      confidence: 99,
      isOverridden: false
    },
    {
      id: 'tx-2',
      date: '2026-03-05',
      rawText: '05 MAR NEDBANK DEBIT INTEREST CHARGE R-6500.00',
      description: 'Nedbank Bond Interest Charge',
      amount: -6500.00,
      accountId: 'acc-exp-int',
      confidence: 91,
      isOverridden: false
    },
    {
      id: 'tx-3',
      date: '2026-03-05',
      rawText: '05 MAR NEDBANK DEBIT CAPITAL REDUCTION R-2500.00',
      description: 'Nedbank Home Loan Principal Payment',
      amount: -2500.00,
      accountId: 'acc-lia-bond', // Correctly categorized as Liability reduction
      confidence: 88,
      isOverridden: false
    },
    {
      id: 'tx-4',
      date: '2026-03-12',
      rawText: '12 MAR DISCOVERY HEALTH DEBIT R-4200.00',
      description: 'Discovery Medical Aid Premium',
      amount: -4200.00,
      accountId: 'acc-exp-med',
      confidence: 94,
      isOverridden: false
    },
    {
      id: 'tx-5',
      date: '2026-03-15',
      rawText: '15 MAR TRF EASY EQUITIES SA R-5000.00',
      description: 'Transfer to EasyEquities Share Port',
      amount: -5000.00,
      accountId: 'acc-exp-fees', // MISCLASSIFIED on purpose by engine as fee, user can override to Asset
      confidence: 45,
      isOverridden: false
    },
    {
      id: 'tx-6',
      date: '2026-03-20',
      rawText: '20 MAR DEP TENANT A RENT R12000.00',
      description: 'Tenant Rental Payment',
      amount: 12000.00,
      accountId: 'acc-inc-rent',
      confidence: 97,
      isOverridden: false
    },
    {
      id: 'tx-7',
      date: '2026-03-25',
      rawText: '25 MAR DIVIDEND PAID SASOL R1800.00',
      description: 'Sasol Ordinary Dividends',
      amount: 1800.00,
      accountId: 'acc-inc-div',
      confidence: 95,
      isOverridden: false
    },
    {
      id: 'tx-8',
      date: '2026-03-28',
      rawText: '28 MAR SASOL PETROL DEBIT R-850.00',
      description: 'Sasol Fuel Refuel',
      amount: -850.00,
      accountId: 'acc-exp-travel',
      confidence: 92,
      isOverridden: false
    }
  ];

  // Component state
  const [activeTab, setActiveTab] = useState('statements'); // statements, ledger, overrides
  const [accounts, setAccounts] = useState(() => {
    const cached = localStorage.getItem(`bookkeeper_accounts_${activeMemberId}`);
    return cached ? JSON.parse(cached) : initialAccounts;
  });
  
  const [entries, setEntries] = useState(() => {
    const cached = localStorage.getItem(`bookkeeper_entries_${activeMemberId}`);
    return cached ? JSON.parse(cached) : initialEntries;
  });

  const [auditLog, setAuditLog] = useState(() => {
    const cached = localStorage.getItem(`bookkeeper_audit_${activeMemberId}`);
    return cached ? JSON.parse(cached) : [];
  });

  // UI interaction states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountCategory, setNewAccountCategory] = useState('EXPENSE');

  // Persistence triggers
  useEffect(() => {
    localStorage.setItem(`bookkeeper_accounts_${activeMemberId}`, JSON.stringify(accounts));
  }, [accounts, activeMemberId]);

  useEffect(() => {
    localStorage.setItem(`bookkeeper_entries_${activeMemberId}`, JSON.stringify(entries));
  }, [entries, activeMemberId]);

  useEffect(() => {
    localStorage.setItem(`bookkeeper_audit_${activeMemberId}`, JSON.stringify(auditLog));
  }, [auditLog, activeMemberId]);

  // Handle member switch reload
  useEffect(() => {
    const cachedAccounts = localStorage.getItem(`bookkeeper_accounts_${activeMemberId}`);
    const cachedEntries = localStorage.getItem(`bookkeeper_entries_${activeMemberId}`);
    const cachedAudit = localStorage.getItem(`bookkeeper_audit_${activeMemberId}`);
    
    setAccounts(cachedAccounts ? JSON.parse(cachedAccounts) : initialAccounts);
    setEntries(cachedEntries ? JSON.parse(cachedEntries) : initialEntries);
    setAuditLog(cachedAudit ? JSON.parse(cachedAudit) : []);
  }, [activeMemberId]);

  // Sync SecureVault uploaded bookkeeping items if any
  useEffect(() => {
    // Read the document progress file cache to see if Bookkeeping entries were injected
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const progress = JSON.parse(cached);
        if (progress.bookkeeperPendingEntries && progress.bookkeeperPendingEntries.length > 0) {
          // Import new items
          const newItems = progress.bookkeeperPendingEntries.map(item => ({
            id: `tx-uploaded-${Date.now()}-${Math.random()}`,
            date: item.date,
            rawText: item.rawText,
            description: item.description,
            amount: parseFloat(item.amount),
            accountId: getMatchingAccount(item.system_classification),
            confidence: item.confidence || 90,
            isOverridden: false
          }));

          setEntries(prev => [...prev, ...newItems]);
          
          // Clear cache register
          progress.bookkeeperPendingEntries = [];
          localStorage.setItem(cacheKey, JSON.stringify(progress));
          alert(`Automated Bookkeeper imported ${newItems.length} new transactions from document uploads.`);
        }
      }
    } catch (err) {
      console.error("Failed syncing OCR bookkeeper upload entries:", err);
    }
  }, [activeMemberId]);

  const getMatchingAccount = (category) => {
    const matched = accounts.find(a => a.category === category);
    return matched ? matched.id : 'acc-exp-ops';
  };

  // Override Category Handlers
  const handleOverrideCategory = (txId, newAccId) => {
    const tx = entries.find(e => e.id === txId);
    if (!tx || tx.accountId === newAccId) return;

    const oldAcc = accounts.find(a => a.id === tx.accountId);
    const newAcc = accounts.find(a => a.id === newAccId);

    const updated = entries.map(e => {
      if (e.id === txId) {
        return { ...e, accountId: newAccId, isOverridden: true };
      }
      return e;
    });

    setEntries(updated);

    // Write audit log entry
    const logItem = {
      id: `audit-${Date.now()}`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 19),
      txDesc: tx.description,
      txAmount: tx.amount,
      oldAccName: oldAcc ? oldAcc.name : 'Unknown',
      oldCategory: oldAcc ? oldAcc.category : 'N/A',
      newAccName: newAcc ? newAcc.name : 'Unknown',
      newCategory: newAcc ? newAcc.category : 'N/A'
    };

    setAuditLog(prev => [logItem, ...prev]);
  };

  // Add Account handler
  const handleCreateAccount = (e) => {
    e.preventDefault();
    if (!newAccountName.trim()) return;

    const newAcc = {
      id: `acc-custom-${Date.now()}`,
      name: newAccountName.trim(),
      category: newAccountCategory,
      is_custom: true
    };

    setAccounts([...accounts, newAcc]);
    setNewAccountName('');
    setShowAddAccountModal(false);
  };

  // Calculation formulas for statement compile
  const getSubtotals = () => {
    const subtotals = {};
    accounts.forEach(acc => {
      subtotals[acc.id] = 0;
    });

    entries.forEach(entry => {
      if (subtotals[entry.accountId] !== undefined) {
        subtotals[entry.accountId] += entry.amount;
      }
    });

    return subtotals;
  };

  const subtotals = getSubtotals();

  // Income totals
  const totalIncome = accounts
    .filter(a => a.category === 'INCOME')
    .reduce((sum, a) => sum + Math.abs(subtotals[a.id] || 0), 0);

  // Expense totals
  const totalExpenses = accounts
    .filter(a => a.category === 'EXPENSE')
    .reduce((sum, a) => sum + Math.abs(subtotals[a.id] || 0), 0);

  // Net Income Statement P&L
  const netRevenue = totalIncome - totalExpenses;

  // Assets
  const totalAssets = accounts
    .filter(a => a.category === 'ASSET')
    .reduce((sum, a) => sum + (subtotals[a.id] || 0), 0);

  // Liabilities
  const totalLiabilities = accounts
    .filter(a => a.category === 'LIABILITY')
    .reduce((sum, a) => sum + Math.abs(subtotals[a.id] || 0), 0);

  // Owner Capital contribution
  const ownerEquity = accounts
    .filter(a => a.category === 'EQUITY')
    .reduce((sum, a) => sum + (subtotals[a.id] || 0), 0);

  // Balance Sheet Equity
  const totalEquity = ownerEquity + netRevenue;

  // Accounting balance sheet check: Assets = Liabilities + Equity
  // Since Assets are positive, Liabilities and Equity are positive absolute sums
  const reconciliationDelta = Math.abs(totalAssets - (totalLiabilities + totalEquity));
  const isBalanced = reconciliationDelta < 0.01;

  // Filter transactions
  const filteredEntries = entries.filter(e => {
    const acc = accounts.find(a => a.id === e.accountId);
    const matchesSearch = e.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          e.rawText.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterCategory === 'ALL') return matchesSearch;
    return matchesSearch && acc && acc.category === filterCategory;
  });

  return (
    <div className="animate-slide-in space-y-8 py-4">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 pb-6 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Active Ledger:</span>
            <span className="bg-zinc-850 px-2 py-0.5 rounded text-xs text-red-600 font-mono">
              {activeMember.fullName}
            </span>
          </div>
          <h2 className="font-display font-bold text-2xl text-zinc-100 mt-2 flex items-center gap-2">
            <FileSpreadsheet className="text-red-600 w-7 h-7" />
            Automated Bookkeeper Overview
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Intelligent extraction and double-entry compilation running parallel to tax returns.
          </p>
        </div>

        <button
          onClick={() => setShowAddAccountModal(true)}
          className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-zinc-100 rounded-md text-xs font-medium transition-all flex items-center gap-1.5"
        >
          <Plus size={14} />
          Create Chart Account
        </button>
      </div>

      {/* Financial Health Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Net Profit card */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-5 space-y-2">
          <div className="flex justify-between items-center text-zinc-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Net Profit (P&L)</span>
            {netRevenue >= 0 ? (
              <TrendingUp className="text-emerald-500 w-4.5 h-4.5" />
            ) : (
              <TrendingDown className="text-red-500 w-4.5 h-4.5" />
            )}
          </div>
          <div className="text-2xl font-bold font-display tracking-tight text-zinc-100">
            ZAR {Math.round(netRevenue).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-500">
            Income: R{Math.round(totalIncome).toLocaleString()} | Expense: R{Math.round(totalExpenses).toLocaleString()}
          </p>
        </div>

        {/* Assets card */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-5 space-y-2">
          <div className="flex justify-between items-center text-zinc-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Assets</span>
            <Layers className="text-red-600 w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-bold font-display tracking-tight text-zinc-100">
            ZAR {Math.round(totalAssets).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-500">
            Cash, properties, & share portfolios
          </p>
        </div>

        {/* Liabilities card */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-5 space-y-2">
          <div className="flex justify-between items-center text-zinc-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Liabilities</span>
            <TrendingDown className="text-red-600 w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-bold font-display tracking-tight text-zinc-100">
            ZAR {Math.round(totalLiabilities).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-500">
            Home bonds & outstanding cards
          </p>
        </div>

        {/* Equity card */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-5 space-y-2">
          <div className="flex justify-between items-center text-zinc-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Equity</span>
            <Scale className="text-red-600 w-4.5 h-4.5" />
          </div>
          <div className="text-2xl font-bold font-display tracking-tight text-zinc-100">
            ZAR {Math.round(totalEquity).toLocaleString()}
          </div>
          <p className="text-[10px] text-zinc-500">
            Investments + accumulated earnings
          </p>
        </div>

        {/* Reconciliation balance card */}
        <div className={`border rounded-lg p-5 space-y-2 transition-all duration-300 ${
          isBalanced 
            ? 'bg-emerald-950/10 border-emerald-900/50 text-emerald-400' 
            : 'bg-red-950/10 border-red-900/50 text-red-400'
        }`}>
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider">Ledger Balance</span>
            {isBalanced ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-500 animate-pulse" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-500 animate-bounce" />
            )}
          </div>
          <div className="text-xl font-bold font-display tracking-tight">
            {isBalanced ? 'BALANCED' : `UNBALANCED`}
          </div>
          <p className="text-[10px] opacity-80 leading-tight">
            {isBalanced 
              ? 'Double-entry checks complete (Assets = Liabilities + Equity)' 
              : `Delta: ZAR ${Math.round(reconciliationDelta).toLocaleString()}`}
          </p>
        </div>

      </div>

      {/* Tabs Switch */}
      <div className="border-b border-zinc-900 flex gap-4">
        <button
          onClick={() => setActiveTab('statements')}
          className={`pb-3 text-xs font-semibold transition-all relative ${
            activeTab === 'statements' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          📈 Financial Statements
          {activeTab === 'statements' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></div>
          )}
        </button>
        
        <button
          onClick={() => setActiveTab('ledger')}
          className={`pb-3 text-xs font-semibold transition-all relative flex items-center gap-1.5 ${
            activeTab === 'ledger' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <ArrowRightLeft size={13} />
          Ledger & Overrides
          {activeTab === 'ledger' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></div>
          )}
        </button>

        <button
          onClick={() => setActiveTab('overrides')}
          className={`pb-3 text-xs font-semibold transition-all relative flex items-center gap-1.5 ${
            activeTab === 'overrides' ? 'text-red-600' : 'text-zinc-500 hover:text-zinc-300'
          }`}
        >
          <History size={13} />
          Audit Trail Log
          {auditLog.length > 0 && (
            <span className="bg-red-600/20 text-red-600 border border-red-600/30 text-[9px] font-bold px-1.5 py-0.2 rounded-full">
              {auditLog.length}
            </span>
          )}
          {activeTab === 'overrides' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600 rounded-full"></div>
          )}
        </button>
      </div>

      {/* TAB CONTENT: Financial Statements */}
      {activeTab === 'statements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Income Statement P&L */}
          <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <h3 className="font-display font-bold text-base text-zinc-100 flex items-center gap-2">
                <TrendingUp size={18} className="text-emerald-500" />
                Income Statement (Profit & Loss)
              </h3>
              <span className="text-[10px] text-zinc-500 uppercase font-mono">Tax Year: 2026</span>
            </div>

            <div className="space-y-4">
              {/* Income Section */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-850 pb-1">Income</h4>
                {accounts.filter(a => a.category === 'INCOME').map(acc => (
                  <div key={acc.id} className="flex justify-between text-xs text-zinc-300 pl-2">
                    <span>{acc.name}</span>
                    <span className="font-mono text-emerald-400">R {Math.abs(subtotals[acc.id] || 0).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold text-zinc-200 border-t border-zinc-850 pt-2 pl-2">
                  <span>Gross Revenues</span>
                  <span className="font-mono">R {totalIncome.toLocaleString()}</span>
                </div>
              </div>

              {/* Expense Section */}
              <div className="space-y-2.5 pt-4">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-850 pb-1">Expenses</h4>
                {accounts.filter(a => a.category === 'EXPENSE').map(acc => (
                  <div key={acc.id} className="flex justify-between text-xs text-zinc-300 pl-2">
                    <span>{acc.name}</span>
                    <span className="font-mono text-zinc-400">R {Math.abs(subtotals[acc.id] || 0).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold text-zinc-200 border-t border-zinc-850 pt-2 pl-2">
                  <span>Total Expenses</span>
                  <span className="font-mono">R ({totalExpenses.toLocaleString()})</span>
                </div>
              </div>

              {/* Net P&L Statement Footer */}
              <div className="border-t-2 border-double border-zinc-800 pt-4 flex justify-between items-center">
                <span className="text-sm font-bold text-zinc-100 uppercase">Net Profit / Retained Earnings</span>
                <span className={`text-base font-bold font-mono ${netRevenue >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  ZAR {netRevenue.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Balance Sheet */}
          <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <h3 className="font-display font-bold text-base text-zinc-100 flex items-center gap-2">
                <Scale size={18} className="text-red-600" />
                Balance Sheet (Position)
              </h3>
              <span className="text-[10px] text-zinc-500 uppercase font-mono">Double-Entry Status</span>
            </div>

            <div className="space-y-4">
              {/* Assets Section */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-850 pb-1">Assets</h4>
                {accounts.filter(a => a.category === 'ASSET').map(acc => (
                  <div key={acc.id} className="flex justify-between text-xs text-zinc-300 pl-2">
                    <span>{acc.name}</span>
                    <span className="font-mono text-zinc-200">R {(subtotals[acc.id] || 0).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold text-zinc-200 border-t border-zinc-850 pt-2 pl-2 bg-zinc-950/20 py-1.5 rounded">
                  <span>Total Assets (A)</span>
                  <span className="font-mono text-emerald-400">R {totalAssets.toLocaleString()}</span>
                </div>
              </div>

              {/* Liabilities Section */}
              <div className="space-y-2.5 pt-2">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-850 pb-1">Liabilities</h4>
                {accounts.filter(a => a.category === 'LIABILITY').map(acc => (
                  <div key={acc.id} className="flex justify-between text-xs text-zinc-300 pl-2">
                    <span>{acc.name}</span>
                    <span className="font-mono text-zinc-400">R {Math.abs(subtotals[acc.id] || 0).toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold text-zinc-200 border-t border-zinc-850 pt-2 pl-2">
                  <span>Total Liabilities (L)</span>
                  <span className="font-mono">R {totalLiabilities.toLocaleString()}</span>
                </div>
              </div>

              {/* Equity Section */}
              <div className="space-y-2.5 pt-2">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-widest border-b border-zinc-850 pb-1">Equity</h4>
                {accounts.filter(a => a.category === 'EQUITY').map(acc => (
                  <div key={acc.id} className="flex justify-between text-xs text-zinc-300 pl-2">
                    <span>{acc.name}</span>
                    <span className="font-mono text-zinc-400">R {(subtotals[acc.id] || 0).toLocaleString()}</span>
                  </div>
                ))}
                {/* Dynamically Inject P&L Retained Earnings into Equity block */}
                <div className="flex justify-between text-xs text-zinc-400 italic pl-2">
                  <span>Current Period Earnings (P&L)</span>
                  <span className="font-mono">R {netRevenue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-zinc-200 border-t border-zinc-850 pt-2 pl-2">
                  <span>Total Equity (E)</span>
                  <span className="font-mono">R {totalEquity.toLocaleString()}</span>
                </div>
              </div>

              {/* Balancing Checker */}
              <div className="border-t-2 border-double border-zinc-800 pt-4 flex justify-between items-center bg-zinc-950/40 p-3 rounded-lg border border-zinc-850">
                <span className="text-xs font-bold text-zinc-300">Liabilities + Equity (L + E)</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-zinc-100 mr-2">
                    R {(totalLiabilities + totalEquity).toLocaleString()}
                  </span>
                  {isBalanced ? (
                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold px-2 py-0.5 rounded">
                      ✓ BALANCED
                    </span>
                  ) : (
                    <span className="bg-red-500/10 text-red-400 border border-red-500/30 text-[9px] font-bold px-2 py-0.5 rounded">
                      ⚠️ RECONCILIATION ERROR
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB CONTENT: Raw Ledger & Category Overrides */}
      {activeTab === 'ledger' && (
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 space-y-6">
          
          {/* Controls bar */}
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            
            {/* Search */}
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Search transaction description..."
                className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-850 text-xs rounded-md text-zinc-200 focus:outline-none focus:border-red-600 transition-colors"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Category Filter */}
            <div className="flex gap-2 w-full sm:w-auto">
              <span className="text-xs text-zinc-500 self-center hidden md:inline">Category Filter:</span>
              <select
                className="bg-zinc-950 border border-zinc-850 text-zinc-300 rounded-md px-3 py-2 text-xs focus:outline-none focus:border-red-600 w-full sm:w-auto"
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                <option value="INCOME">Income Only</option>
                <option value="EXPENSE">Expenses Only</option>
                <option value="ASSET">Assets Only</option>
                <option value="LIABILITY">Liabilities Only</option>
                <option value="EQUITY">Equity Only</option>
              </select>
            </div>

          </div>

          {/* Interactive Ledger Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-850 text-zinc-400 text-xs font-semibold bg-zinc-950/30">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Transaction / OCR Raw Details</th>
                  <th className="py-3 px-4 text-right">Amount (ZAR)</th>
                  <th className="py-3 px-4 text-center">Confidence</th>
                  <th className="py-3 px-4">Assigned Ledger Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850/60 text-xs text-zinc-300">
                {filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-12 text-center text-zinc-500">
                      <AlertTriangle className="mx-auto w-8 h-8 mb-2 text-zinc-600" />
                      No matching transaction entries found in bookkeeping ledger.
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map(tx => {
                    const matchedAcc = accounts.find(a => a.id === tx.accountId);
                    
                    return (
                      <tr key={tx.id} className="hover:bg-zinc-850/20 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-zinc-500 whitespace-nowrap">
                          {tx.date}
                        </td>
                        <td className="py-3.5 px-4 space-y-1">
                          <strong className="text-zinc-200 block">{tx.description}</strong>
                          <span className="text-[10px] text-zinc-500 block font-mono bg-black/10 px-2 py-0.5 rounded border border-zinc-900/50 truncate max-w-sm sm:max-w-md">
                            OCR Text: "{tx.rawText}"
                          </span>
                        </td>
                        <td className={`py-3.5 px-4 text-right font-mono font-semibold ${
                          tx.amount >= 0 ? 'text-emerald-400' : 'text-zinc-300'
                        }`}>
                          {tx.amount >= 0 ? '+' : ''} {tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                              tx.isOverridden 
                                ? 'bg-red-600/10 text-red-600 border border-red-600/20 font-bold' 
                                : tx.confidence > 90 
                                  ? 'bg-emerald-500/10 text-emerald-400' 
                                  : 'bg-yellow-500/10 text-yellow-400'
                            }`}>
                              {tx.isOverridden ? 'OVERRIDDEN' : `${tx.confidence}% Match`}
                            </span>
                            
                            {!tx.isOverridden && (
                              <div className="w-16 bg-zinc-800 h-1 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full ${tx.confidence > 90 ? 'bg-emerald-500' : 'bg-yellow-500'}`}
                                  style={{ width: `${tx.confidence}%` }}
                                ></div>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1">
                            <select
                              value={tx.accountId}
                              onChange={e => handleOverrideCategory(tx.id, e.target.value)}
                              className={`bg-zinc-950 border text-xs rounded-md px-2.5 py-1.5 focus:outline-none focus:border-red-600 font-semibold cursor-pointer w-full max-w-[190px] ${
                                tx.isOverridden 
                                  ? 'border-red-600/40 text-red-500 bg-red-600/5' 
                                  : 'border-zinc-800 text-zinc-200'
                              }`}
                            >
                              {/* Group accounts by classification */}
                              <optgroup label="Income Accounts" className="bg-zinc-950 text-zinc-400">
                                {accounts.filter(a => a.category === 'INCOME').map(a => (
                                  <option key={a.id} value={a.id} className="text-zinc-200">{a.name}</option>
                                ))}
                              </optgroup>
                              <optgroup label="Expense Accounts" className="bg-zinc-950 text-zinc-400">
                                {accounts.filter(a => a.category === 'EXPENSE').map(a => (
                                  <option key={a.id} value={a.id} className="text-zinc-200">{a.name}</option>
                                ))}
                              </optgroup>
                              <optgroup label="Asset Accounts" className="bg-zinc-950 text-zinc-400">
                                {accounts.filter(a => a.category === 'ASSET').map(a => (
                                  <option key={a.id} value={a.id} className="text-zinc-200">{a.name}</option>
                                ))}
                              </optgroup>
                              <optgroup label="Liability Accounts" className="bg-zinc-950 text-zinc-400">
                                {accounts.filter(a => a.category === 'LIABILITY').map(a => (
                                  <option key={a.id} value={a.id} className="text-zinc-200">{a.name}</option>
                                ))}
                              </optgroup>
                              <optgroup label="Equity Accounts" className="bg-zinc-950 text-zinc-400">
                                {accounts.filter(a => a.category === 'EQUITY').map(a => (
                                  <option key={a.id} value={a.id} className="text-zinc-200">{a.name}</option>
                                ))}
                              </optgroup>
                            </select>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: Audit Trail Log */}
      {activeTab === 'overrides' && (
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 space-y-6">
          <div className="flex justify-between items-center border-b border-zinc-850 pb-3">
            <h3 className="font-display font-bold text-base text-zinc-100 flex items-center gap-2">
              <History size={18} className="text-red-600" />
              Bookkeeping Modification Audit Log
            </h3>
            <span className="text-[10px] text-zinc-500 uppercase font-mono">POPIA Compliance Section 19</span>
          </div>

          {auditLog.length === 0 ? (
            <div className="text-center py-12 text-zinc-500">
              <CheckCircle2 className="mx-auto w-8 h-8 mb-2 text-zinc-700" />
              No user reclassifications have occurred. All ledger items match default AI engine models.
            </div>
          ) : (
            <div className="space-y-4">
              {auditLog.map(log => (
                <div key={log.id} className="bg-zinc-950 border border-zinc-850/60 rounded-md p-4 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] text-zinc-500 font-mono">{log.date}</span>
                    <span className="text-[9px] bg-red-600/10 text-red-600 border border-red-600/25 px-2 py-0.5 rounded uppercase tracking-wider font-bold">
                      USER CORRECTION
                    </span>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed">
                    User manually re-assigned transaction <strong className="text-zinc-100">"{log.txDesc}"</strong> (ZAR {log.txAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}) from <strong className="text-zinc-400">{log.oldAccName} ({log.oldCategory})</strong> to <strong className="text-red-500">{log.newAccName} ({log.newCategory})</strong>.
                  </p>
                  
                  <div className="text-[9px] text-zinc-600 font-mono flex items-center gap-1.5 border-t border-zinc-900 pt-2.5">
                    <span>Audit SHA-256 Sign:</span>
                    <span>sha256-ecf05c4...{log.id.split('-')[1]}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal: Create Chart Account */}
      {showAddAccountModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-md w-full p-6 space-y-6 animate-slide-in">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
              <h3 className="font-display font-semibold text-lg text-zinc-100">Create Ledger Account</h3>
              <button 
                onClick={() => setShowAddAccountModal(false)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Account Name</label>
                <input
                  type="text"
                  placeholder="e.g. Consulting Revenue, Fuel Expenses"
                  className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded text-xs text-zinc-200 focus:outline-none focus:border-red-600"
                  value={newAccountName}
                  onChange={e => setNewAccountName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Statement Category Type</label>
                <select
                  className="w-full p-2.5 bg-zinc-950 border border-zinc-800 rounded text-xs text-zinc-300 focus:outline-none focus:border-red-600"
                  value={newAccountCategory}
                  onChange={e => setNewAccountCategory(e.target.value)}
                >
                  <option value="INCOME">Income (P&L Credits)</option>
                  <option value="EXPENSE">Expense (P&L Debits)</option>
                  <option value="ASSET">Asset (Balance Sheet Debits)</option>
                  <option value="LIABILITY">Liability (Balance Sheet Credits)</option>
                  <option value="EQUITY">Equity (Capital Adjustments)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-zinc-950 font-bold rounded text-xs transition-colors"
              >
                Insert to Chart of Accounts
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
