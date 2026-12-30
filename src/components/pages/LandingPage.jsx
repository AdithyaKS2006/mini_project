import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Shield, ChevronRightSquare, Boxes, Database, Microscope, MessageSquare, Zap, ShieldCheck, FileUp, FileCode, ArrowRight } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import LoginModal from '../auth/LoginModal';
import RegisterModal from '../auth/RegisterModal';

/* ── Animated Counter ── */
const AnimatedCounter = ({ value, label }) => {
  const [count, setCount] = useState('0');
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Animate the number
          const numericPart = value.replace(/[^0-9.]/g, '');
          const suffix = value.replace(/[0-9.]/g, '');
          const target = parseFloat(numericPart);
          const duration = 2000;
          const start = Date.now();

          const animate = () => {
            const elapsed = Date.now() - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 4); // easeOutQuart
            const current = (target * eased).toFixed(numericPart.includes('.') ? 1 : 0);
            setCount(current + suffix);
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={ref} className="flex flex-col items-center gap-3 group">
      <span className="text-4xl md:text-5xl font-black gradient-text tracking-tighter animate-count">
        {count}
      </span>
      <span className="text-[9px] font-black text-zinc-600 uppercase tracking-[0.3em] group-hover:text-emerald-500 transition-colors">
        {label}
      </span>
    </div>
  );
};

/* ── 3D Feature Card ── */
const FeatureCard = ({ icon: Icon, title, desc, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 40 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-50px" }}
    transition={{ duration: 0.6, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
    whileHover={{
      y: -8,
      rotateX: 2,
      rotateY: -2,
      transition: { duration: 0.3 }
    }}
    style={{ transformStyle: 'preserve-3d', perspective: 1000 }}
    className="p-8 rounded-2xl glass-card gradient-border cursor-default"
  >
    <div style={{ transform: 'translateZ(20px)' }}>
      <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 relative overflow-hidden"
           style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(6,182,212,0.1))' }}>
        <Icon className="w-7 h-7 text-emerald-400 relative z-10" />
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
             style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }} />
      </div>
      <h3 className="text-lg font-black text-white uppercase mb-4 tracking-tighter">{title}</h3>
      <p className="text-xs font-medium text-zinc-500 leading-relaxed">{desc}</p>
    </div>
  </motion.div>
);

/* ── Floating Particles ── */
const Particles = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    {[...Array(20)].map((_, i) => (
      <div
        key={i}
        className="absolute w-1 h-1 rounded-full bg-emerald-500/20"
        style={{
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
          animation: `float ${6 + Math.random() * 8}s ease-in-out ${Math.random() * 4}s infinite ${i % 2 === 0 ? 'normal' : 'reverse'}`,
        }}
      />
    ))}
  </div>
);

