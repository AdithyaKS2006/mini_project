import React from 'react';
import { AlertTriangle } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-red-950/20 border-2 border-dashed border-red-500/30 rounded-3xl flex flex-col items-center text-center gap-6 animate-in fade-in zoom-in-95">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-black text-red-500 uppercase tracking-tighter">Diagnostic Component Halt</h3>
            <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-widest max-w-sm">
              Critical state desync detected in this module. The protocol has been paused to prevent data corruption.
            </p>
          </div>
          <button 
            onClick={() => window.location.reload()} 
            className="px-6 py-2 bg-red-600 text-black font-black text-[10px] uppercase rounded-lg hover:bg-red-500 transition-all"
          >
            Re-Initialize Protocol
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
