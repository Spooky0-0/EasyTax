import React, { useState } from 'react';
import { Check, ShieldAlert, CreditCard, Lock, Sparkles, Receipt } from 'lucide-react';

export default function SubscriptionTiers({ currentTier, onUpgradeTier }) {
  const [selectedPlan, setSelectedPlan] = useState(null); // 'core', 'wealth', 'capital'
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  // Promo Code States
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');

  const plans = [
    {
      id: 'core',
      name: 'Core Filing',
      price: 'R 100',
      period: 'per submission',
      description: 'Perfect for standard salary earners with basic IRP5 salary certificates.',
      features: [
        'Single IRP5 Tax Slip entry',
        'Auto tax calculation & threshold check',
        'Standard eFiling submission bridge',
        'Email customer support'
      ],
      color: 'text-zinc-400',
      borderColor: 'border-zinc-800',
      btnText: 'Choose Core Filing'
    },
    {
      id: 'wealth',
      name: 'Wealth Optimizer',
      price: 'R 250',
      period: 'per submission',
      description: 'Ideal for salary earners with private medical aid or retirement contributions.',
      features: [
        'All Core features included',
        'Private Medical Aid Credits (Sec 6A/6B)',
        'Retirement Annuity calculations (Sec 11F)',
        'Pre-submission diagnostics checks',
        'Tax savings optimization alerts'
      ],
      color: 'text-emerald-400',
      borderColor: 'border-emerald-500/50',
      btnText: 'Get Wealth Optimizer',
      recommended: true
    },
    {
      id: 'capital',
      name: 'Capital Premium',
      price: 'R 500',
      period: 'per submission',
      description: 'Complete solution for sole proprietors, freelancers, and provisional taxpayers.',
      features: [
        'All Wealth features included',
        'Biannual IRP6 Provisional Tax worksheets',
        'Sole Proprietor & Freelancer business income',
        'Capital Gains (CGT) asset calculators',
        'Section 7C trust loan deemed donations',
        'Foreign Employment & Overseas Tax credits',
        'Direct Tax Practitioner reviews'
      ],
      color: 'text-red-600',
      borderColor: 'border-red-600/30',
      btnText: 'Get Capital Premium'
    }
  ];

  const handleSelectPlan = (planId) => {
    setSelectedPlan(planId);
    setPromoInput('');
    setAppliedPromo(null);
    setPromoError('');
  };

  const handleApplyPromo = (e) => {
    e.preventDefault();
    setPromoError('');
    if (!promoInput) return;

    let codes = [];
    try {
      const cached = localStorage.getItem('satax_promo_codes');
      if (cached) {
        codes = JSON.parse(cached);
      } else {
        codes = [
          { code: 'SARSDEAL20', type: 'percentage', value: 20, expiry: '2026-12-31', active: true },
          { code: 'EASYTAX50', type: 'percentage', value: 50, expiry: '2026-12-31', active: true },
          { code: 'PROMO100', type: 'fixed', value: 100, expiry: '2026-12-31', active: true }
        ];
      }
    } catch (err) {
      console.error(err);
    }

    const matched = codes.find(c => c.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (matched) {
      const today = new Date().toISOString().split('T')[0];
      if (matched.expiry && matched.expiry < today) {
        setPromoError('This promo code has expired.');
        setAppliedPromo(null);
      } else if (!matched.active) {
        setPromoError('This promo code is inactive.');
        setAppliedPromo(null);
      } else {
        setAppliedPromo(matched);
        setPromoError('');
      }
    } else {
      setPromoError('Invalid promo code.');
      setAppliedPromo(null);
    }
  };

  const plan = plans.find(p => p.id === selectedPlan);
  const basePrice = plan ? parseFloat(plan.price.replace('R ', '')) : 0;
  let finalPrice = basePrice;
  if (appliedPromo) {
    if (appliedPromo.type === 'percentage') {
      finalPrice = Math.max(0, basePrice * (1 - appliedPromo.value / 100));
    } else {
      finalPrice = Math.max(0, basePrice - appliedPromo.value);
    }
  }

  const handleCheckout = (e) => {
    e.preventDefault();
    if (!cardNumber || !expiry || !cvv) {
      alert('Please fill in all credit card parameters.');
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      onUpgradeTier(selectedPlan);
      setSelectedPlan(null);
      setCardNumber('');
      setExpiry('');
      setCvv('');
    }, 2000);
  };

  return (
    <div className="animate-slide-in space-y-10 py-6">
      
      {/* Header section */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <h2 className="text-3xl font-display font-bold text-zinc-100">Select Filing Plan</h2>
        <p className="text-sm text-zinc-400">
          Select the subscription tier that matches your filing complexity. Upgrading activates the advanced worksheets dynamically in your wizard return.
        </p>
        <div className="inline-block mt-2">
          <span className="bg-zinc-900 border border-zinc-800 text-zinc-300 px-3 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider">
            Current Tier: <strong className="text-zinc-100">{currentTier ? currentTier.toUpperCase() : 'NONE'}</strong>
          </span>
        </div>
      </div>

      {/* Plans grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto items-stretch">
        {plans.map((p) => {
          const isActive = currentTier === p.id;
          return (
            <div
              key={p.id}
              className={`bg-zinc-900 border rounded-lg p-6 flex flex-col justify-between relative transition-all duration-300 ${
                p.recommended 
                  ? 'border-emerald-500/80 shadow-lg shadow-emerald-950/10 md:scale-[1.03]' 
                  : 'border-zinc-800/80 hover:border-zinc-700'
              }`}
            >
              {p.recommended && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-emerald-500 text-zinc-950 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 shadow">
                  <Sparkles size={11} /> Recommended
                </span>
              )}
              
              <div className="space-y-5">
                <div>
                  <h3 className={`font-display text-xl font-bold ${p.color}`}>{p.name}</h3>
                  <p className="text-xs text-zinc-400 mt-2 min-h-[32px] leading-relaxed">{p.description}</p>
                </div>

                <div className="flex items-baseline gap-1 pb-4 border-b border-zinc-800/60">
                  <span className="text-3xl font-bold font-display text-zinc-100 tracking-tight">{p.price}</span>
                  <span className="text-xs text-zinc-500 font-sans">{p.period}</span>
                </div>

                <ul className="space-y-3 text-xs text-zinc-300">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                      <Check size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => handleSelectPlan(p.id)}
                  disabled={isActive}
                  className={`w-full py-2 px-4 rounded-md text-xs font-semibold tracking-wider uppercase transition-all duration-200 border ${
                    isActive
                      ? 'bg-zinc-950 border-zinc-900 text-zinc-500 cursor-not-allowed'
                      : p.recommended
                        ? 'bg-emerald-500 border-emerald-500 hover:bg-emerald-600 text-zinc-950'
                        : 'bg-transparent border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800 text-zinc-100'
                  }`}
                >
                  {isActive ? 'Active Tier' : p.btnText}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Checkout Modal Overlay */}
      {selectedPlan && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[9999] flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-md w-full p-8 relative space-y-6 animate-slide-in">
            <button
              onClick={() => setSelectedPlan(null)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-300 text-xl font-bold focus:outline-none"
            >
              ×
            </button>
            
            <div className="space-y-1">
              <h3 className="font-display font-bold text-xl text-zinc-100 flex items-center gap-2">
                <Receipt size={18} className="text-red-600" />
                Secure Checkout Gate
              </h3>
              <p className="text-xs text-zinc-400">
                Confirm your subscription upgrade to the <strong className="text-zinc-200">{selectedPlan.toUpperCase()}</strong> filing plan.
              </p>
            </div>

            <form onSubmit={handleCheckout} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Total Payment Due</label>
                <input
                  type="text"
                  className="w-full px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-md text-sm font-bold focus:outline-none"
                  value={appliedPromo 
                    ? `R ${finalPrice.toFixed(2)} ZAR (Applied: ${appliedPromo.code})` 
                    : `${plans.find(p => p.id === selectedPlan)?.price} ZAR`}
                  readOnly
                  style={{ color: appliedPromo ? '#10b981' : '#f5f5f7' }}
                />
              </div>

              {/* Promo Code Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Promo Code (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm"
                    placeholder="e.g. SARSDEAL20"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                  />
                  <button 
                    type="button" 
                    onClick={handleApplyPromo}
                    className="px-4 py-2 border border-zinc-700 hover:border-zinc-500 rounded-md text-xs font-semibold transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoError && <span className="text-[10px] text-red-400 block mt-1">{promoError}</span>}
                {appliedPromo && (
                  <span className="text-[10px] text-emerald-400 block mt-1">
                    ✓ Code {appliedPromo.code} applied! ({appliedPromo.type === 'percentage' ? appliedPromo.value + '% Off' : 'R' + appliedPromo.value + ' Off'})
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Credit Card Number</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm"
                    placeholder="4000 1234 5678 9010"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                  />
                  <CreditCard size={15} className="absolute left-3 top-3 text-zinc-600" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Expiry Date</label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm"
                    placeholder="MM/YY"
                    maxLength={5}
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value.replace(/[^\d/]/g, ''))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">CVV</label>
                  <input
                    type="password"
                    required
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm"
                    placeholder="123"
                    maxLength={3}
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 font-bold rounded-md text-sm transition-all focus:outline-none disabled:opacity-50 flex justify-center items-center gap-2 mt-4"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-zinc-950/20 border-t-zinc-950 rounded-full animate-spin"></div>
                    Authorizing...
                  </>
                ) : (
                  <>
                    <Lock size={14} />
                    Authorize R {finalPrice.toFixed(2)} Securely
                  </>
                )}
              </button>

              <div className="text-center text-[10px] text-zinc-500 flex items-center justify-center gap-1">
                <ShieldAlert size={12} className="text-red-600" />
                <span>Mock payment checkout. Do not enter real credentials.</span>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
