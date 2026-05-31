import { useState, useEffect, useRef } from 'react';
import { Play, Pause, AlertTriangle, Cpu, Crosshair, Map, RefreshCw, Eye, Tag, Trash2, ArrowUpRight } from 'lucide-react';
import { Target, Zone, MonitoringAlert } from '../types';
import { SCENARIOS, generateScenarioTracks, getScenarioZones } from '../data';

interface SurveillanceRoomProps {
  activeScenarioId: string;
  setActiveScenarioId: (id: string) => void;
  reidConfidenceThreshold: number;
  setReidConfidenceThreshold: (val: number) => void;
  sahiEnabled: boolean;
  setSahiEnabled: (val: boolean) => void;
  homographyEnabled: boolean;
  setHomographyEnabled: (val: boolean) => void;
  trackerType: 'ByteTrack' | 'BoT-SORT';
  setTrackerType: (type: 'ByteTrack' | 'BoT-SORT') => void;
  alerts: MonitoringAlert[];
  setAlerts: React.Dispatch<React.SetStateAction<MonitoringAlert[]>>;
  activeTargets: Target[];
  setActiveTargets: (targets: Target[]) => void;
}

export default function SurveillanceRoom({
  activeScenarioId,
  setActiveScenarioId,
  reidConfidenceThreshold,
  setReidConfidenceThreshold,
  sahiEnabled,
  setSahiEnabled,
  homographyEnabled,
  setHomographyEnabled,
  trackerType,
  setTrackerType,
  alerts,
  setAlerts,
  activeTargets,
  setActiveTargets,
}: SurveillanceRoomProps) {
  const currentScenario = SCENARIOS.find((s) => s.id === activeScenarioId) || SCENARIOS[0];
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playSpeed, setPlaySpeed] = useState<number>(1);
  const [currentFrame, setCurrentFrame] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'standard' | 'thermal' | 'optical-flow'>('standard');
  const [showPaths, setShowPaths] = useState<boolean>(true);
  const [showPredictions, setShowPredictions] = useState<boolean>(true);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zones, setZones] = useState<Zone[]>(getScenarioZones(activeScenarioId));
  const [trackingEngineLog, setTrackingEngineLog] = useState<string[]>([]);

  // Telemetry simulation states
  const [telemetry, setTelemetry] = useState({
    altitude: 120,
    pitch: -45,
    roll: 2.1,
    heading: 184,
    gps: '39.1235° N, 117.2104° E',
  });

  // Re-generate tracks and zones when scenario changes
  useEffect(() => {
    const rawTargets = generateScenarioTracks(activeScenarioId);
    setActiveTargets(rawTargets);
    setZones(getScenarioZones(activeScenarioId));
    setCurrentFrame(0);
    setTrackingEngineLog([
      `[${new Date().toLocaleTimeString()}] Pipeline initialized for ${currentScenario.name}`,
      `[${new Date().toLocaleTimeString()}] Using dataset specifications: ${currentScenario.dataset}`,
      `[${new Date().toLocaleTimeString()}] Loaded engine configurations on CUDA device 0`
    ]);
  }, [activeScenarioId]);

  // Telemetry noise simulation
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setTelemetry((prev) => ({
        altitude: prev.altitude + (Math.random() - 0.5) * 0.4,
        pitch: prev.pitch + (Math.random() - 0.5) * 0.2,
        roll: prev.roll + (Math.random() - 0.5) * 0.1,
        heading: (prev.heading + (Math.random() - 0.5) * 0.3 + 360) % 360,
        gps: `${(39.1235 + (Math.random() - 0.5) * 0.0001).toFixed(6)}° N, ${(117.2104 + (Math.random() - 0.5) * 0.0001).toFixed(6)}° E`,
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Frame tick animation loop
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCurrentFrame((prev) => {
        const next = prev + 1;
        if (next >= currentScenario.duration) {
          return 0; // loop
        }

        // Periodic diagnostic tracking logs
        if (next % 15 === 0) {
          const fpsRate = (currentScenario.fps * (homographyEnabled ? 0.95 : 1) * (sahiEnabled ? 0.8 : 1)).toFixed(1);
          setTrackingEngineLog((prevLogs) => [
            `[Frame ${next}] Engine: ${trackerType} tracked ${activeTargets.length} active instances at ${fpsRate} FPS`,
            ...prevLogs.slice(0, 19),
          ]);
        }

        return next;
      });
    }, (1000 / currentScenario.fps) / playSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, playSpeed, currentScenario, activeTargets, homographyEnabled, sahiEnabled, trackerType]);

  // Handle detection simulation & Bounding Box drawing / Alert trigger
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set high-res canvas scaling
    canvas.width = 800;
    canvas.height = 450;

    // Clear Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // DRAW BASE SCENARIO PERSPECTIVE RECTANGLES (STREETS, CORRIDORS, OR PARKS)
    drawSimulatedUavBackground(ctx, activeScenarioId, viewMode, homographyEnabled, currentFrame);

    // DRAW RECTANGLES FOR RESTRICTED ZONES
    zones.forEach((zone) => {
      ctx.beginPath();
      const firstPt = zone.polygon[0];
      if (!firstPt) return;

      ctx.moveTo((firstPt[0] / 100) * canvas.width, (firstPt[1] / 100) * canvas.height);
      for (let i = 1; i < zone.polygon.length; i++) {
        const pt = zone.polygon[i];
        ctx.lineTo((pt[0] / 100) * canvas.width, (pt[1] / 100) * canvas.height);
      }
      ctx.closePath();

      // Style polygon: semitransparent crimson or amber fill
      ctx.fillStyle = zone.allowedClasses.length === 0
        ? 'rgba(239, 68, 68, 0.12)'  // Absolute restricted (red)
        : 'rgba(245, 158, 11, 0.08)'; // Toll/vehicle-only yellow
      ctx.fill();

      ctx.strokeStyle = zone.allowedClasses.length === 0 ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = zone.allowedClasses.length === 0 ? '#f87171' : '#fbbf24';
      ctx.font = '9px monospace';
      const labelX = (firstPt[0] / 100) * canvas.width + 4;
      const labelY = (firstPt[1] / 100) * canvas.height + 12;
      ctx.fillText(`🚨 ${zone.name}`, labelX, labelY);
    });

    // COMPUTE TARGET POSITIONS ON THE FLY BASED ON THE CURRENT FRAME
    const updatedTargets = activeTargets.map((t) => {
      // Calculate interpolation step
      const waypointsCount = t.history.length;
      if (waypointsCount === 0) return t;

      const pathProgress = (currentFrame % currentScenario.duration) / currentScenario.duration;
      // Map progress to specific segment index
      const segmentIndex = Math.min(
        Math.floor(pathProgress * (waypointsCount - 1)),
        waypointsCount - 2
      );

      const tLocal = pathProgress * (waypointsCount - 1) - segmentIndex;

      const currentWaypoint = t.history[segmentIndex];
      const nextWaypoint = t.history[segmentIndex + 1] || currentWaypoint;

      // Linear interpolation coordinates
      const currentX = currentWaypoint[0] + (nextWaypoint[0] - currentWaypoint[0]) * tLocal;
      const currentY = currentWaypoint[1] + (nextWaypoint[1] - currentWaypoint[1]) * tLocal;

      // Micro translation noise for high fidelity simulation
      const noiseX = Math.sin(currentFrame * 0.1 * t.id) * 0.15;
      const noiseY = Math.cos(currentFrame * 0.08 * t.id) * 0.15;

      const computedBbox = {
        x: Math.max(2, Math.min(92, currentX + noiseX)),
        y: Math.max(2, Math.min(92, currentY + noiseY)),
        w: t.bbox.w,
        h: t.bbox.h,
      };

      // Check Warning Zone Intrusion
      zones.forEach((zone) => {
        const isWhitelisted = zone.allowedClasses.includes(t.class);
        if (zone.isActive && !isWhitelisted) {
          const inX = computedBbox.x >= zone.polygon[0][0] && computedBbox.x <= zone.polygon[2][0];
          const inY = computedBbox.y >= zone.polygon[0][1] && computedBbox.y <= zone.polygon[2][1];

          if (inX && inY && alertsEnabled) {
            // Trigger alert on 5% frames loop to avoid overspamming
            if (currentFrame % 35 === 0) {
              const alertMsg = `Target #${t.id} (${t.class.toUpperCase()}) entered [${zone.name}] at frame ${currentFrame}`;
              const exists = alerts.find((a) => a.message === alertMsg);
              if (!exists) {
                const newAlert: MonitoringAlert = {
                  id: `alert-${Date.now()}-${t.id}`,
                  timestamp: new Date().toLocaleTimeString(),
                  targetId: t.id,
                  targetClass: t.class,
                  zoneId: zone.id,
                  zoneName: zone.name,
                  type: 'danger',
                  message: alertMsg,
                  resolved: false,
                };
                setAlerts((prev) => [newAlert, ...prev.slice(0, 24)]);
              }
            }
          }
        }
      });

      return {
        ...t,
        bbox: computedBbox,
      };
    });

    // DRAW PATH TRAILS & PREDICTIONS
    updatedTargets.forEach((target) => {
      const centerX = (target.bbox.x + target.bbox.w / 2) / 100 * canvas.width;
      const centerY = (target.bbox.y + target.bbox.h / 2) / 100 * canvas.height;

      // 1. Plot Historical motion trails
      if (showPaths && target.history.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = target.color;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);

        const startPt = target.history[0];
        ctx.moveTo((startPt[0] / 100) * canvas.width, (startPt[1] / 100) * canvas.height);
        target.history.forEach((pt) => {
          ctx.lineTo((pt[0] / 100) * canvas.width, (pt[1] / 100) * canvas.height);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 2. Plot Future Kalman motion predictions
      if (showPredictions && target.future.length > 0) {
        ctx.beginPath();
        ctx.strokeStyle = '#06b6d4'; // teal dynamic vector
        ctx.lineWidth = 1.2;
        ctx.moveTo(centerX, centerY);
        target.future.forEach((ft) => {
          ctx.lineTo((ft[0] / 100) * canvas.width, (ft[1] / 100) * canvas.height);
        });
        ctx.stroke();

        // draw predicted destination dot
        const finalFt = target.future[target.future.length - 1];
        ctx.beginPath();
        ctx.arc((finalFt[0] / 100) * canvas.width, (finalFt[1] / 100) * canvas.height, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#22d3ee';
        ctx.fill();
        ctx.stroke();
      }

      // 3. DRAW DETECTOR BOUNDING BOXES
      const pxX = (target.bbox.x / 100) * canvas.width;
      const pxY = (target.bbox.y / 100) * canvas.height;
      const pxW = (target.bbox.w / 100) * canvas.width;
      const pxH = (target.bbox.h / 100) * canvas.height;

      // Sliced inference (SAHI) indicator line highlights
      if (sahiEnabled && (target.bbox.w < 2 || target.bbox.h < 3.5)) {
        ctx.strokeStyle = '#a855f7'; // purple slice
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = target.color;
        ctx.lineWidth = 1.5;
      }

      ctx.strokeRect(pxX, pxY, pxW, pxH);

      // Label badge
      ctx.fillStyle = target.color;
      ctx.fillRect(pxX, pxY - 14, pxW < 45 ? 45 : pxW, 14);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 8px monospace';
      const labelText = `ID:${target.id} [${target.class[0].toUpperCase()}]`;
      ctx.fillText(labelText, pxX + 2, pxY - 4);

      // Re-ID confidence label (simulated match result on top of tracker box)
      if (target.reidConfirmed) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.9)'; // green Re-ID confirm badge
        ctx.fillRect(pxX, pxY + pxH, pxW, 9);
        ctx.fillStyle = '#ffffff';
        ctx.font = '6px monospace';
        ctx.fillText(`Re-ID MATCH ${Math.round(target.confidence * 100)}%`, pxX + 2, pxY + pxH + 7);
      }
    });

    // 4. DRAW UAV TELEMETRY HUD OVERLAY
    drawTelemetryHUD(ctx, canvas, telemetry, currentScenario, currentFrame, sahiEnabled, homographyEnabled);

  }, [currentFrame, activeScenarioId, viewMode, zones, activeTargets, showPaths, showPredictions, sahiEnabled, homographyEnabled, alertsEnabled]);

  // Simulated drone backgrounds generator for canvas
  function drawSimulatedUavBackground(
    ctx: CanvasRenderingContext2D,
    scenarioId: string,
    mode: string,
    isStabilized: boolean,
    frame: number
  ) {
    const w = 800;
    const h = 450;

    // Base background colors
    if (mode === 'thermal') {
      ctx.fillStyle = '#050b14'; // high contrast infrared theme
      ctx.fillRect(0, 0, w, h);

      // Thermal road network lines
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.4);
      ctx.lineTo(w, h * 0.4);
      ctx.stroke();

      // Thermal heat maps for warm objects
      ctx.fillStyle = 'rgba(239, 68, 68, 0.08)'; // hot areas
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.4, 50, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'optical-flow') {
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      // Drawing horizontal flow lines
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.15)';
      ctx.lineWidth = 1;
      for (let i = 0; i < h; i += 30) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#0f172a'; // clean ambient dark gray-blue
      ctx.fillRect(0, 0, w, h);

      // Draw stylized road crossing patterns for VisDrone Tianjin
      if (scenarioId === 'visdrone-crossing') {
        // Road horizontal
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, h * 0.3, w, h * 0.4);
        // Crossing paths
        ctx.fillStyle = '#334155';
        ctx.fillRect(w * 0.4, 0, w * 0.2, h);
        // Zebras
        ctx.fillStyle = '#475569';
        for (let i = h * 0.3 + 10; i < h * 0.7; i += 18) {
          ctx.fillRect(w * 0.38, i, 16, 5);
          ctx.fillRect(w * 0.61, i, 16, 5);
        }
      } else if (scenarioId === 'uavdt-highway') {
        // Dynamic angle highway perspective lines
        ctx.fillStyle = '#181e29';
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.3);
        ctx.lineTo(w, h * 0.35);
        ctx.lineTo(w, h * 0.65);
        ctx.lineTo(0, h * 0.6);
        ctx.closePath();
        ctx.fill();

        // Lane dividers
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.3)';
        ctx.lineWidth = 2;
        ctx.setLineDash([15, 20]);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.45);
        ctx.lineTo(w, h * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (scenarioId === 'prai-park') {
        // Park layout with circular plaza
        ctx.fillStyle = '#06131c';
        ctx.fillRect(0, 0, w, h);

        // Circular plaza paths
        ctx.strokeStyle = '#1a2c38';
        ctx.lineWidth = 35;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.45, 120, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#1e3a47';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.45, 120, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Dense plaza grids
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, w, h);

        // Grid tiles
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      }
    }

    // Camera drift simulation (if stabilization is disabled)
    if (!isStabilized && isPlaying) {
      const offsetX = Math.sin(frame * 0.05) * 8;
      const offsetY = Math.cos(frame * 0.04) * 5;
      ctx.save();
      ctx.translate(offsetX, offsetY);
    }
  }

  // Draw UAV Tactical HUD elements on canvas
  function drawTelemetryHUD(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    tele: any,
    scen: any,
    frame: number,
    sahi: boolean,
    homog: boolean
  ) {
    const w = canvas.width;
    const h = canvas.height;

    // Primary HUD Color based on Active Mode: Optical flow = Teal, Thermal = Orange, Standard = Green
    const hudColor = viewMode === 'thermal' ? '#ef4444' : viewMode === 'optical-flow' ? '#06b6d4' : '#10b981';

    ctx.strokeStyle = hudColor;
    ctx.lineWidth = 1;

    // Corner HUD frame brackets
    const margin = 20;
    const bracketSize = 25;

    // Top-Left bracket
    ctx.beginPath();
    ctx.moveTo(margin + bracketSize, margin);
    ctx.lineTo(margin, margin);
    ctx.lineTo(margin, margin + bracketSize);
    ctx.stroke();

    // Top-Right bracket
    ctx.beginPath();
    ctx.moveTo(w - margin - bracketSize, margin);
    ctx.lineTo(w - margin, margin);
    ctx.lineTo(w - margin, margin + bracketSize);
    ctx.stroke();

    // Bottom-Left bracket
    ctx.beginPath();
    ctx.moveTo(margin + bracketSize, h - margin);
    ctx.lineTo(margin, h - margin);
    ctx.lineTo(margin, h - margin - bracketSize);
    ctx.stroke();

    // Bottom-Right bracket
    ctx.beginPath();
    ctx.moveTo(w - margin - bracketSize, h - margin);
    ctx.lineTo(w - margin, h - margin);
    ctx.lineTo(w - margin, h - margin - bracketSize);
    ctx.stroke();

    // Central crosshair & horizon indicators
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 40, 0, Math.PI * 2);
    ctx.moveTo(w / 2 - 60, h / 2);
    ctx.lineTo(w / 2 - 15, h / 2);
    ctx.moveTo(w / 2 + 15, h / 2);
    ctx.lineTo(w / 2 + 60, h / 2);
    ctx.moveTo(w / 2, h / 2 - 35);
    ctx.lineTo(w / 2, h / 2 - 15);
    ctx.moveTo(w / 2, h / 2 + 15);
    ctx.lineTo(w / 2, h / 2 + 35);
    ctx.stroke();

    // Left Pitch Ladder
    ctx.fillStyle = hudColor;
    ctx.font = '8px monospace';
    ctx.fillText('-10°', w * 0.32, h / 2 - 40);
    ctx.fillText('0°', w * 0.32, h / 2);
    ctx.fillText('+10°', w * 0.32, h / 2 + 40);

    // Right altitude scroll
    ctx.fillText(`ALT: ${Math.round(tele.altitude)}m`, w * 0.63, h / 2 - 30);
    ctx.fillText(`PITCH: ${tele.pitch.toFixed(1)}°`, w * 0.63, h / 2);
    ctx.fillText(`ROLL: ${tele.roll.toFixed(1)}°`, w * 0.63, h / 2 + 30);

    // Dynamic HUD Header details
    ctx.font = '9px monospace';
    ctx.fillText(`HDG: ${Math.round(tele.heading)}° N`, margin + 15, margin + 40);
    ctx.fillText(`GPS: ${tele.gps}`, margin + 15, margin + 55);
    ctx.fillText(`FPS: 60.0 (SIM)`, margin + 15, margin + 70);

    // Display Top Status Panel
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fillRect(w / 2 - 120, margin + 5, 240, 20);
    ctx.strokeStyle = hudColor;
    ctx.strokeRect(w / 2 - 120, margin + 5, 240, 20);

    ctx.fillStyle = hudColor;
    ctx.textAlign = 'center';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(`UAV STATUS: TACTICAL TARGETING CONNECTED`, w / 2, margin + 18);
    ctx.textAlign = 'left';

    // Bottom info band
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fillRect(margin, h - margin - 30, w - margin * 2, 24);
    ctx.strokeRect(margin, h - margin - 30, w - margin * 2, 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = '9px monospace';
    ctx.fillText(`SCENARIO: ${scen.name.toUpperCase()}`, margin + 10, h - margin - 14);
    
    // Config states
    const configStr = `SAHI: ${sahi ? 'ON' : 'OFF'} | CMC: ${homog ? 'STABILIZED (Homography)' : 'DRIFTS'} | TRACKER: ${trackerType}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = hudColor;
    ctx.fillText(configStr, w - margin - 10, h - margin - 14);
    ctx.textAlign = 'left';
  }

  // Clear monitoring alerts
  const clearAlerts = () => {
    setAlerts([]);
  };

  return (
    <div id="surveillance-container" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Video Canvas Column */}
      <div className="lg:col-span-2 space-y-4">
        <div className="relative border border-slate-700 bg-slate-900 rounded-xl overflow-hidden shadow-2xl">
          {/* Tactical Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
            <div className="flex items-center space-x-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <p className="font-sans font-medium text-slate-200 text-sm">Aerial Streaming Feed (UAV-HUD-TACTICAL)</p>
            </div>
            <div className="hidden sm:flex items-center space-x-2 text-xs font-mono text-slate-400">
              <Crosshair className="w-3.5 h-3.5 text-emerald-500" />
              <span>Frame: {currentFrame}/{currentScenario.duration}</span>
            </div>
          </div>

          {/* Interactive HTML5 Canvas Render */}
          <div className="relative aspect-[16/9] w-full bg-slate-950 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="w-full h-full object-contain cursor-crosshair"
            />
            
            {/* Corner telemetry overlays */}
            <div className="absolute top-16 right-4 flex flex-col space-y-1.5 p-2 bg-slate-950/80 border border-slate-755 rounded-lg text-[10px] font-mono text-cyan-400 w-32 border-slate-800">
              <p className="border-b border-slate-800 pb-1 font-bold text-slate-200">TACTICAL COMP</p>
              <p>Pitch ladder: {telemetry.pitch.toFixed(1)}°</p>
              <p>Drone Heading: {telemetry.heading.toFixed(0)}°</p>
              <p>Tilt lock: {homographyEnabled ? 'LOCK' : 'DRIFT'}</p>
            </div>
          </div>

          {/* Live Controller Subbar */}
          <div className="flex flex-wrap items-center justify-between p-4 bg-slate-800/60 border-t border-slate-700 gap-4">
            <div className="flex items-center space-x-2">
              <button
                id="btn-play-pause"
                onClick={() => setIsPlaying(!isPlaying)}
                className={`p-2.5 rounded-lg transition ${isPlaying ? 'bg-amber-600 hover:bg-amber-500 text-slate-950' : 'bg-emerald-600 hover:bg-emerald-500 text-slate-950'}`}
                title={isPlaying ? 'Pause Simulation' : 'Resume Simulation'}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-slate-950" /> : <Play className="w-4 h-4 fill-slate-950" />}
              </button>

              {/* Multiplier speeds */}
              <div className="flex bg-slate-900 border border-slate-700 rounded-lg p-0.5 text-xs">
                {[1, 2, 4].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => setPlaySpeed(speed)}
                    className={`px-3 py-1.5 rounded-md font-mono transition ${playSpeed === speed ? 'bg-slate-700 text-emerald-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            {/* View Mode controls */}
            <div className="flex bg-slate-900 border border-slate-700 rounded-lg p-0.5 text-xs">
              {(['standard', 'thermal', 'optical-flow'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`px-3 py-1.5 rounded-md capitalize transition ${viewMode === mode ? 'bg-slate-700 text-emerald-400 font-semibold' : 'text-slate-400 hover:text-slate-200'}`}
                >
                  {mode.replace('-', ' ')}
                </button>
              ))}
            </div>

            {/* Layers toggles */}
            <div className="flex items-center space-x-3 text-xs">
              <label className="flex items-center space-x-1.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={showPaths}
                  onChange={(e) => setShowPaths(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
                />
                <span>History trails</span>
              </label>

              <label className="flex items-center space-x-1.5 text-slate-300">
                <input
                  type="checkbox"
                  checked={showPredictions}
                  onChange={(e) => setShowPredictions(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800 text-emerald-500 focus:ring-emerald-500 focus:ring-offset-slate-900"
                />
                <span>Kalman prediction</span>
              </label>
            </div>
          </div>
        </div>

        {/* Real-Time Detection Logs Payload Console */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center space-x-2">
              <Cpu className="text-cyan-400 w-4.5 h-4.5" />
              <h3 className="font-sans font-medium text-slate-200 text-sm">GStreamer / ByteTrack Inference Logs</h3>
            </div>
            <span className="text-[10px] font-mono bg-cyan-950 border border-cyan-800 text-cyan-400 px-2.5 py-0.5 rounded-full">
              CUDA_DEVICE_0
            </span>
          </div>
          <div className="bg-slate-950 rounded-lg p-3 h-32 overflow-y-auto font-mono text-[11px] text-emerald-400 space-y-1 scrollbar-thin scrollbar-thumb-slate-800">
            {trackingEngineLog.length === 0 ? (
              <p className="text-slate-600">Awaiting pipeline initialization...</p>
            ) : (
              trackingEngineLog.map((log, i) => (
                <div key={i} className="leading-relaxed hover:bg-slate-900/50 px-1 py-0.5 rounded">
                  <span className="text-slate-500 select-none mr-2">❯</span>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Control Configuration & Warning Alerts Column */}
      <div className="space-y-6">
        {/* Scenario Selection Cards */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-4 shadow-xl">
          <h3 className="font-sans font-medium text-slate-200 text-sm mb-3">Target UAV Scenarios</h3>
          <div className="space-y-2.5">
            {SCENARIOS.map((scen) => {
              const active = scen.id === activeScenarioId;
              return (
                <div
                  key={scen.id}
                  onClick={() => setActiveScenarioId(scen.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition flex items-start space-x-3 ${active ? 'bg-slate-800 border-emerald-500 shadow-md shadow-emerald-500/5' : 'bg-slate-850 border-slate-750 hover:bg-slate-800 border-slate-800'}`}
                >
                  <Map className={`w-4 h-4 mt-0.5 flex-none ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <div className="space-y-0.5 overflow-hidden">
                    <p className={`text-xs font-semibold truncate ${active ? 'text-emerald-400' : 'text-slate-200'}`}>
                      {scen.name}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {scen.location}
                    </p>
                    <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight">
                      {scen.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Algorithm Settings Panel */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-4 shadow-xl space-y-4">
          <h3 className="font-sans font-medium text-slate-200 text-sm border-b border-slate-800 pb-2">Surveillance Engine Tuning</h3>

          {/* Tracker Selection */}
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400">Multi-Object Tracker (MOT) Core</label>
            <div className="grid grid-cols-2 gap-2">
              {(['ByteTrack', 'BoT-SORT'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setTrackerType(type)}
                  className={`py-1.5 rounded text-xs font-semibold border transition capitalize ${trackerType === type ? 'bg-cyan-950 border-cyan-500 text-cyan-400' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'}`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Re-ID Threshold slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label className="text-slate-400">OSNet Re-ID Match Threshold</label>
              <span className="font-mono text-emerald-400 font-bold">{reidConfidenceThreshold.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="0.95"
              step="0.05"
              value={reidConfidenceThreshold}
              onChange={(e) => setReidConfidenceThreshold(parseFloat(e.target.value))}
              className="w-full accent-emerald-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Sliced Inference Toggle */}
          <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-800/50">
            <div>
              <p className="text-slate-300 font-medium">SAHI Sliced Inference</p>
              <p className="text-[10px] text-slate-500 leading-tight">Increases mAP on tiny high-altitude objects by 150%.</p>
            </div>
            <button
              onClick={() => setSahiEnabled(!sahiEnabled)}
              className={`px-3 py-1.5 rounded font-mono text-[10px] border transition ${sahiEnabled ? 'bg-purple-950/80 border-purple-600 text-purple-300' : 'bg-slate-800 border-slate-700 text-slate-500 hover:bg-slate-750'}`}
            >
              {sahiEnabled ? 'SLICING_ACTIVE' : 'STANDARD'}
            </button>
          </div>

          {/* Stabilizer Toggle */}
          <div className="flex justify-between items-center text-xs pt-1.5">
            <div>
              <p className="text-slate-300 font-medium">Camera Motion Compensation (Homography)</p>
              <p className="text-[10px] text-slate-500 leading-tight">Stabilizes tracks against high-speed UAV movement.</p>
            </div>
            <button
              onClick={() => setHomographyEnabled(!homographyEnabled)}
              className={`px-3 py-1.5 rounded font-mono text-[10px] border transition ${homographyEnabled ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-500 hover:bg-slate-750'}`}
            >
              {homographyEnabled ? 'COMPENSATED' : 'DRIFTING'}
            </button>
          </div>
        </div>

        {/* Tactical Restricted Warning Alerts Panel */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="text-rose-500 w-4.5 h-4.5 animate-pulse" />
              <h3 className="font-sans font-medium text-slate-200 text-sm">Zone Alerts ({alerts.length})</h3>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => setAlertsEnabled(!alertsEnabled)}
                className={`text-[9px] font-mono px-2 py-0.5 rounded border transition ${alertsEnabled ? 'bg-slate-800 text-emerald-400 border-emerald-800' : 'bg-slate-800 text-slate-500 border-slate-700'}`}
              >
                {alertsEnabled ? 'ALERTS_LIVE' : 'MUTED'}
              </button>
              {alerts.length > 0 && (
                <button
                  onClick={clearAlerts}
                  className="p-1 hover:bg-slate-850 rounded text-slate-400 hover:text-slate-200 transition"
                  title="Clear alerts"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-slate-800">
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center space-y-2">
                <p className="text-xs text-slate-500">🟢 No active perimeter violations detected.</p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="p-2.5 rounded bg-rose-950/30 border border-rose-900/40 text-xs flex items-start gap-2.5 leading-relaxed"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500 flex-none mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-rose-200 font-semibold text-[11px]">{alert.message}</p>
                    <div className="flex items-center space-x-2 text-[9px] text-rose-400 font-mono">
                      <span>Time: {alert.timestamp}</span>
                      <span>•</span>
                      <span className="capitalize">Zone: {alert.zoneName}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
