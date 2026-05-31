export interface BoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ObjectClass = 'person' | 'car' | 'truck' | 'bicycle' | 'motorcycle';

export interface Target {
  id: number;
  class: ObjectClass;
  bbox: BoundingBox;
  confidence: number;
  velocity: [number, number];
  history: [number, number][]; // past center coordinates
  future: [number, number][];  // future center coordinates (prediction)
  reidScore?: number;
  reidConfirmed: boolean;
  baseId?: number; // Ground truth or reference ID for matching
  status: 'active' | 'occluded' | 're_entered' | 'lost';
  firstSeen: string;
  lastSeen: string;
  camera: string;
  color: string;
}

export interface Zone {
  id: string;
  name: string;
  polygon: [number, number][]; // scalable coordinates [0..100] percent
  allowedClasses: ObjectClass[];
  isActive: boolean;
}

export interface MonitoringAlert {
  id: string;
  timestamp: string;
  targetId: number;
  targetClass: ObjectClass;
  zoneId: string;
  zoneName: string;
  type: 'danger' | 'warning' | 'info';
  message: string;
  resolved: boolean;
}

export interface DeploymentProfile {
  name: string; // PyTorch, ONNX, TensorRT FP16, TensorRT INT8
  fps: number;
  latencyMs: number;
  accuracyMap: number;
  powerWatts: number;
  memoryMb: number;
}

export interface DataloaderSample {
  id: string;
  name: string;
  sourceDataset: 'VisDrone2019' | 'UAVDT' | 'PRAI-1581' | 'DroneCrowd';
  imageCount: number;
  defaultAltitude: 'Low' | 'Medium' | 'High' | 'Very High';
  purpose: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
