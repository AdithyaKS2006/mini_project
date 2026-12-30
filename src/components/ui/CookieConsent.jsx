import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, X, Check, Settings2 } from 'lucide-react';
import Button from './Button';

// useCookieConsent hook to manage consent state
export const useCookieConsent = () => {
  const [consent, setConsent] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('cybersandbox_cookie_consent');
      if (stored) setConsent(JSON.parse(stored));
    } catch(e) {
      console.error(e);
    }
  }, []);

  const updateConsent = (preferences) => {
    localStorage.setItem('cybersandbox_cookie_consent', JSON.stringify(preferences));
    setConsent(preferences);
    // Notify document that consent updated
    document.dispatchEvent(new CustomEvent('cookie_consent_updated', { detail: preferences }));
  };

  return { consent, updateConsent };
};

const CookieConsent = () => {
  const { consent, updateConsent } = useCookieConsent();
  const [showPreferences, setShowPreferences] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [prefs, setPrefs] = useState({
    essential: true, // Always true
    analytics: false,
    marketing: false
  });

  useEffect(() => {
    // Only show if not previously consented, and respect Do Not Track
    if (consent === null) {
      const dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1";
      if (dnt) {
        // Automatically reject non-essential if DNT is on
        updateConsent({ essential: true, analytics: false, marketing: false });
      } else {
        const timer = setTimeout(() => setIsVisible(true), 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [consent]);

  if (!isVisible) return null;

  const handleAcceptAll = () => {
    updateConsent({ essential: true, analytics: true, marketing: true });
    setIsVisible(false);
  };

  const handleRejectAll = () => {
    updateConsent({ essential: true, analytics: false, marketing: false });
    setIsVisible(false);
  };

  const handleSavePreferences = () => {
    updateConsent(prefs);
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-0 left-0 w-full z-50 p-4 md:p-6"
      >
        <div className="max-w-4xl mx-auto bg-zinc-950 border border-emerald-900/30 rounded-2xl shadow-2xl overflow-hidden relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-emerald-800" />
          
          {!showPreferences ? (
            <div className="p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex-1 space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-white font-bold tracking-tight">Privacy & Cookie Policy</h3>
                </div>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  We use cookies for analytics, security, and session management. By clicking "Accept All", you consent to our use of cookies as described in our <a href="/privacy" className="text-emerald-500 hover:underline">Privacy Policy</a>. Required by GDPR Article 5 and CCPA.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
                <Button variant="outline" className="text-xs" onClick={() => setShowPreferences(true)}>
                  <Settings2 className="w-4 h-4 mr-1.5" />
                  Manage
                </Button>
                <Button variant="outline" className="text-xs text-zinc-300 border-zinc-700" onClick={handleRejectAll}>
                  Reject Non-Essential
                </Button>
                <Button className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white" onClick={handleAcceptAll}>
                  <Check className="w-4 h-4 mr-1.5" />
                  Accept All
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 md:p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-white">Manage Cookie Preferences</h3>
                <button onClick={() => setShowPreferences(false)} className="text-zinc-500 hover:text-white transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="space-y-4 mb-8">
                {/* Essential */}
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-zinc-800">
                  <div>
                    <h4 className="text-sm font-bold text-zinc-200">Strictly Necessary Cookies</h4>
                    <p className="text-xs text-zinc-500 mt-1">Required for core site functionality and security.</p>
                  </div>
                  <div className="text-xs font-bold text-emerald-500 uppercase tracking-widest bg-emerald-950/30 px-3 py-1 rounded-full border border-emerald-900/50">
                    Always Active
                  </div>
                </div>

                {/* Analytics */}
                <div className="flex items-center justify-between p-4 bg-black/40 rounded-xl border border-zinc-800">
                  <div>
                    <h4 className="text-sm font-bold text-zinc-200">Performance & Analytics</h4>
                    <p className="text-xs text-zinc-500 mt-1">Helps us improve the platform by collecting usage data.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={prefs.analytics} 
                      onChange={(e) => setPrefs({...prefs, analytics: e.target.checked})}
                    />
                    <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-6">
                <Button variant="outline" className="text-xs" onClick={() => setShowPreferences(false)}>
                  Cancel
                </Button>
                <Button className="text-xs" onClick={handleSavePreferences}>
                  Save Preferences
                </Button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CookieConsent;