import { useState, useEffect, useRef } from 'react';
import { Layers, Sliders, Image, Crop, Expand, Eye, Grid } from 'lucide-react';
import { DATALOADER_SAMPLES } from '../data';

export default function DataloaderPlayground() {
  const [selectedSample, setSelectedSample] = useState(DATALOADER_SAMPLES[0]);
  
  // Custom augmentations values
  const [altitudeWarp, setAltitudeWarp] = useState<number>(15); // perspective angle deg
  const [vibrationBlur, setVibrationBlur] = useState<number>(0);   // pixel blur
  const [mosaicMode, setMosaicMode] = useState<boolean>(false);
  const [sahiGridScale, setSahiGridScale] = useState<number>(3); // 3x3 grid
  const [overlapRatio, setOverlapRatio] = useState<number>(0.2); // overlap percentage

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Redraw the augmentation playground when values tweak
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 400;
    canvas.height = 300;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Apply motion blur context filter
    if (vibrationBlur > 0) {
      ctx.filter = `blur(${vibrationBlur}px)`;
    } else {
      ctx.filter = 'none';
    }

    if (mosaicMode) {
      // Draw Albumentations 4-Quadrant Mosaic Mix representation
      // Quadrant 1: Road cross
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w / 2, h / 2);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(w / 4 - 5, h / 4 - 5, 10, 10); // Red pedestrian box

      // Quadrant 2: Forest path
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(w / 2, 0, w / 2, h / 2);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(w * 0.75 - 6, h / 4 - 3, 12, 6); // car box

      // Quadrant 3: Industrial site
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, h / 2, w / 2, h / 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(w / 4 - 8, h * 0.75 - 8, 16, 16); // Truck box

      // Quadrant 4: Residential parking
      ctx.fillStyle = '#111827';
      ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(w * 0.75 - 5, h * 0.75 - 5, 10, 10);

      // White borders divider of mosaic
      ctx.filter = 'none';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();

      // Labels
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('MOSAIC CHIP A', 10, 15);
      ctx.fillText('MOSAIC CHIP B', w / 2 + 10, 15);
      ctx.fillText('MOSAIC CHIP C', 10, h / 2 + 15);
      ctx.fillText('MOSAIC CHIP D', w / 2 + 10, h / 2 + 15);

    } else {
      // DRAW STANDARD SCENARIO ORIGINAL IMAGE (STREET GRAPHICS)
      ctx.fillStyle = '#0e1726';
      ctx.fillRect(0, 0, w, h);

      // Perspective Streets
      ctx.fillStyle = '#1d2433';
      ctx.beginPath();
      ctx.moveTo(w * 0.2, h);
      ctx.lineTo(w * 0.45, h * 0.3);
      ctx.lineTo(w * 0.55, h * 0.3);
      ctx.lineTo(w * 0.8, h);
      ctx.closePath();
      ctx.fill();

      // Buildings
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5, h * 0.2, w * 0.15, h * 0.75);
      ctx.fillRect(w - w * 0.15 - 5, h * 0.2, w * 0.15, h * 0.75);

      // Micro Small Targets represent (YOLO tiny candidates)
      const points = [
        { x: w * 0.48, y: h * 0.4, cls: 'car', color: '#10b981' },
         { x: w * 0.47, y: h * 0.45, cls: 'person', color: '#ef4444' },
        { x: w * 0.52, y: h * 0.38, cls: 'car', color: '#3b82f6' },
        { x: w * 0.35, y: h * 0.7, cls: 'truck', color: '#f59e0b' },
        { x: w * 0.65, y: h * 0.73, cls: 'person', color: '#ec4899' },
        { x: w * 0.5, y: h * 0.52, cls: 'person', color: '#ec4544' },
        { x: w * 0.44, y: h * 0.41, cls: 'person', color: '#ef4444' }
      ];

      points.forEach((pt) => {
        ctx.fillStyle = pt.color;
        // Bounding boxes
        const size = pt.cls === 'person' ? 4 : pt.cls === 'truck' ? 12 : 7;
        ctx.fillRect(pt.x, pt.y, size, size);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(pt.x, pt.y, size, size);
      });

      // Reset filter
      ctx.filter = 'none';

      // Sliced patch boundaries overlay (SAHI mode)
      const cols = sahiGridScale;
      const rows = sahiGridScale;
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)'; // SAHI purple grid
      ctx.lineWidth = 1;
      
      const patchW = w / cols;
      const patchH = h / rows;

      for (let i = 1; i < cols; i++) {
        // Vertical cuts
        ctx.beginPath();
        ctx.setLineDash([4, 4]);
        ctx.moveTo(i * patchW, 0);
        ctx.lineTo(i * patchW, h);
        ctx.stroke();

        // Horizontal slices
        ctx.beginPath();
        ctx.moveTo(0, i * patchH);
        ctx.lineTo(w, i * patchH);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Overlap highlights in yellow
      if (overlapRatio > 0) {
        ctx.strokeStyle = 'rgba(234, 179, 8, 0.25)'; // overlap tint
        ctx.lineWidth = patchW * overlapRatio;
        for (let i = 1; i < cols; i++) {
          ctx.strokeRect(i * patchW - (patchW * overlapRatio) / 2, 0, patchW * overlapRatio, h);
          ctx.strokeRect(0, i * patchH - (patchH * overlapRatio) / 2, w, patchH * overlapRatio);
        }
      }

      // Draw Patch Count Labels
      ctx.fillStyle = '#c084fc';
      ctx.font = 'bold 8px monospace';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Count dots in quadrant
          const pxMin = c * patchW;
          const pxMax = (c + 1) * patchW;
          const pyMin = r * patchH;
          const pyMax = (r + 1) * patchH;
          const count = points.filter(p => p.x >= pxMin && p.x <= pxMax && p.y >= pyMin && p.y <= pyMax).length;

          ctx.fillText(`Slice [${r},${c}] (Detections: ${count})`, c * patchW + 4, r * patchH + 11);
        }
      }
    }

  }, [altitudeWarp, vibrationBlur, mosaicMode, sahiGridScale, overlapRatio, selectedSample]);

  return (
    <div id="dataloader-container" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Visual Augmentations & Slices control */}
      <div className="space-y-6">
        {/* Dataset loader specs */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Layers className="text-purple-400 w-5 h-5" />
            <h3 className="font-sans font-medium text-slate-200 text-sm">Unified PyTorch Dataloaders</h3>
          </div>

          <div className="space-y-2.5">
            {DATALOADER_SAMPLES.map((sample) => {
              const active = sample.id === selectedSample.id;
              return (
                <div
                  key={sample.id}
                  onClick={() => setSelectedSample(sample)}
                  className={`p-3 rounded-lg border cursor-pointer transition ${active ? 'bg-slate-800 border-purple-500' : 'bg-slate-850 border-slate-800 hover:bg-slate-800'}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <p className={`font-mono text-xs font-bold leading-none ${active ? 'text-purple-400' : 'text-slate-200'}`}>
                      {sample.name}
                    </p>
                    <span className="text-[9px] font-mono bg-slate-950 border border-slate-850 px-2 py-0.5 rounded text-slate-500">
                      {sample.sourceDataset}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-450 leading-relaxed text-slate-400 line-clamp-2">
                    {sample.purpose}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Albumentations Slider controls */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Sliders className="text-purple-400 w-5 h-5" />
            <h3 className="font-sans font-medium text-slate-200 text-sm">Albumentations Augmenter</h3>
          </div>

          {/* Perspective warp */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-400">Altitude Perspective Warp</span>
              <span className="text-purple-400 font-bold">{altitudeWarp}°</span>
            </div>
            <input
              type="range"
              min="0"
              max="45"
              value={altitudeWarp}
              disabled={mosaicMode}
              onChange={(e) => setAltitudeWarp(parseInt(e.target.value))}
              className="w-full accent-purple-500 h-1 bg-slate-705 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-40"
            />
            <p className="text-[9px] text-slate-500">Simulates drone pitch rotations and camera tilting angles.</p>
          </div>

          {/* Motion blur */}
          <div className="space-y-1 pt-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-slate-400">Drone Motion Blur</span>
              <span className="text-purple-400 font-bold">{vibrationBlur} px</span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={vibrationBlur}
              onChange={(e) => setVibrationBlur(parseFloat(e.target.value))}
              className="w-full accent-purple-500 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-[9px] text-slate-500">Simulates high-speed UAV vibration and rotor wind shift distortion.</p>
          </div>

          {/* Mosaic mode select */}
          <div className="pt-2 border-t border-slate-800/60 flex justify-between items-center text-xs">
            <div>
              <p className="text-slate-350 font-medium text-slate-300">Mosaic 4-Image Mix-up</p>
              <p className="text-[9px] text-slate-500">Arranges 4 random aerial crops to avoid bias.</p>
            </div>
            <button
              onClick={() => setMosaicMode(!mosaicMode)}
              className={`px-3 py-1.5 text-[10px] rounded font-semibold border font-mono transition ${mosaicMode ? 'bg-purple-950 border-purple-500 text-purple-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'}`}
            >
              {mosaicMode ? 'MOSAIC_ACTIVE' : 'STANDARD'}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Visual Canvas Render & SAHI parameters settings */}
      <div className="lg:col-span-2 space-y-4">
        <div className="border border-slate-700 bg-slate-900 rounded-xl overflow-hidden shadow-xl flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-800">
          
          {/* Playground Canvas Viewer */}
          <div className="p-4 md:w-3/5 bg-slate-950 flex flex-col items-center justify-center space-y-3">
            <p className="text-[10px] font-mono text-purple-400 self-start">TACTICAL AUGMENTATION PREVIEW (ALBUMENTATIONS ENGINE)</p>
            
            {/* Interactive Dynamic Warp Wrapper */}
            <div
              className="bg-slate-900 p-2 rounded-lg border border-slate-800"
              style={{
                perspective: '500px',
              }}
            >
              <canvas
                ref={previewCanvasRef}
                className="rounded overflow-hidden bg-slate-950 transition-transform duration-200 shadow-2xl"
                style={{
                  transform: `rotateX(${altitudeWarp}deg)`,
                  transformStyle: 'preserve-3d',
                }}
              />
            </div>

            <div className="flex space-x-4 text-[10px] font-mono text-slate-500">
              <span className="flex items-center space-x-1">
                <span className="w-2 bg-[#ef4444] rounded-full h-2"></span>
                <span>Pedestrian</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2 bg-[#3b82f6] rounded-full h-2"></span>
                <span>Car</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2 bg-[#f59e0b] rounded-full h-2"></span>
                <span>Truck</span>
              </span>
            </div>
          </div>

          {/* SAHI patch configure parameters details */}
          <div className="p-5 md:w-2/5 md:bg-slate-900/40 space-y-4 text-xs">
            <div className="flex items-center space-x-2 pb-2 border-b border-slate-800">
              <Grid className="text-purple-400 w-4.5 h-4.5" />
              <h4 className="font-sans font-medium text-slate-200">SAHI Sliced Inference Setup</h4>
            </div>

            <div className="space-y-3 text-slate-350 text-slate-400 leading-relaxed text-[11px]">
              <p>
                <strong>The Tiny Object Crisis:</strong> Standard object detectors struggle when objects are smaller than 1% of the pixel canvas. Spliced Aided Hyper Inference (SAHI) slices the 4k image into overlapping patches. Detections are run on each patch separately, then merged with Non-Maximum Suppression (NMS).
              </p>
            </div>

            <div className="space-y-3.5 pt-2">
              {/* Grid scale patches size selection */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 text-xs">Slicing Grid Dimension</span>
                  <span className="font-mono font-bold text-purple-400">{sahiGridScale}x{sahiGridScale} Slices</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[2, 3, 4, 5].map((grid) => (
                    <button
                      key={grid}
                      disabled={mosaicMode}
                      onClick={() => setSahiGridScale(grid)}
                      className={`py-1 text-xs font-mono rounded border transition ${sahiGridScale === grid ? 'bg-purple-950 border-purple-500 text-purple-300 font-bold' : 'bg-slate-800 border-slate-700 text-slate-500 hover:bg-slate-750 disabled:opacity-40'}`}
                    >
                      {grid}x{grid}
                    </button>
                  ))}
                </div>
              </div>

              {/* Overlap size slider */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Patch Overlap Ratio</span>
                  <span className="font-mono text-purple-400 font-bold">{Math.round(overlapRatio * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="0.4"
                  step="0.05"
                  value={overlapRatio}
                  disabled={mosaicMode}
                  onChange={(e) => setOverlapRatio(parseFloat(e.target.value))}
                  className="w-full accent-purple-400 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer disabled:opacity-40"
                />
                <p className="text-[9px] text-slate-500">Prevents clipping objects spanning patch boundaries.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
