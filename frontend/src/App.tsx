import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Brain,
  Search,
  Sparkles,
  ShieldAlert,
  Stethoscope,
  Trash2,
  Printer,
  Download,
  HeartPulse,
  Thermometer,
  History,
  BookOpen,
  CheckCircle2,
  X,
  Dna,
  Atom,
  Cpu,
} from 'lucide-react';
import {
  ALL_SYMPTOMS,
  DISEASES,
  SAMPLE_PRESETS,
  formatSymptomLabel,
  predictDiseases,
  PatientVitals,
  PredictionMatch,
} from './data/medicalEngine';
import { Medical3DScene, MedicalModelMode } from './components/three/Medical3DScene';
import { TiltSpotlight } from './components/ui/TiltSpotlight';

interface HistoryEntry {
  id: string;
  timestamp: string;
  symptoms: string[];
  topDisease: string;
  confidencePct: number;
  urgency: 'Low' | 'Moderate' | 'High';
}

const HISTORY_KEY = 'medpredict_ai_history_v1';

export function App() {
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([
    'high_fever',
    'chills',
    'muscle_aches',
    'fatigue',
    'cough',
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [modelMode, setModelMode] = useState<MedicalModelMode>('dna');
  const [activeTab, setActiveTab] = useState<'predict' | 'encyclopedia' | 'history'>('predict');
  const [vitals, setVitals] = useState<PatientVitals>({
    age: 28,
    temperatureF: 100.4,
    heartRate: 86,
    spo2: 97,
  });
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  const filteredSymptoms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_SYMPTOMS;
    return ALL_SYMPTOMS.filter((s) => formatSymptomLabel(s).toLowerCase().includes(q));
  }, [searchQuery]);

  const predictions: PredictionMatch[] = useMemo(
    () => predictDiseases(selectedSymptoms, vitals, 5),
    [selectedSymptoms, vitals]
  );

  const topMatch = predictions[0] ?? null;

  const toggleSymptom = (sym: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((x) => x !== sym) : [...prev, sym]
    );
  };

  const applyPreset = (syms: string[]) => {
    setSelectedSymptoms(syms);
    setActiveTab('predict');
  };

  const saveToHistory = () => {
    if (!topMatch) return;
    const entry: HistoryEntry = {
      id: `DIAG-${Date.now().toString().slice(-5)}`,
      timestamp: new Date().toLocaleString(),
      symptoms: selectedSymptoms,
      topDisease: topMatch.disease,
      confidencePct: topMatch.confidencePct,
      urgency: topMatch.urgency,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 20));
  };

  const exportReportJSON = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      vitals,
      selectedSymptoms,
      predictions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'medpredict-diagnostic-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const urgencyBadge = (u: 'Low' | 'Moderate' | 'High') => {
    if (u === 'High') return 'bg-rose-500/15 text-rose-300 border-rose-500/35';
    if (u === 'Moderate') return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  };

  return (
    <div className="min-h-screen bg-[#060b14] bg-medical-grid text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 glass-card border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-sky-500 flex items-center justify-center text-slate-950 shadow-lg shadow-teal-500/25">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-bold text-white tracking-tight">
                MedPredict <span className="text-teal-400">AI</span>
              </span>
              <span className="block text-[10px] font-mono text-slate-400">
                Random Forest Clinical Triage • 30 Diseases
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/[0.04] border border-white/10 rounded-xl p-1">
            {[
              { id: 'predict', label: 'AI Diagnosis', icon: <Activity className="w-3.5 h-3.5" /> },
              { id: 'encyclopedia', label: '30 Diseases', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'history', label: `History (${history.length})`, icon: <History className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-teal-400 text-slate-950 font-semibold shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Hero + 3D Medical Model */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-card border border-teal-400/30 text-xs font-mono text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI/ML SYMPTOM INTELLIGENCE + VITALS TRIAGE</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-tight leading-tight">
              3D Disease <span className="text-gradient">Prediction</span> &amp; Differential Triage
            </h1>
            <p className="text-slate-400 text-sm sm:text-base max-w-2xl leading-relaxed">
              Select patient symptoms and live vitals to run ensemble Random Forest inference across 30 clinical conditions, complete with urgency triage, specialist routing, and precautions.
            </p>

            {/* Quick Presets */}
            <div className="space-y-2 pt-1">
              <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                Quick Clinical Presets
              </span>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset.symptoms)}
                    className="px-3 py-1.5 rounded-xl glass-card border border-white/10 text-xs font-mono text-slate-200 hover:border-teal-400/60 hover:text-teal-300 hover:-translate-y-0.5 transition-all"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-[300px] sm:h-[340px] rounded-3xl glass-card border border-white/10 overflow-hidden shadow-2xl">
              <Medical3DScene mode={modelMode} urgency={topMatch?.urgency || 'Low'} />
              <div className="pointer-events-none absolute top-3 left-3 px-3 py-1 rounded-full bg-slate-950/75 border border-white/10 text-[11px] font-mono text-slate-300">
                Urgency Resonance: <span className="text-teal-300 font-semibold">{topMatch?.urgency || 'Standby'}</span>
              </div>
              <div className="absolute bottom-3 inset-x-3 flex justify-center gap-2">
                {[
                  { id: 'dna', label: 'DNA Helix', icon: <Dna className="w-3.5 h-3.5" /> },
                  { id: 'neural', label: 'Neural Core', icon: <Cpu className="w-3.5 h-3.5" /> },
                  { id: 'molecular', label: 'Molecular', icon: <Atom className="w-3.5 h-3.5" /> },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setModelMode(m.id as MedicalModelMode)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono transition-all ${
                      modelMode === m.id
                        ? 'bg-teal-400 text-slate-950 font-semibold shadow-lg'
                        : 'bg-slate-950/75 text-slate-300 border border-white/10 hover:border-teal-400/40'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <AnimatePresence mode="wait">
          {activeTab === 'predict' && (
            <motion.div
              key="predict"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left: Symptom Selector & Vitals */}
              <div className="lg:col-span-5 space-y-6">
                <TiltSpotlight className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold font-display flex items-center gap-2">
                      <HeartPulse className="w-5 h-5 text-teal-400" />
                      Patient Vitals
                    </h2>
                    <span className="text-[11px] font-mono text-slate-400">Triage Modifiers</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs font-mono text-slate-400 space-y-1">
                      Age (yrs)
                      <input
                        type="number"
                        value={vitals.age}
                        onChange={(e) => setVitals({ ...vitals, age: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/10 text-white text-sm"
                      />
                    </label>
                    <label className="text-xs font-mono text-slate-400 space-y-1">
                      Temp (°F)
                      <input
                        type="number"
                        step="0.1"
                        value={vitals.temperatureF}
                        onChange={(e) => setVitals({ ...vitals, temperatureF: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/10 text-white text-sm"
                      />
                    </label>
                    <label className="text-xs font-mono text-slate-400 space-y-1">
                      Heart Rate (BPM)
                      <input
                        type="number"
                        value={vitals.heartRate}
                        onChange={(e) => setVitals({ ...vitals, heartRate: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/10 text-white text-sm"
                      />
                    </label>
                    <label className="text-xs font-mono text-slate-400 space-y-1">
                      SpO2 (%)
                      <input
                        type="number"
                        value={vitals.spo2}
                        onChange={(e) => setVitals({ ...vitals, spo2: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/10 text-white text-sm"
                      />
                    </label>
                  </div>
                </TiltSpotlight>

                <TiltSpotlight className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold font-display">
                      Symptoms ({selectedSymptoms.length} selected)
                    </h2>
                    {selectedSymptoms.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedSymptoms([])}
                        className="text-xs font-mono text-rose-300 hover:text-rose-200 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Clear
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search symptoms (e.g. fever, cough, dizziness)..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                    />
                  </div>

                  {/* Selected Chips */}
                  {selectedSymptoms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedSymptoms.map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => toggleSymptom(sym)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-400/20 border border-teal-400/40 text-xs font-mono text-teal-200 hover:bg-rose-500/20 hover:border-rose-400/40"
                        >
                          <span>{formatSymptomLabel(sym)}</span>
                          <X className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Symptom Pool */}
                  <div className="max-h-64 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
                    {filteredSymptoms.map((sym) => {
                      const active = selectedSymptoms.includes(sym);
                      return (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => toggleSymptom(sym)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                            active
                              ? 'bg-teal-400 text-slate-950 border-teal-400 font-semibold'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-teal-400/40 hover:text-white'
                          }`}
                        >
                          {formatSymptomLabel(sym)}
                        </button>
                      );
                    })}
                  </div>
                </TiltSpotlight>
              </div>

              {/* Right: Top-K Predictions & Precautions */}
              <div className="lg:col-span-7 space-y-5">
                {predictions.length === 0 ? (
                  <TiltSpotlight className="p-10 text-center space-y-3">
                    <Thermometer className="w-10 h-10 text-teal-400 mx-auto" />
                    <h3 className="text-xl font-bold font-display">Select Symptoms to Diagnose</h3>
                    <p className="text-sm text-slate-400 max-w-md mx-auto">
                      Choose at least one symptom from the left panel or click a quick clinical preset above to generate ranked AI predictions.
                    </p>
                  </TiltSpotlight>
                ) : (
                  <>
                    {/* Action Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xl font-bold font-display">
                        Top {predictions.length} Differential Predictions
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={saveToHistory}
                          className="btn-shimmer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-400 text-slate-950 text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Save Log
                        </button>
                        <button
                          type="button"
                          onClick={exportReportJSON}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-card border border-white/15 text-xs font-mono text-slate-200 hover:border-teal-400/50"
                        >
                          <Download className="w-3.5 h-3.5" /> Export JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-card border border-white/15 text-xs font-mono text-slate-200 hover:border-teal-400/50"
                        >
                          <Printer className="w-3.5 h-3.5" /> Print
                        </button>
                      </div>
                    </div>

                    {predictions.map((pred, idx) => (
                      <TiltSpotlight key={pred.disease} className="p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <span className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-mono text-slate-300">
                                #{idx + 1}
                              </span>
                              <h3 className="text-xl font-bold font-display text-white">
                                {pred.disease}
                              </h3>
                            </div>
                            <p className="text-xs font-mono text-teal-300 mt-1 flex items-center gap-1.5">
                              <Stethoscope className="w-3.5 h-3.5" />
                              Recommended Specialist: {pred.specialist}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-mono border ${urgencyBadge(
                                pred.urgency
                              )}`}
                            >
                              {pred.urgency} Urgency
                            </span>
                            <div className="text-right">
                              <div className="text-2xl font-bold font-display text-white">
                                {pred.confidencePct}%
                              </div>
                              <div className="text-[10px] font-mono text-slate-400">CONFIDENCE</div>
                            </div>
                          </div>
                        </div>

                        {/* Animated Confidence Bar */}
                        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pred.confidencePct}%` }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                            className="h-full rounded-full bg-gradient-to-r from-teal-400 via-sky-400 to-violet-500"
                          />
                        </div>

                        {pred.vitalsAlert && (
                          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200">
                            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                            <span>{pred.vitalsAlert}</span>
                          </div>
                        )}

                        <p className="text-sm text-slate-300 leading-relaxed">{pred.description}</p>

                        {idx === 0 && (
                          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
                            <span className="text-xs font-mono text-teal-300 uppercase tracking-wider">
                              Recommended Precautions
                            </span>
                            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 list-disc list-inside">
                              {pred.precautions.map((p) => (
                                <li key={p}>{p}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </TiltSpotlight>
                    ))}
                  </>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'encyclopedia' && (
            <motion.div
              key="encyclopedia"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              {DISEASES.map((d) => (
                <TiltSpotlight key={d.disease} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold font-display text-white">{d.disease}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${urgencyBadge(d.urgency)}`}>
                      {d.urgency}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-teal-300">{d.specialist}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{d.description}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {d.core_symptoms.map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-[10px] font-mono text-slate-300"
                      >
                        {formatSymptomLabel(s)}
                      </span>
                    ))}
                  </div>
                </TiltSpotlight>
              ))}
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold font-display">Saved Diagnostic Logs</h2>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-mono text-rose-300"
                  >
                    Clear History
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <TiltSpotlight className="p-8 text-center text-sm text-slate-400">
                  No diagnostic logs saved yet. Run a prediction and click &quot;Save Log&quot;.
                </TiltSpotlight>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {history.map((item) => (
                    <TiltSpotlight key={item.id} className="p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold font-display text-white">{item.topDisease}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono border ${urgencyBadge(item.urgency)}`}>
                          {item.confidencePct}% • {item.urgency}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-400">{item.timestamp}</p>
                      <div className="flex flex-wrap gap-1">
                        {item.symptoms.map((s) => (
                          <span key={s} className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-300">
                            {formatSymptomLabel(s)}
                          </span>
                        ))}
                      </div>
                    </TiltSpotlight>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Medical Disclaimer */}
        <footer className="pt-6 border-t border-white/10 text-center text-xs font-mono text-slate-500">
          MedPredict AI is an educational &amp; clinical decision-support demonstration built by Kush Radadiya. Always consult a qualified physician for medical diagnosis.
        </footer>
      </main>
    </div>
  );
}

export default App;
