import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Check, 
  X, 
  AlertCircle, 
  TrendingUp, 
  TrendingDown, 
  Scale, 
  ChevronRight,
  Info,
  Sliders,
  AlertTriangle
} from 'lucide-react';
import { csvRowSchema } from '../utils/validation';

export default function BulkReconciliation({ fileName, csvData = [], onConfirm, onCancel }) {
  const [groups, setGroups] = useState([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [invalidRows, setInvalidRows] = useState([]);
  const [showInvalidSection, setShowInvalidSection] = useState(false);

  // Column Mapping Step States
  const [isMapping, setIsMapping] = useState(true);
  const [dateColIdx, setDateColIdx] = useState(0);
  const [descColIdx, setDescColIdx] = useState(1);
  const [amtColIdx, setAmtColIdx] = useState(2);
  const [useSplitDebitCredit, setUseSplitDebitCredit] = useState(false);
  const [debitColIdx, setDebitColIdx] = useState(-1);
  const [creditColIdx, setCreditColIdx] = useState(-1);
  const [mappingConfidence, setMappingConfidence] = useState(0);
  const [showConfirmMapping, setShowConfirmMapping] = useState(false);

  // Sniff standard bank columns on load
  useEffect(() => {
    if (!csvData || csvData.length === 0) return;

    let dateIdx = 0;
    let descIdx = 1;
    let amtIdx = 2;
    let debitIdx = -1;
    let creditIdx = -1;
    let hasDebitCredit = false;

    let dateMatched = false;
    let descMatched = false;
    let amtMatched = false;

    // Scan first 5 rows to locate headers
    for (let r = 0; r < Math.min(5, csvData.length); r++) {
      const row = csvData[r].map(c => String(c).toLowerCase().trim());
      
      const hasDate = row.some(c => c.includes('date') || c.includes('txn date') || c.includes('transaction date'));
      const hasDesc = row.some(c => c.includes('desc') || c.includes('narrative') || c.includes('details') || c.includes('particulars'));
      const hasAmt = row.some(c => c.includes('amount') || c.includes('value') || c.includes('balance'));
      const hasDebit = row.some(c => c.includes('debit') || c.includes('paid out') || c.includes('withdrawal'));
      const hasCredit = row.some(c => c.includes('credit') || c.includes('paid in') || c.includes('deposit'));

      if (hasDate || hasDesc || hasAmt || (hasDebit && hasCredit)) {
        row.forEach((col, idx) => {
          if (col.includes('date')) { dateIdx = idx; dateMatched = true; }
          if (col.includes('desc') || col.includes('narrative') || col.includes('details') || col.includes('particulars')) { descIdx = idx; descMatched = true; }
          if (col.includes('amount') || col.includes('value')) { amtIdx = idx; amtMatched = true; }
          if (col.includes('debit') || col.includes('paid out') || col.includes('withdrawal')) { debitIdx = idx; }
          if (col.includes('credit') || col.includes('paid in') || col.includes('deposit')) { creditIdx = idx; }
        });

        if (debitIdx !== -1 && creditIdx !== -1) {
          hasDebitCredit = true;
          amtMatched = true;
        }
        break;
      }
    }

    setDateColIdx(dateIdx);
    setDescColIdx(descIdx);
    setAmtColIdx(amtIdx);
    setUseSplitDebitCredit(hasDebitCredit);
    if (debitIdx !== -1) setDebitColIdx(debitIdx);
    if (creditIdx !== -1) setCreditColIdx(creditIdx);

    let confidence = 0;
    if (dateMatched) confidence += 34;
    if (descMatched) confidence += 33;
    if (amtMatched) confidence += 33;

    setMappingConfidence(confidence);
    if (confidence > 90) {
      setShowConfirmMapping(true);
    }
  }, [csvData]);

  // Recalculate P&L sums whenever groups change
  useEffect(() => {
    let inc = 0;
    let exp = 0;
    groups.forEach(g => {
      if (g.category === 'INCOME') {
        inc += g.totalAmount;
      } else if (g.category === 'EXPENSE') {
        exp += Math.abs(g.totalAmount);
      }
    });
    setTotalIncome(inc);
    setTotalExpenses(exp);
  }, [groups]);

  const parseNumericString = (str) => {
    if (str === undefined || str === null) return 0;
    let s = String(str).trim();
    if (!s) return 0;
    
    // Check for trailing minus signs (e.g. "1200.00-")
    let isNegative = false;
    if (s.endsWith('-')) {
      isNegative = true;
      s = s.substring(0, s.length - 1);
    }

    // Strip currency symbols and formatting commas
    s = s.replace(/[R$\s,]/g, '');
    let val = parseFloat(s);
    
    if (isNaN(val)) return 0;
    return isNegative ? -val : val;
  };

  // Run validation and process transaction groupings
  const handleApplyMapping = () => {
    const transactions = [];
    const invalidRowsList = [];

    for (let i = 0; i < csvData.length; i++) {
      const row = csvData[i];
      if (!row || (row.length === 1 && !row[0])) continue; // Skip blank lines

      // Skip header row if it contains labels
      const colA = String(row[dateColIdx]).toLowerCase();
      const colB = String(row[descColIdx]).toLowerCase();
      if (colA.includes('date') || colB.includes('detail') || colB.includes('desc') || colA.includes('txn')) {
        continue;
      }

      const dateVal = row[dateColIdx] ? String(row[dateColIdx]).trim() : '';
      const descVal = row[descColIdx] ? String(row[descColIdx]).trim() : '';
      
      let amountVal = '';

      if (useSplitDebitCredit && debitColIdx !== -1 && creditColIdx !== -1) {
        const debVal = parseNumericString(row[debitColIdx]);
        const credVal = parseNumericString(row[creditColIdx]);
        amountVal = credVal - debVal;
      } else {
        amountVal = row[amtColIdx] !== undefined ? String(row[amtColIdx]).trim() : '';
      }

      // Validate row via Zod
      const parseResult = csvRowSchema.safeParse({
        date: dateVal,
        description: descVal,
        amount: amountVal
      });

      if (parseResult.success) {
        if (parseResult.data.amount !== 0) {
          transactions.push({
            id: `tx-csv-${i}-${Date.now()}`,
            date: parseResult.data.date,
            description: parseResult.data.description,
            amount: parseResult.data.amount
          });
        }
      } else {
        invalidRowsList.push({
          rowNum: i + 1,
          date: dateVal || '[Empty]',
          description: descVal || '[Empty]',
          amount: String(amountVal) || '[Empty]',
          error: parseResult.error.issues.map(iss => iss.message).join(', ')
        });
      }
    }

    setInvalidRows(invalidRowsList);

    // Grouping cleaner helper
    const cleanDescription = (desc) => {
      if (!desc) return 'UNCLASSIFIED';
      let cleaned = desc.toUpperCase();
      
      cleaned = cleaned.replace(/\b\d{1,2}[/-]\d{1,2}([/-]\d{2,4})?\b/g, '');
      cleaned = cleaned.replace(/[^A-Z\s]/g, '');
      cleaned = cleaned.replace(/\s+/g, ' ').trim();
      
      const words = cleaned.split(' ');
      if (words.length > 2) {
        return words.slice(0, 2).join(' ');
      }
      return cleaned || 'UNCLASSIFIED';
    };

    // Grouping aggregator
    const groupsMap = {};
    transactions.forEach(tx => {
      const groupKey = cleanDescription(tx.description);
      if (!groupsMap[groupKey]) {
        groupsMap[groupKey] = {
          key: groupKey,
          description: tx.description,
          originalDetails: new Set(),
          transactions: [],
          totalAmount: 0,
          frequency: 0,
          category: 'PERSONAL',
          confidence: 'LOW'
        };
      }
      groupsMap[groupKey].transactions.push(tx);
      groupsMap[groupKey].originalDetails.add(tx.description);
      groupsMap[groupKey].totalAmount += tx.amount;
      groupsMap[groupKey].frequency += 1;
    });

    const finalGroups = Object.values(groupsMap).map(g => {
      const k = g.key.toLowerCase();
      let suggestedCat = 'PERSONAL';
      let confidence = 'LOW';
      
      if (k.includes('salary') || k.includes('dep') || k.includes('rental') || k.includes('dividend') || k.includes('refund')) {
        suggestedCat = 'INCOME';
        confidence = 'HIGH';
      } else if (k.includes('uber') || k.includes('checkers') || k.includes('sasol') || k.includes('petrol') || k.includes('fee') || k.includes('internet') || k.includes('office') || k.includes('telecom')) {
        suggestedCat = 'EXPENSE';
        confidence = 'HIGH';
      }

      return {
        ...g,
        originalDetails: Array.from(g.originalDetails),
        category: suggestedCat,
        confidence
      };
    });

    setGroups(finalGroups);
    setIsMapping(false);
  };

  const handleCategoryChange = (groupKey, newCategory) => {
    setGroups(prev => prev.map(g => g.key === groupKey ? { ...g, category: newCategory } : g));
  };

  const handleVerifyAllExpenses = () => {
    setGroups(prev => prev.map(g => g.totalAmount < 0 ? { ...g, category: 'EXPENSE' } : g));
  };

  const netResult = totalIncome - totalExpenses;
  const isProfit = netResult >= 0;
  const sarsCode = isProfit ? '4222' : '4223';

  const handleConfirmAndInject = () => {
    const incomeItems = [];
    const expenseItems = [];

    groups.forEach(g => {
      g.transactions.forEach(t => {
        if (g.category === 'INCOME') {
          incomeItems.push({
            date: t.date,
            description: t.description,
            amount: t.amount
          });
        } else if (g.category === 'EXPENSE') {
          expenseItems.push({
            date: t.date,
            description: t.description,
            amount: Math.abs(t.amount)
          });
        }
      });
    });

    onConfirm({
      fileName,
      totalIncome,
      totalExpenses,
      netResult,
      sarsCode,
      incomeItems,
      expenseItems
    });
  };

  // Renders the first 3 rows as a mapping helper
  const renderPreviewRows = () => {
    if (!csvData || csvData.length === 0) return null;
    return csvData.slice(0, 3).map((row, rIdx) => (
      <tr key={rIdx} className="border-b border-zinc-850 hover:bg-zinc-900/50">
        <td className="py-2 px-3 text-zinc-500 font-mono text-[10px]">Row {rIdx + 1}</td>
        {row.map((val, cIdx) => (
          <td 
            key={cIdx} 
            className={`py-2 px-3 text-[11px] font-mono ${
              cIdx === dateColIdx ? 'text-blue-400 bg-blue-950/15' :
              cIdx === descColIdx ? 'text-purple-400 bg-purple-950/15' :
              (useSplitDebitCredit ? (cIdx === debitColIdx || cIdx === creditColIdx) : cIdx === amtColIdx) ? 'text-emerald-400 bg-emerald-950/15' :
              'text-zinc-400'
            }`}
          >
            {String(val || '[Empty]')}
          </td>
        ))}
      </tr>
    ));
  };

  if (isMapping && showConfirmMapping && mappingConfidence > 90) {
    return (
      <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[9999] flex items-center justify-center p-4 font-sans text-zinc-100 animate-slide-in">
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-2xl w-full p-6 space-y-6 flex flex-col max-h-[90vh]">
          
          <div className="border-b border-zinc-800 pb-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Heuristic Auto-Mapper</span>
              </div>
              <h3 className="font-display font-bold text-lg text-zinc-200 mt-1">Confirm Auto-Detected Mapping</h3>
            </div>
            <button onClick={onCancel} className="text-zinc-400 hover:text-zinc-200"><X size={18} /></button>
          </div>

          <div className="flex justify-between items-center p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-md text-xs text-zinc-350">
            <div>
              <p>We detected columns for <strong>Date, Description, and Amount</strong> with high confidence!</p>
              <p className="text-[10px] text-zinc-500 mt-0.5">Please confirm if the data matches the preview layout below.</p>
            </div>
            <span className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold px-2.5 py-1 rounded">
              Confidence: {mappingConfidence}%
            </span>
          </div>

          <div className="bg-zinc-950/40 border border-zinc-850 p-4 rounded-md space-y-3 text-xs leading-normal">
            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Detected Mappings</h4>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">📅 Date Column</span>
                <strong className="text-zinc-200">Column {String.fromCharCode(65 + dateColIdx)}</strong>
                <span className="text-[10px] text-zinc-500 block">Header: {String(csvData[0]?.[dateColIdx] || 'None')}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">📝 Description</span>
                <strong className="text-zinc-200">Column {String.fromCharCode(65 + descColIdx)}</strong>
                <span className="text-[10px] text-zinc-500 block">Header: {String(csvData[0]?.[descColIdx] || 'None')}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px] uppercase">💵 Amount Column</span>
                <strong className="text-zinc-200">
                  {useSplitDebitCredit 
                    ? `Debit: ${String.fromCharCode(65 + debitColIdx)}, Credit: ${String.fromCharCode(65 + creditColIdx)}` 
                    : `Column ${String.fromCharCode(65 + amtColIdx)}`}
                </strong>
                <span className="text-[10px] text-zinc-500 block">
                  Header: {useSplitDebitCredit ? 'Split' : String(csvData[0]?.[amtColIdx] || 'None')}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Ingestion Sample Preview</h4>
            <div className="overflow-hidden border border-zinc-850 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-zinc-950/70 border-b border-zinc-850 text-[10px] uppercase font-bold text-zinc-500">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Description</th>
                    <th className="py-2 px-3 text-right">Amount (ZAR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850 bg-zinc-950/10">
                  {csvData.slice(1, 4).map((row, idx) => {
                    const dateVal = row[dateColIdx] ? String(row[dateColIdx]).trim() : '';
                    const descVal = row[descColIdx] ? String(row[descColIdx]).trim() : '';
                    let amountVal = 0;
                    if (useSplitDebitCredit && debitColIdx !== -1 && creditColIdx !== -1) {
                      const debVal = parseNumericString(row[debitColIdx]);
                      const credVal = parseNumericString(row[creditColIdx]);
                      amountVal = credVal - debVal;
                    } else {
                      amountVal = parseNumericString(row[amtColIdx]);
                    }
                    return (
                      <tr key={idx} className="hover:bg-zinc-850/5">
                        <td className="py-2 px-3 text-zinc-400 font-mono">{dateVal}</td>
                        <td className="py-2 px-3 text-zinc-200 font-medium">{descVal}</td>
                        <td className={`py-2 px-3 text-right font-mono font-semibold ${amountVal >= 0 ? 'text-emerald-400' : 'text-zinc-300'}`}>
                          {amountVal >= 0 ? '+' : ''}{amountVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-4 flex justify-between items-center">
            <button 
              onClick={() => setShowConfirmMapping(false)}
              className="px-4 py-2 border border-zinc-800 hover:bg-zinc-900 rounded text-xs transition-colors font-semibold"
            >
              Adjust Columns Manually
            </button>
            <button 
              onClick={() => {
                setShowConfirmMapping(false);
                handleApplyMapping();
              }}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition-colors flex items-center gap-1"
            >
              Confirm & Process Transactions
              <ChevronRight size={14} />
            </button>
          </div>

        </div>
      </div>
    );
  }

  if (isMapping) {
    return (
      <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[9999] flex items-center justify-center p-4 font-sans text-zinc-100">
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-3xl w-full p-6 space-y-6 flex flex-col max-h-[90vh]">
          
          <div className="border-b border-zinc-800 pb-3 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-red-500" />
                <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Step 1: Column Mapping Wizard</span>
              </div>
              <h3 className="font-display font-bold text-lg text-zinc-200 mt-1">Map Bank Statement Layout</h3>
            </div>
            <button onClick={onCancel} className="text-zinc-400 hover:text-zinc-200"><X size={18} /></button>
          </div>

          <div className="p-4 bg-zinc-950/50 border border-zinc-850 rounded text-xs text-zinc-400 leading-relaxed">
            Please map the columns of <strong className="text-zinc-200">{fileName}</strong> to standard fields. Our sniffer pre-detects layout columns, but you can override them manually to match your bank's export format.
          </div>

          {/* Grid Preview */}
          <div className="overflow-x-auto border border-zinc-800 rounded max-h-48">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-950/70 border-b border-zinc-800 text-[10px] uppercase font-bold text-zinc-500">
                  <th className="py-2 px-3">Row #</th>
                  {csvData[0]?.map((_, idx) => (
                    <th key={idx} className="py-2 px-3">Column {idx} ({String.fromCharCode(65 + idx)})</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {renderPreviewRows()}
              </tbody>
            </table>
          </div>

          {/* Selector controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="form-group">
              <label className="form-label text-blue-400">📅 Date Column</label>
              <select 
                className="form-select bg-zinc-950 border border-zinc-800 mt-1.5 focus:border-blue-500 w-full"
                value={dateColIdx}
                onChange={(e) => setDateColIdx(parseInt(e.target.value))}
              >
                {csvData[0]?.map((col, idx) => (
                  <option key={idx} value={idx}>Column {String.fromCharCode(65 + idx)} ({String(col).substring(0, 15)})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label text-purple-400">📝 Description Column</label>
              <select 
                className="form-select bg-zinc-950 border border-zinc-800 mt-1.5 focus:border-purple-500 w-full"
                value={descColIdx}
                onChange={(e) => setDescColIdx(parseInt(e.target.value))}
              >
                {csvData[0]?.map((col, idx) => (
                  <option key={idx} value={idx}>Column {String.fromCharCode(65 + idx)} ({String(col).substring(0, 15)})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label text-emerald-400">💵 Amount Column(s)</label>
              <div className="flex gap-2 items-center mt-1.5">
                <input 
                  type="checkbox" 
                  id="split-check" 
                  checked={useSplitDebitCredit} 
                  onChange={() => setUseSplitDebitCredit(!useSplitDebitCredit)}
                  className="rounded border-zinc-800 bg-zinc-950 focus:ring-0 text-red-600 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="split-check" className="text-xs text-zinc-350 cursor-pointer">Split Debit/Credit Columns</label>
              </div>
              
              {!useSplitDebitCredit ? (
                <select 
                  className="form-select bg-zinc-950 border border-zinc-800 mt-2 focus:border-emerald-500 w-full"
                  value={amtColIdx}
                  onChange={(e) => setAmtColIdx(parseInt(e.target.value))}
                >
                  {csvData[0]?.map((col, idx) => (
                    <option key={idx} value={idx}>Column {String.fromCharCode(65 + idx)} ({String(col).substring(0, 15)})</option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <select 
                    className="form-select bg-zinc-950 border border-zinc-800 focus:border-red-500 text-xs w-full"
                    value={debitColIdx}
                    onChange={(e) => setDebitColIdx(parseInt(e.target.value))}
                  >
                    <option value={-1}>-- Debit --</option>
                    {csvData[0]?.map((col, idx) => (
                      <option key={idx} value={idx}>Col {String.fromCharCode(65 + idx)}</option>
                    ))}
                  </select>
                  <select 
                    className="form-select bg-zinc-950 border border-zinc-800 focus:border-emerald-500 text-xs w-full"
                    value={creditColIdx}
                    onChange={(e) => setCreditColIdx(parseInt(e.target.value))}
                  >
                    <option value={-1}>-- Credit --</option>
                    {csvData[0]?.map((col, idx) => (
                      <option key={idx} value={idx}>Col {String.fromCharCode(65 + idx)}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-4 flex justify-between items-center">
            <button 
              onClick={onCancel}
              className="px-4 py-2 border border-zinc-800 hover:bg-zinc-900 rounded text-xs transition-colors"
            >
              Cancel Ingestion
            </button>
            <button 
              onClick={handleApplyMapping}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded text-xs transition-colors flex items-center gap-1"
            >
              Apply Column Mapping
              <ChevronRight size={14} />
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-md z-[9999] flex flex-col p-4 md:p-8 font-sans text-zinc-100">
      
      {/* Top Title bar */}
      <div className="flex justify-between items-center border-b border-zinc-900 pb-5 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
            <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Capital Premium Ledger</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl mt-1">
            Bulk Reconciliation Terminal
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            File Ingestion: <span className="font-mono text-zinc-200">{fileName}</span> (Columns Mapped Manually)
          </p>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={() => setIsMapping(true)}
            className="px-3.5 py-1.5 border border-zinc-800 hover:bg-zinc-900 rounded-md text-xs font-semibold text-zinc-355 transition-colors flex items-center gap-1.5"
          >
            <Sliders size={12} />
            Remap Columns
          </button>
          <button 
            onClick={handleVerifyAllExpenses} 
            className="px-3.5 py-1.5 border border-zinc-850 hover:border-zinc-700 hover:bg-zinc-900 rounded-md text-xs font-semibold text-zinc-300 transition-colors"
          >
            Mark All Debits as Business Costs
          </button>
          <button 
            onClick={onCancel} 
            className="px-3.5 py-1.5 border border-red-900/40 hover:bg-red-950/20 rounded-md text-xs font-semibold text-red-500 transition-colors"
          >
            Cancel Ingestion
          </button>
        </div>
      </div>

      {/* Main Split Interface */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-8 overflow-hidden min-h-0">
        
        {/* Left Table: Bulk Reconciliation list */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-850 rounded-lg flex flex-col overflow-hidden">
          <div className="p-4 border-b border-zinc-850 bg-zinc-950/20 text-xs font-bold text-zinc-400 flex justify-between items-center">
            <span>Smart Matching recurring transactions list ({groups.length} groups found)</span>
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
              <span className="w-2.5 h-2.5 bg-yellow-500/20 border border-yellow-500/40 rounded"></span>
              <span>Needs Review (Low Confidence)</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {groups.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-zinc-500 space-y-2">
                <AlertCircle className="w-8 h-8 text-zinc-700" />
                <span className="text-xs">No transaction records found in CSV file.</span>
              </div>
            ) : (
              <div className="border border-zinc-850 rounded overflow-hidden">
                <div className="grid grid-cols-12 bg-zinc-950/40 text-[10px] font-bold text-zinc-500 py-2.5 px-4 border-b border-zinc-850">
                  <div className="col-span-4">RECURRING PATTERN</div>
                  <div className="col-span-2 text-center">FREQUENCY</div>
                  <div className="col-span-3 text-right">TOTAL AMOUNT (ZAR)</div>
                  <div className="col-span-3 text-center">TAX CATEGORY</div>
                </div>

                <div className="divide-y divide-zinc-850">
                  {groups.map(g => (
                    <div 
                      key={g.key} 
                      className={`grid grid-cols-12 items-center py-3.5 px-4 text-xs transition-all ${
                        g.confidence === 'LOW' 
                          ? 'bg-yellow-950/15 border-l-2 border-yellow-600 hover:bg-yellow-950/25' 
                          : 'hover:bg-zinc-850/10'
                      }`}
                    >
                      
                      {/* Pattern details */}
                      <div className="col-span-4 space-y-1">
                        <strong className="text-zinc-200 block flex items-center gap-1">
                          {g.key}
                          {g.confidence === 'LOW' && (
                            <span 
                              className="text-[9px] bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 px-1 rounded font-normal"
                              title="Low classification confidence: matches default Personal filter"
                            >
                              Review
                            </span>
                          )}
                        </strong>
                        <span className="text-[9px] text-zinc-500 block truncate max-w-[200px]" title={g.originalDetails.join(', ')}>
                          Examples: {g.description}
                        </span>
                      </div>

                      {/* Frequency */}
                      <div className="col-span-2 text-center font-mono text-zinc-400">
                        {g.frequency}x
                      </div>

                      {/* Total Amount */}
                      <div className={`col-span-3 text-right font-mono font-semibold ${
                        g.totalAmount >= 0 ? 'text-emerald-400' : 'text-zinc-300'
                      }`}>
                        {g.totalAmount >= 0 ? '+' : ''} {g.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>

                      {/* Category Switch */}
                      <div className="col-span-3 flex justify-center">
                        <select
                          value={g.category}
                          onChange={(e) => handleCategoryChange(g.key, e.target.value)}
                          className={`bg-zinc-950 border text-[11px] font-bold rounded px-2.5 py-1.5 focus:outline-none focus:border-red-600 cursor-pointer ${
                            g.category === 'INCOME' 
                              ? 'border-emerald-900/50 text-emerald-400 bg-emerald-950/10' 
                              : g.category === 'EXPENSE'
                                ? 'border-red-900/50 text-red-500 bg-red-950/10'
                                : 'border-zinc-800 text-zinc-400'
                          }`}
                        >
                          <option value="INCOME">Taxable Income</option>
                          <option value="EXPENSE">Business Expense</option>
                          <option value="PERSONAL">Personal / Ignore</option>
                        </select>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            )}

            {invalidRows.length > 0 && (
              <div className="mt-4 border border-red-900/40 rounded overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowInvalidSection(!showInvalidSection)}
                  className="w-full flex justify-between items-center bg-red-950/20 px-4 py-3 text-xs font-bold text-red-500 hover:bg-red-950/30 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} className="animate-pulse text-red-500" />
                    <span>⚠️ NEEDS MANUAL REVIEW ({invalidRows.length} rows failed validation)</span>
                  </div>
                  <span className="text-[10px] uppercase font-semibold">
                    {showInvalidSection ? 'Hide Details' : 'Show Details'}
                  </span>
                </button>

                {showInvalidSection && (
                  <div className="bg-zinc-950/40 divide-y divide-zinc-900 overflow-x-auto max-h-60">
                    <table className="w-full text-left text-[10px]">
                      <thead>
                        <tr className="bg-zinc-950/80 text-zinc-500 border-b border-zinc-900">
                          <th className="py-2 px-3">Row</th>
                          <th className="py-2 px-3">Date</th>
                          <th className="py-2 px-3">Description</th>
                          <th className="py-2 px-3">Amount</th>
                          <th className="py-2 px-3 text-red-400">Error Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900">
                        {invalidRows.map((row) => (
                          <tr key={row.rowNum} className="hover:bg-zinc-900/40 border-b border-zinc-950">
                            <td className="py-2 px-3 text-zinc-500 font-mono">#{row.rowNum}</td>
                            <td className="py-2 px-3 text-zinc-300 font-mono">{row.date}</td>
                            <td className="py-2 px-3 text-zinc-300 font-medium truncate max-w-[150px]" title={row.description}>{row.description}</td>
                            <td className="py-2 px-3 text-zinc-300 font-mono">{row.amount}</td>
                            <td className="py-2 px-3 text-red-400 font-medium">{row.error}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Card: Tax Ingestion Preview */}
        <div className="bg-zinc-900 border border-zinc-850 rounded-lg p-6 flex flex-col justify-between overflow-y-auto">
          
          <div className="space-y-6">
            <div className="border-b border-zinc-800 pb-3">
              <h3 className="font-display font-bold text-base text-zinc-200">
                SARS Ingestion Summary
              </h3>
              <p className="text-[10px] text-zinc-500 uppercase mt-0.5 font-mono">
                ITR12 Sole Proprietor worksheet bridge
              </p>
            </div>

            <div className="space-y-4">
              
              {/* Gross Income summary */}
              <div className="flex justify-between items-center bg-zinc-950/30 p-3.5 rounded border border-zinc-850">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">Business Turnover</span>
                  <strong className="text-sm text-zinc-200">Taxable Gross Revenue</strong>
                </div>
                <span className="text-sm font-bold font-mono text-emerald-400">
                  R {totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* Expenses summary */}
              <div className="flex justify-between items-center bg-zinc-950/30 p-3.5 rounded border border-zinc-850">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">Operating Expenses</span>
                  <strong className="text-sm text-zinc-200">Deductible Operating Costs</strong>
                </div>
                <span className="text-sm font-bold font-mono text-zinc-300">
                  R ({totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                </span>
              </div>

              {/* Net P&L position */}
              <div className="p-4 bg-zinc-950/60 rounded border border-zinc-800 space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-zinc-400 uppercase">Net Trading Result</span>
                  <span className={`text-base font-bold font-mono ${isProfit ? 'text-emerald-400' : 'text-red-500'}`}>
                    R {Math.abs(netResult).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="flex justify-between items-center text-[10px] border-t border-zinc-850 pt-2.5">
                  <span className="text-zinc-500">Target Return Code:</span>
                  <span className="bg-red-950/10 text-red-500 border border-red-900/30 px-2 py-0.5 rounded font-mono font-bold">
                    SARS Code {sarsCode} ({isProfit ? 'Profit' : 'Loss'})
                  </span>
                </div>
              </div>

            </div>

            {/* POPIA / SARS Disclaimer notice */}
            <div className="p-3 bg-red-950/10 border border-red-900/20 rounded text-[10px] text-zinc-400 leading-relaxed flex gap-2">
              <Info className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>
                <strong>POPIA Compliance:</strong> Client-side parsing verified. Ingesting these values will programmatically replace existing Sole Proprietor worksheet parameters in your return draft. Ensure your logs are auditable.
              </span>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-800">
            <button
              onClick={handleConfirmAndInject}
              disabled={groups.length === 0}
              className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded text-xs transition-colors flex items-center justify-center gap-2"
            >
              <Check size={14} />
              Confirm & Inject to ITR12 Return
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