const LandingPage = ({ navigate, onLogin }) => {
  const [isV, setV] = useState(false);
  const [showAuth, setShowAuth] = useState(null);
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.3], [1, 0.95]);

  return (
    <div className="bg-black text-white relative min-h-screen overflow-x-hidden flex flex-col font-mono">
      {/* ── Background Effects ── */}
      <div className="fixed inset-0 z-0">
        <div className="grid-bg absolute inset-0" />
        <div className="orb orb-emerald w-[500px] h-[500px] top-[-100px] left-[-100px]" />
        <div className="orb orb-cyan w-[400px] h-[400px] bottom-[10%] right-[-50px]" style={{ animationDelay: '3s' }} />
        <div className="orb orb-purple w-[350px] h-[350px] top-[40%] right-[20%]" style={{ animationDelay: '5s' }} />
        <Particles />
        <div className="scanline" style={{ animationDelay: '2s' }} />
        <div className="scanline" style={{ animationDelay: '6s' }} />
      </div>

      {/* ── Sticky Glass Header ── */}
      <header className="px-6 py-4 flex justify-between items-center glass z-50 sticky top-0"
              style={{ borderBottom: '1px solid rgba(16,185,129,0.1)' }}>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('landing')}>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
               style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
            <Shield className="w-5 h-5 text-black" />
          </div>
          <span className="font-black text-xl tracking-tighter uppercase">
            CYBER<span className="gradient-text">SANDBOX</span>
          </span>
        </div>
        <div className="hidden lg:flex gap-10 text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">
          {['Dashboard', 'Analytics', 'Defense', 'Compliance'].map(item => (
            <span key={item} className="hover:text-emerald-400 cursor-pointer transition-colors relative group" onClick={() => setShowAuth('login')}>
              {item}
              <span className="absolute -bottom-1 left-0 w-0 h-[2px] group-hover:w-full transition-all duration-300"
                    style={{ background: 'linear-gradient(90deg, #10b981, #06b6d4)' }} />
            </span>
          ))}
        </div>
        <div className="flex gap-3 items-center">
          <Button variant="ghost" size="sm" onClick={() => setShowAuth('login')}>LOGIN</Button>
          <Button size="sm" onClick={() => setShowAuth('register')}>INITIALIZE</Button>
        </div>
      </header>

      {/* ── Hero Section ── */}
      <motion.section
        ref={heroRef}
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative pt-28 pb-20 px-6 text-center z-10 flex-shrink-0"
      >
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <div className="flex justify-center mb-8">
            <motion.span
              animate={{ boxShadow: ['0 0 20px rgba(16,185,129,0.1)', '0 0 40px rgba(16,185,129,0.3)', '0 0 20px rgba(16,185,129,0.1)'] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-emerald-400 text-[9px] font-black uppercase tracking-widest"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              NEXT-GEN SECURITY PROTOCOL ACTIVE
            </motion.span>
          </div>

          <h1 className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter mb-8 text-white uppercase leading-[0.85]">
            Threats Detected. <br />
            <span className="gradient-text" style={{ WebkitTextFillColor: 'transparent' }}>
              Resolved in 60 Seconds.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-zinc-400 text-lg md:text-xl font-medium mb-12 leading-relaxed">
            The only platform that learns how YOUR team fixes attacks 
            and applies those fixes automatically — even when offline.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-14 text-left">
            <div className="glass-card p-6 rounded-2xl border border-white/5">
              <div className="text-2xl mb-3">🧠</div>
              <h3 className="text-white font-bold mb-2">Institutional Memory</h3>
              <p className="text-xs text-zinc-500">Every resolved threat becomes a reusable playbook for the next attack</p>
            </div>
            <div className="glass-card p-6 rounded-2xl border border-white/5">
              <div className="text-2xl mb-3">⚡</div>
              <h3 className="text-white font-bold mb-2">1-Click Response</h3>
              <p className="text-xs text-zinc-500">Apply your team's proven fix to any similar threat instantly</p>
            </div>
            <div className="glass-card p-6 rounded-2xl border border-white/5">
              <div className="text-2xl mb-3">📡</div>
              <h3 className="text-white font-bold mb-2">Offline Resilience</h3>
              <p className="text-xs text-zinc-500">Bluetooth mesh keeps your team coordinated when attackers cut your internet</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Button size="lg" onClick={() => setShowAuth('register')}>
              Get Started <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <button
              onClick={() => setV(true)}
              className="flex items-center gap-3 px-10 py-4 text-white font-black uppercase tracking-widest hover:text-emerald-400 transition-all glass rounded-2xl hover:shadow-[0_0_30px_rgba(16,185,129,0.15)]"
            >
              View Demo
            </button>
          </div>
        </motion.div>

        {/* Hero glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full pointer-events-none"
             style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)' }} />
      </motion.section>

      {/* ── Stats Counter ── */}
      <section className="py-16 z-10 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="glass-card rounded-3xl p-12 grid grid-cols-2 md:grid-cols-4 gap-12">
            <AnimatedCounter label="Threats Indexed" value="2.4M" />
            <AnimatedCounter label="Files Sandboxed" value="847K" />
            <AnimatedCounter label="Blockchain TXs" value="12.3M" />
            <AnimatedCounter label="Ledger Uptime" value="99.97%" />
          </div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section className="py-28 px-6 max-w-7xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-20"
        >
          <span className="text-[10px] font-black gradient-text uppercase tracking-[0.6em] mb-4 block">CORE CAPABILITIES</span>
          <h3 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter">
            Engineered for <span className="gradient-text">Resilience</span>
          </h3>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard index={0} icon={Boxes} title="AI Detection" desc="Neural-network driven pattern recognition identifying zero-day threats in real-time execution environments." />
          <FeatureCard index={1} icon={Database} title="Blockchain Ledger" desc="Immutable proof of analysis. Every sandbox report is hashed and anchored to the Ethereum mainnet." />
          <FeatureCard index={2} icon={Microscope} title="Malware Sandbox" desc="Fully isolated kernel-level monitoring for deep behavioral analysis of suspicious binaries and scripts." />
          <FeatureCard index={3} icon={MessageSquare} title="Cyber Guru AI" desc="Context-aware security co-pilot translating complex threat data into actionable executive summaries." />
          <FeatureCard index={4} icon={Zap} title="API-First" desc="Extensive RESTful and gRPC endpoints for seamless integration with existing SOAR and SIEM pipelines." />
          <FeatureCard index={5} icon={ShieldCheck} title="GDPR Compliant" desc="Strict data sovereignty protocols ensuring all telemetry and reports meet global regulatory standards." />
        </div>
      </section>

      {/* ── Workflow Steps ── */}
      <section className="py-28 px-6 max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="text-center mb-20"
        >
          <h2 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter mb-4">
            The Verification <span className="gradient-text">Workflow</span>
          </h2>
          <p className="text-zinc-600 text-sm font-medium">Streamlined analysis from ingestion to immutable reporting.</p>
        </motion.div>

        <div className="relative flex flex-col md:flex-row justify-between items-center gap-16 md:gap-8">
          {/* Connecting line with gradient */}
          <div className="absolute hidden md:block top-12 left-24 right-24 h-[2px] overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: '100%' }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              className="h-full"
              style={{ background: 'linear-gradient(90deg, #10b981, #06b6d4, #8b5cf6)' }}
            />
          </div>

          {[
            { step: '1. Submit', icon: FileUp, label: 'Upload binaries, URLs, or hashes via portal or API.' },
            { step: '2. Analyze', icon: Zap, label: 'Parallel execution in isolated guest environments.' },
            { step: '3. Verify', icon: Database, label: 'On-chain hash anchoring for integrity validation.' },
            { step: '4. Report', icon: FileCode, label: 'Comprehensive PDF and JSON artifact generation.' }
          ].map((item, idx) => {
            const StepIcon = item.icon;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.2, duration: 0.6 }}
                className="relative flex flex-col items-center group max-w-[200px] text-center"
              >
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className="w-24 h-24 rounded-2xl glass-card flex items-center justify-center mb-8 z-20 gradient-border"
                >
                  <StepIcon className="w-8 h-8 text-emerald-400" />
                </motion.div>
                <p className="text-xs font-black text-white uppercase tracking-widest mb-3">{item.step}</p>
                <p className="text-[10px] font-medium text-zinc-500 leading-relaxed">{item.label}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="py-20 relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="glass-card rounded-3xl p-16 text-center">
            <div className="flex flex-wrap justify-center gap-16 mb-16">
              {['TensorFlow', 'Solidity', 'Docker', 'AWS', 'Ethereum'].map((tech, i) => (
                <motion.span
                  key={tech}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 0.3 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  whileHover={{ opacity: 1, scale: 1.1 }}
                  className="text-xl font-black uppercase tracking-[0.4em] text-white cursor-default transition-all"
                >
                  {tech}
                </motion.span>
              ))}
            </div>
            <div className="flex flex-col items-center gap-6">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                   style={{ background: 'linear-gradient(135deg, #10b981, #06b6d4)' }}>
                <Shield className="w-6 h-6 text-black" />
              </div>
              <p className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em]">
                © 2024 CYBER SANDBOX. MISSION CRITICAL THREAT INTELLIGENCE.
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Modals ── */}
      <Modal isOpen={isV} onClose={() => setV(false)} title="Platform Walkthrough">
        <div className="aspect-video bg-black flex items-center justify-center rounded-xl overflow-hidden">
          <iframe className="w-full h-full" src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1" title="Demo" frameBorder="0" allowFullScreen />
        </div>
      </Modal>

      <LoginModal isOpen={showAuth === 'login'} onClose={() => setShowAuth(null)} onLogin={onLogin} />
      <RegisterModal isOpen={showAuth === 'register'} onClose={() => setShowAuth(null)} onLogin={onLogin} />
    </div>
  );
};

export default LandingPage;
