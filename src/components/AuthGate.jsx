import React, { useState } from 'react';
import { supabase } from '../utils/supabaseClient';

export default function AuthGate({ onAuthSuccess }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('user'); // user, admin
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              fullName,
              role
            }
          }
        });
        if (error) throw error;
        setSuccessMsg("Account generated successfully! Decrypting session...");
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(data.session);
        }, 1200);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        });
        if (error) throw error;
        setSuccessMsg("Authentication verified! Loading vault...");
        setTimeout(() => {
          if (onAuthSuccess) onAuthSuccess(data.session);
        }, 1200);
      }
    } catch (err) {
      setErrorMsg(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 animate-slide-in">
        
        {/* Branding header */}
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-red-600">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="9" y1="9" x2="15" y2="9"></line>
              <line x1="9" y1="13" x2="15" y2="13"></line>
              <line x1="9" y1="17" x2="15" y2="17"></line>
            </svg>
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-zinc-100">
            EasyTax<span className="text-red-600 font-sans font-medium text-2xl">SA</span>
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            {isSignUp ? "Create a secure filing account" : "Enter credentials to unlock secure vault"}
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-8 shadow-xl space-y-6">
          <form className="space-y-4" onSubmit={handleSubmit}>
            {isSignUp && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 transition-colors text-sm"
                  placeholder="e.g. David Dayan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                required
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 transition-colors text-sm"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Password</label>
              <input
                type="password"
                required
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 transition-colors text-sm"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {isSignUp && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Filing Profile Role</label>
                <select
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 transition-colors text-sm"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="user">Standard Taxpayer (Filer)</option>
                  <option value="admin">SARS Practitioner (Admin)</option>
                </select>
                <span className="text-[10px] text-zinc-500 block mt-1">
                  Practitioner role enables role-based /admin console telemetry checks.
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-950/30 border border-red-900/50 rounded-md text-red-400 text-xs text-center">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-emerald-950/30 border border-emerald-900/50 rounded-md text-emerald-400 text-xs text-center">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 font-semibold rounded-md text-sm transition-all duration-200 focus:outline-none disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-zinc-950/20 border-t-zinc-950 rounded-full animate-spin"></div>
                  Authenticating...
                </>
              ) : (
                isSignUp ? "Register Account" : "Decrypt & Unlock"
              )}
            </button>
          </form>

          {/* Toggle link */}
          <div className="text-center text-xs text-zinc-400 border-t border-zinc-800/60 pt-4">
            {isSignUp ? (
              <p>
                Already registered?{" "}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(false); setErrorMsg(''); }}
                  className="text-red-600 hover:underline font-semibold"
                >
                  Unlock Vault
                </button>
              </p>
            ) : (
              <p>
                First time filing?{" "}
                <button
                  type="button"
                  onClick={() => { setIsSignUp(true); setErrorMsg(''); }}
                  className="text-red-600 hover:underline font-semibold"
                >
                  Create Account
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Credentials helper card */}
        {!isSignUp && (
          <div className="bg-zinc-900/50 border border-zinc-800/50 rounded-md p-4 text-[11px] text-zinc-500 space-y-1">
            <strong className="text-zinc-400">💡 Local Sandbox Test Credentials:</strong>
            <div>• <strong>Standard Taxpayer:</strong> <code>user@easytax.co.za</code> / password: <code>password</code></div>
            <div>• <strong>SARS Practitioner:</strong> <code>admin@easytax.co.za</code> / password: <code>password</code></div>
          </div>
        )}
      </div>
    </div>
  );
}
