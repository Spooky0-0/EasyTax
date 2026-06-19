import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an uncaught exception:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-md mx-auto my-16 p-8 bg-zinc-900 border border-red-900/40 rounded-lg text-center space-y-6 animate-slide-in">
          <div className="p-3 bg-red-950/20 border border-red-900/30 text-red-500 rounded-full w-fit mx-auto">
            <ShieldAlert className="w-10 h-10" />
          </div>
          
          <div className="space-y-2">
            <h2 className="font-display font-bold text-xl text-zinc-100">System Execution Halted</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              An unexpected async rendering freeze or transaction exception was intercepted by our secure vault layer.
            </p>
          </div>

          {this.state.error && (
            <div className="p-3 bg-zinc-950 text-left rounded border border-zinc-850 font-mono text-[10px] text-red-400 overflow-x-auto max-h-32">
              {this.state.error.toString()}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={this.handleReset}
              className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-md text-xs transition-all flex items-center justify-center gap-1.5"
            >
              <RefreshCw size={13} className="animate-spin" />
              Reset Module State
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-semibold rounded-md text-xs transition-all"
            >
              Reload Viewport
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
