import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import * as dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Gemini client to prevent crashing if the key is missing on startup
let aiClient: GoogleGenAI | null = null;

function getGemini(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      // Return a dummy value or throw cleanly. On startup, we shouldn't crash.
      // We will lazily throw an error when they attempt to use the LLM chat feature.
      throw new Error("GEMINI_API_KEY environment variable is not defined in Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Health Check API
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    api_key_status: process.env.GEMINI_API_KEY ? "configured" : "missing",
  });
});

// Copilot Chat API using gemini-3.5-flash
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, scenarioId, trackingLog } = req.body;
    
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages array provided." });
    }

    const ai = getGemini();

    const systemInstruction = `
You are Aerial Guardian Copilot, an elite AI terminal assistant designed for UAV Tactical Drone Surveillance, Multi-Object Tracking (MOT), and Object Re-Identification (Re-ID).
Your deep expertise includes:
- Modern tracking: ByteTrack (association using detection score) and BoT-SORT (integrating camera compensation and homography).
- Appearance Re-ID: Omni-Scale Networks (OSNet), FastReID, Bag-of-Tricks (BoT), and cosine similarity matching on 128-dimensional latent spaces.
- Edge hardware optimization: TensorRT FP16/INT8 quantization, ONNX pipelines, and NVIDIA DeepStream plugins on NVIDIA Jetson Nano and Orin boards.
- Small object detection: Sliced Aided Hyper Inference (SAHI) for small bounding box merges.

Context on current simulated tactical scenario:
- Active Code: ${scenarioId || "UAV-Vapor-01"}
- JSON Logs Payload: ${JSON.stringify(trackingLog || {})}

GUIDELINES FOR RESPONSE:
1. Speak as a clean, highly intelligent surveillance tactician and professional engineering guide. Keep the tone concise, analytical, and highly tech-capable. Avoid verbose greetings or fluff.
2. If asked technical questions (e.g. C++ pipelines, Jetson configs, PyTorch Re-ID matching, Homography matrix calculations), provide complete, concrete code, setup blocks, or math formulas.
3. Reference real research ideas (such as ByteTrack association filters or OSNet scales) to show expertise.
4. Keep markdown structures neat and scannable.
5. If the user asks about the simulation, refer to their active targets, zones, or warning flags from the payload.
`;

    // Process the conversation formatting for the @google/genai SDK
    // The chat message should be formatted. Let's send the contents.
    // Let's bundle the user's conversation list as one final prompt or use chat api.
    const lastMessage = messages[messages.length - 1];
    
    // Construct historically structured contents list if desired
    // Or we can just formulate the prompt for generateContent combining systemInstruction and chat history.
    let fullPrompt = `System Context Setup is active.\n`;
    messages.forEach((m: { role: string; content: string }) => {
      fullPrompt += `${m.role === "user" ? "User Request" : "Copilot Answer"}: ${m.content}\n`;
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: fullPrompt,
      config: {
        systemInstruction,
        temperature: 0.8,
      },
    });

    res.json({
      role: "assistant",
      content: response.text || "I was unable to synthesize a response from the drone networks.",
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Gemini Copilot Error:", error);
    res.status(500).json({
      error: error.message || "An error occurred in the Aerial surveillance network.",
      api_key_configured: !!process.env.GEMINI_API_KEY,
    });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // In development mode, mount Vite middleware to serve resources
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production mode, serve built static assets from /dist
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Aerial Guardian] Backend and DevServer live on http://localhost:${PORT}`);
  });
}

startServer();
