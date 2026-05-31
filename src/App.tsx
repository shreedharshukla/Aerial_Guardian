import { useState, useEffect } from 'react';
import { Radar, Shield, Zap, Database, Terminal, Clock, Activity, AlertCircle } from 'lucide-react';
import { Target, MonitoringAlert } from './types';
import SurveillanceRoom from './components/SurveillanceRoom';
import ReidGallery from './components/ReidGallery';
import EdgeLab from './components/EdgeLab';
import DataloaderPlayground from './components/DataloaderPlayground';
import AssistantCopilot from './components/AssistantCopilot';

export default function App() {
  const [activeTab, setActiveTab] = useState<'feed' | 'reid' | 'bench' | 'data'>('feed');
  const [activeScenarioId, setActiveScenarioId] = useState<string>('visdrone-crossing');
  const [reidConfidenceThreshold, setReidConfidenceThreshold] = useState<number>(0.75);
  
  // Custom states shared for pipeline
  const [sahiEnabled, setSahiEnabled] = useState<boolean>(true);
  const [homographyEnabled, setHomographyEnabled] = useState<boolean>(true);
  const [trackerType, setTrackerType] = useState<'ByteTrack' | 'BoT-SORT'>('ByteTrack');

  // Tracking targets state
  const [activeTargets, setActiveTargets] = useState<Target[]>([]);
  const [alerts, setAlerts] = useState<MonitoringAlert[]>([]);

  // Ticking UI Clock in UTC
  const [utcTime, setUtcTime] = useState<string>('2026-05-29 07:47:06');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const formatDigit = (num: number) => num.toString().padStart(2, '0');
      
      const yr = now.getUTCFullYear();
      const mo = formatDigit(now.getUTCMonth() + 1);
      const dy = formatDigit(now.getUTCDate());
      const hh = formatDigit(now.getUTCHours());
      const mm = formatDigit(now.getUTCMinutes());
      const ss = formatDigit(now.getUTCSeconds());
      
      setUtcTime(`${yr}-${mo}-${dy} ${hh}:${mm}:${ss}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-[#0f172a] flex-col SelectionAccent select-none">
      
      {/* Visual Top Bar Tactical Info Banner */}
      <div className="bg-slate-900 border-b border-slate-800 text-[11px] font-mono py-1.5 px-4 flex items-center justify-between flex-wrap gap-2 text-slate-450 text-slate-400">
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1">
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-slate-350">UTC CLOCK:</span>
            <strong className="text-slate-200">{utcTime}</strong>
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-slate-350">UAV NETWORK: ONLINE</span>
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
          <span className="hidden md:inline">SYSTEM: INT8 COMPATIBLE</span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="flex items-center space-x-1">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-cyan-400 font-bold">JETSON ORIN TARGET: ACTIVE</span>
          </span>
        </div>
      </div>

      {/* Main Elegant Header layout */}
      <header className="px-6 py-5 bg-slate-900/60 border-b border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-pink-950/80 border border-pink-700/30 rounded-lg shadow-xl shadow-pink-950/10">
              <Radar className="w-6 h-6 text-pink-500" />
            </div>
            <div>
              <h1 className="font-sans font-extrabold text-lg text-slate-100 tracking-tight flex items-center gap-1.5">
                Aerial Guardian
              </h1>
              <p className="text-xs text-slate-400">Multi-Object Tracking & Re-ID for UAV Surveillance</p>
            </div>
          </div>
        </div>

        {/* Live HUD telemetry metrics cards */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex-1 sm:flex-initial px-3.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-center min-w-[90px]">
            <p className="text-[9px] text-slate-500 font-mono leading-none">ACTIVE TRACKS</p>
            <p className="text-base font-extrabold text-slate-100 font-mono mt-0.5">{activeTargets.length}</p>
          </div>
          <div className="flex-1 sm:flex-initial px-3.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-center min-w-[90px]">
            <p className="text-[9px] text-slate-500 font-mono leading-none">PERIMETER ALERTS</p>
            <p className={`text-base font-extrabold font-mono mt-0.5 ${alerts.length > 0 ? 'text-rose-500 animate-pulse' : 'text-emerald-400'}`}>
              {alerts.length}
            </p>
          </div>
          <div className="flex-1 sm:flex-initial px-3.5 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-center min-w-[90px]">
            <p className="text-[9px] text-slate-500 font-mono leading-none">COMPUTE LATENCY</p>
            <p className="text-base font-extrabold text-cyan-400 font-mono mt-0.5">16.8ms</p>
          </div>
        </div>
      </header>

      {/* Main Grid Viewport splitting Tab Controls & Sidebar Copilot */}
      <main className="flex-1 p-6 grid grid-cols-1 xl:grid-cols-3 gap-6 max-w-[1920px] mx-auto w-full">
        {/* Left region holding scenario navigation & views (lg:col-span-2) */}
        <div className="xl:col-span-2 space-y-6">
          {/* Dashboard Navigation Tabs */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800/80 pb-3 gap-3">
            <div className="flex flex-wrap gap-1 bg-slate-900 p-1 border border-slate-800 rounded-xl text-xs w-full sm:w-auto">
              <button
                onClick={() => setActiveTab('feed')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-medium transition cursor-pointer ${activeTab === 'feed' ? 'bg-slate-800 text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Radar className="w-3.5 h-3.5" />
                <span>📡 Surveillance Control</span>
              </button>
              
              <button
                onClick={() => setActiveTab('reid')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-medium transition cursor-pointer ${activeTab === 'reid' ? 'bg-slate-800 text-pink-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>👤 Re-ID Gallery</span>
              </button>

              <button
                onClick={() => setActiveTab('bench')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-medium transition cursor-pointer ${activeTab === 'bench' ? 'bg-slate-800 text-cyan-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>⚡ Jetson Edge Lab</span>
              </button>

              <button
                onClick={() => setActiveTab('data')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg font-medium transition cursor-pointer ${activeTab === 'data' ? 'bg-slate-800 text-purple-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>🧬 Data Workbench</span>
              </button>
            </div>

            {/* Quick telemetry indicators */}
            <div className="flex items-center space-x-3 text-xs font-mono select-none">
              <span className="text-slate-500">Active Scenario:</span>
              <span className="text-emerald-400 bg-emerald-950/65 px-2.5 py-1 border border-emerald-800/40 rounded-full font-bold">
                {activeScenarioId === 'visdrone-crossing' ? 'Tianjin Intersection' : activeScenarioId === 'uavdt-highway' ? 'UAVDT Express' : activeScenarioId === 'prai-park' ? 'PRAI Personnel' : 'DroneCrowd'}
              </span>
            </div>
          </div>

          {/* Active Tab Panel Selection */}
          <div className="outline-none">
            {activeTab === 'feed' && (
              <SurveillanceRoom
                activeScenarioId={activeScenarioId}
                setActiveScenarioId={setActiveScenarioId}
                reidConfidenceThreshold={reidConfidenceThreshold}
                setReidConfidenceThreshold={setReidConfidenceThreshold}
                sahiEnabled={sahiEnabled}
                setSahiEnabled={setSahiEnabled}
                homographyEnabled={homographyEnabled}
                setHomographyEnabled={setHomographyEnabled}
                trackerType={trackerType}
                setTrackerType={setTrackerType}
                alerts={alerts}
                setAlerts={setAlerts}
                activeTargets={activeTargets}
                setActiveTargets={setActiveTargets}
              />
            )}

            {activeTab === 'reid' && (
              <ReidGallery
                reidConfidenceThreshold={reidConfidenceThreshold}
              />
            )}

            {activeTab === 'bench' && (
              <EdgeLab />
            )}

            {activeTab === 'data' && (
              <DataloaderPlayground />
            )}
          </div>
        </div>

        {/* Right region holding the permanent Gemini Assistant (lg:col-span-1) */}
        <div className="space-y-6">
          <AssistantCopilot
            activeScenarioId={activeScenarioId}
            alerts={alerts}
          />

          {/* Theoretical Research / Quick Reference Card */}
          <div className="border border-slate-700 bg-slate-900 rounded-xl p-5 shadow-xl space-y-3">
            <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
              <Terminal className="text-cyan-400 w-4 h-4" />
              <h4 className="font-sans font-bold text-xs text-slate-200">Surveillance Reference Documentation</h4>
            </div>
            <div className="space-y-2 text-[11px] text-slate-400 leading-normal">
              <p>
                <strong>ByteTrack (Zhang et al.)</strong> associates every detection box. Low-score detections (partially occluded targets) are matched to tracklets using Kalman filter predictions rather than being discarded immediately.
              </p>
              <p>
                <strong>BoT-SORT (Aharon et al.)</strong> enhances track consistency by compensating camera ego-motion via full affine homographies. It incorporates deep appearance features inside the cost matrix.
              </p>
              <p>
                <strong>OSNet (Zhou et al.)</strong> resolves scale-varying re-identification through Omni-Scale deep structural designs.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer copyright */}
      <footer className="mt-8 border-t border-slate-850 px-6 py-4 bg-slate-900/40 text-center text-[10px] text-slate-500 font-mono flex flex-col sm:flex-row justify-between items-center gap-2">
        <span>© 2026 Google AI Studio Build Task • Aerial Guardian System Dashboard</span>
        <span>Environment Target: CUDA v12.2 / Jetson TensorRT Orin v8.5</span>
      </footer>

    </div>
  );
}
