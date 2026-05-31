import { useState, useRef, useEffect } from 'react';
import Markdown from 'react-markdown';
import { Send, Terminal, Loader2, Sparkles, HelpCircle, AlertTriangle } from 'lucide-react';
import { ChatMessage, Target, MonitoringAlert } from '../types';

interface AssistantCopilotProps {
  activeScenarioId: string;
  alerts: MonitoringAlert[];
}

export default function AssistantCopilot({ activeScenarioId, alerts }: AssistantCopilotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hello! I am your **Aerial Guardian Copilot**. I have tapped into the drone feed dataloaders and Jetson CUDA optimizer metrics.

Feel free to ask me anything about:
1. **Multi-Object Tracking (MOT)**: Tuning Kalman filter parameters, camera motion compensation matrices, or ByteTrack vs BoT-SORT algorithms.
2. **Re-ID Associations**: Omni-Scale representation training, cosine-distance galleries, and managing cross-camera re-entry.
3. **Jetson Edge Optimization**: ONNX exportation, INT8 quantization calibration workflows, or writing high-performance GStreamer/DeepStream pipelines.
4. **Current Scenario Metrics**: Ask about detections or warning alarm violations.`,
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const [inputText, setInputText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Predefined tactical queries
  const SUGGESTIONS = [
    {
      title: 'DeepStream Pipeline',
      text: 'Draft a GStreamer DeepStream dual-model pipeline configuring YOLOv8 bounding boxes as primary detector and OSNet as secondary classifier on Jetson Orin Nano.'
    },
    {
      title: 'Tuning ByteTrack',
      text: 'How does ByteTrack parameter tuning differ between extremely dense crowds (DroneCrowd) and fast express highway vehicles (UAVDT)?'
    },
    {
      title: 'SAHI Small Objects',
      text: 'Provide a PyTorch script showing how to slice a 4K image with SAHI and do Non-Maximum Suppression (NMS) merging for UAV datasets.'
    }
  ];

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setLoading(true);

    try {
      // Assemble request payload context for Gemini
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
          scenarioId: activeScenarioId,
          trackingLog: {
            active_alerts: alerts.slice(0, 5),
            alerts_count: alerts.length,
          }
        }),
      });

      if (!response.ok) {
        throw new Error('Tactical communication channel failed.');
      }

      const data = await response.json();
      
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.content,
          timestamp: new Date(data.timestamp).toLocaleTimeString(),
        }
      ]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ **Tactical Relay Error:** Could not contact the surveillance brain. Please confirm the \`GEMINI_API_KEY\` is configured in your platform Secrets.

*Fallback suggestion:* You can configure the API Key inside the **Settings menu > Secrets** at the top bar.`,
          timestamp: new Date().toLocaleTimeString(),
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="assistant-copilot" className="border border-slate-700 bg-slate-900 rounded-xl overflow-hidden shadow-2xl flex flex-col h-[520px]">
      {/* Header telemetry details */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
        <div className="flex items-center space-x-2">
          <Terminal className="text-pink-400 w-4.5 h-4.5" />
          <div>
            <h3 className="font-sans font-medium text-slate-200 text-sm">Aerial Guardian Strategic Copilot</h3>
            <p className="text-[9px] font-mono text-slate-400 leading-none">Powered by Gemini 3.5 Flash</p>
          </div>
        </div>
        <div className="flex items-center space-x-1.5 font-mono text-[9px] text-slate-400">
          <Sparkles className="w-3.5 h-3.5 text-pink-500 fill-pink-500 animate-pulse" />
          <span>Surveillance AI Connected</span>
        </div>
      </div>

      {/* Message Timeline Scroller */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950 scrollbar-thin scrollbar-thumb-slate-800/80">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={index}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-xs leading-relaxed ${isUser ? 'bg-pink-700 text-white rounded-tr-none' : 'bg-slate-900 border border-slate-800 text-slate-300 rounded-tl-none'}`}
              >
                {/* Clean markdown layout container */}
                <div className="markdown-body prose prose-invert max-w-none text-slate-200 break-words space-y-1.5">
                  <Markdown>{msg.content}</Markdown>
                </div>
                
                <span className={`block text-[9px] mt-1.5 font-mono text-right ${isUser ? 'text-pink-300' : 'text-slate-500'}`}>
                  {msg.timestamp}
                </span>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center space-x-2 text-slate-500 text-xs font-mono py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-pink-400" />
            <span>Fusing drone logs and optimizing CUDA streams...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion pre-sets selection row */}
      {messages.length === 1 && (
        <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-900 flex flex-wrap gap-2 text-[10px]">
          {SUGGESTIONS.map((sug, i) => (
            <button
              key={i}
              onClick={() => handleSendMessage(sug.text)}
              className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded font-sans text-slate-350 transition text-left text-slate-400"
            >
              💡 <span className="font-semibold text-slate-300">{sug.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Message input field bar */}
      <div className="p-3 bg-slate-800 border-t border-slate-700">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputText);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
            placeholder="Type your surveillance query or pipeline build order..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-pink-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !inputText.trim()}
            className="p-2 bg-pink-700 hover:bg-pink-600 disabled:bg-slate-800 disabled:text-slate-600 transition rounded-lg text-white font-semibold flex items-center justify-center cursor-pointer"
          >
            <Send className="w-4 h-4 fill-current" />
          </button>
        </form>
      </div>
    </div>
  );
}
