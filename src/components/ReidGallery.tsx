import { useState } from 'react';
import { Tag, Search, RefreshCw, Layers, ShieldCheck, HelpCircle, ArrowRightLeft, ShieldAlert } from 'lucide-react';
import { REID_GALLERY } from '../data';

interface ReidGalleryProps {
  reidConfidenceThreshold: number;
}

export default function ReidGallery({ reidConfidenceThreshold }: ReidGalleryProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeGallery, setActiveGallery] = useState(REID_GALLERY);
  const [selectedTarget, setSelectedTarget] = useState<typeof REID_GALLERY[0] | null>(REID_GALLERY[0]);
  const [matchLogs, setMatchLogs] = useState<string[]>([
    'OSNet-reid: Extracted 128-dim embedding for pedestrian detection ID #42',
    'Cosine Match: Similarity value 0.942 triggers positive correlation',
    'Association Engine: Successfully merged temporary track ID #109 into historical ID #42',
    'DeepStream-ReID: Latency took 4.12ms on TensorRT Jetson core'
  ]);

  const [simulatedQueryText, setSimulatedQueryText] = useState<string>('Red jacket');

  // Trigger manual gallery query simulation
  const handleSimulateReidMatching = () => {
    let message = '';
    const similarityScore = +(0.85 + Math.random() * 0.12).toFixed(3);
    const passed = similarityScore >= reidConfidenceThreshold;

    if (simulatedQueryText.trim() === '') {
      message = `Query error: Visual text search cannot be blank.`;
    } else if (simulatedQueryText.toLowerCase().includes('red') || simulatedQueryText.toLowerCase().includes('jacket')) {
      message = `Query MATCH: Target OSNet ID #42 matches search "${simulatedQueryText}" (Similarity: ${similarityScore}, ${passed ? 'REID_CONFIRMED' : 'REID_DENIED_UNDER_THRESHOLD'})`;
    } else {
      message = `Query SCAN: Scanned gallery elements, highest target similarity was ID #201 (Similarity: 0.612, REID_NOT_CONFIRMED)`;
    }

    setMatchLogs((prev) => [message, ...prev]);
  };

  const filteredGallery = activeGallery.filter(
    (item) =>
      item.class.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.visualSignature.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.targetId.toString().includes(searchTerm)
  );

  return (
    <div id="reid-gallery-container" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Association Pipeline Explanation & Match timeline logs */}
      <div className="space-y-6">
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Layers className="text-pink-400 w-5 h-5" />
            <h3 className="font-sans font-medium text-slate-200 text-sm">Aerial Re-ID Pipeline</h3>
          </div>
          
          <div className="space-y-3 text-xs leading-relaxed text-slate-350 text-slate-400">
            <p>
              UAV Surveillance encounters extreme tracking challenges: sudden zoom changes, foliage occlusions, and camera switching. Traditional motion-only tracker (Kalman Filter) fails when objects disappear.
            </p>
            <p className="border-l-2 border-pink-500 pl-2 text-slate-300">
              <strong>Our Solution: Omni-Scale Network (OSNet).</strong> Whenever a bounding box loses tracking: its final 128-dimensional embedding is stored in the gallery database. Upon new detections, candidate crops are extracted and matched using Cosine Similarity.
            </p>
            <p>
              If similarity qualifies above threshold, the tracker merges tracks cleanly, maintaining continuous ID assignments across severe cuts.
            </p>
          </div>

          <div className="pt-2">
            <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-mono text-pink-400 font-bold">OSNet Feature Vector extraction:</span>
              <div className="font-mono text-[9px] text-slate-500 line-clamp-3 leading-tight select-all cursor-pointer bg-slate-900 p-1.5 rounded border border-slate-950">
                [+0.2114, -0.0512, +0.7811, -0.4201, +0.1004, -0.9912, +0.3456, -0.0123, +0.6781, -0.3341, +0.0112, -0.1124, +0.5512, -0.2223]
              </div>
              <p className="text-[9px] text-slate-500 text-right font-mono">128-dim dense embedding vector</p>
            </div>
          </div>
        </div>

        {/* Semantic Visual Query Playground */}
        <div className="border border-slate-700 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <ArrowRightLeft className="text-cyan-400 w-5 h-5" />
            <h3 className="font-sans font-medium text-slate-200 text-sm">Semantic Retrieval & Matcher</h3>
          </div>

          <div className="space-y-3">
            <p className="text-xs text-slate-400 leading-tight">
              Test semantic search index matches. Type visual cues seen in the clip (e.g. "Red jacket" or "Blue sedan").
            </p>
            
            <div className="space-y-1.5">
              <input
                type="text"
                value={simulatedQueryText}
                onChange={(e) => setSimulatedQueryText(e.target.value)}
                placeholder="Type visual cues (e.g., Red jacket)"
                className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <button
              onClick={handleSimulateReidMatching}
              className="w-full py-2 bg-pink-700 hover:bg-pink-600 transition text-white text-xs font-semibold rounded-lg shadow"
            >
              Examine Cosine Database
            </button>
          </div>

          {/* Cosine Retrieval Logs */}
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 h-32 overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-slate-800">
            <p className="text-[10px] font-mono text-cyan-400 border-b border-slate-850 pb-1">RETRIEVAL ENGINE LIVE INDEX</p>
            {matchLogs.map((log, index) => {
              const isMatch = log.includes('MATCH');
              return (
                <p key={index} className={`font-mono text-[10px] leading-relaxed ${isMatch ? 'text-emerald-400 font-bold' : 'text-slate-500'}`}>
                  ❯ {log}
                </p>
              );
            })}
          </div>
        </div>
      </div>

      {/* Gallery List Column */}
      <div className="lg:col-span-2 space-y-4">
        {/* Search controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900 border border-slate-700 p-4 rounded-xl shadow-xl">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by ID, visual signatures, or class..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-pink-500"
            />
          </div>
          <div className="flex items-center space-x-1.5 text-xs text-slate-400 select-none bg-slate-950 px-3 py-2 border border-slate-800 rounded-lg">
            <Layers className="w-3.5 h-3.5 text-pink-500" />
            <span>Threshold constraint: </span>
            <strong className="text-emerald-400 font-mono font-bold">{reidConfidenceThreshold}</strong>
          </div>
        </div>

        {/* Gallery grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredGallery.length === 0 ? (
            <div className="sm:col-span-2 py-16 text-center border border-slate-800 rounded-xl bg-slate-900/40">
              <p className="text-sm text-slate-500">No matching Re-ID signatures found in the Cosine Gallery.</p>
            </div>
          ) : (
            filteredGallery.map((item) => {
              const active = selectedTarget?.targetId === item.targetId;
              const isTracking = item.status.includes('Tracking');
              return (
                <div
                  key={item.targetId}
                  onClick={() => setSelectedTarget(item)}
                  className={`p-4 rounded-xl border cursor-pointer transition flex flex-col justify-between ${active ? 'bg-slate-805 border-pink-500 shadow-xl shadow-pink-500/5 bg-slate-900' : 'bg-slate-900 border-slate-755 hover:bg-slate-800 border-slate-800'}`}
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded bg-slate-850 flex items-center justify-center border border-slate-700 font-mono text-xs text-slate-350">
                          {item.class === 'person' ? '👤' : item.class === 'car' ? '🚗' : '🚚'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-200">Global ID #{item.targetId}</p>
                          <p className="text-[10px] text-slate-500 capitalize">{item.class}</p>
                        </div>
                      </div>

                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${isTracking ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40' : item.status.includes('Occluded') ? 'bg-amber-950 text-amber-400 border border-amber-800/40' : 'bg-rose-950 text-rose-400 border border-rose-900/40'}`}>
                        {item.status}
                      </span>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <p className="text-slate-400 font-sans leading-relaxed">
                        <strong className="text-slate-200">Signature:</strong> {item.visualSignature}
                      </p>
                      <p className="text-slate-500 font-mono text-[10px]">
                        <strong>Cosine Match:</strong> {(item.matchingConfidence * 100).toFixed(1)}% | {item.model}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 mt-3 flex justify-between items-center text-[10px] font-mono text-slate-500">
                    <span>First Seen: {item.timeFirstSeen}</span>
                    <span>Last Seen: {item.timeLastSeen}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected target detail matrix expansion */}
        {selectedTarget && (
          <div className="border border-slate-700 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <Tag className="text-pink-500 w-4.5 h-4.5" />
                <h4 className="font-sans font-medium text-slate-200 text-sm">Deep Association Matrix — ID #{selectedTarget.targetId}</h4>
              </div>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 border border-slate-800 rounded">
                UID_BASE_{selectedTarget.baseId * 10}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 space-y-1">
                <p className="text-slate-500">Visual Feature Matching Info</p>
                <p className="text-slate-200 font-sans leading-relaxed text-[11px]">
                  {selectedTarget.visualSignature}
                </p>
                <p className="text-slate-500 mt-1">Status: {selectedTarget.status}</p>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 space-y-1">
                <p className="text-slate-500">Extracted Local Embeddings</p>
                <p className="font-mono text-emerald-400 text-[10px] break-all leading-relaxed">
                  {selectedTarget.featureVectorSample}
                </p>
                <p className="text-slate-500 mt-1">Cosine confidence: {selectedTarget.matchingConfidence}</p>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850 space-y-2 h-full flex flex-col justify-between">
                <div>
                  <p className="text-slate-500">UAV Camera Origin</p>
                  <p className="text-slate-200 font-mono font-bold leading-normal text-sm">{selectedTarget.camera}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500">Deployment pipeline anchor model:</p>
                  <p className="text-[10px] text-pink-400 font-mono">{selectedTarget.model}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
