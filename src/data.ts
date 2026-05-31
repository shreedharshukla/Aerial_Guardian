import { Target, Zone, DeploymentProfile, DataloaderSample, ObjectClass } from './types';

export const SCENARIOS = [
  {
    id: 'visdrone-crossing',
    name: 'VisDrone Intersection AI-04',
    location: 'Intersection B3, Tianjin City',
    description: 'High-density multi-object tracking (vehicles & pedestrians) from a 120m medium altitude hover. Features multiple static occlusions (trees, traffic lights, and street signs).',
    dataset: 'VisDrone2019',
    fps: 30,
    duration: 300, // frames
    altitude: '120m',
    sensor: 'Zenmuse H20T (4K@30)',
    restrictedZoneName: 'Restricted Pedestrian Cross',
  },
  {
    id: 'uavdt-highway',
    name: 'UAVDT Express Corridor',
    location: 'Route 66 Corridor North',
    description: 'Fast vehicle tracking with high drone ego-motion (tilting, zooming, panning). Demonstrates Camera Motion Compensation (CMC) and global homography stabilization.',
    dataset: 'UAVDT',
    fps: 25,
    duration: 300,
    altitude: '80m (Dynamic)',
    sensor: 'Sony IMX378 gimbal',
    restrictedZoneName: 'Express Toll Violation Zone',
  },
  {
    id: 'prai-park',
    name: 'PRAI Personnel Re-ID',
    location: 'Vibrant Park East Plaza',
    description: 'Multi-camera flight surveillance focused on pedestrian tracking across camera cuts and severe tree occlusion. Tests OSNet appearance embeddings on re-entry matching.',
    dataset: 'PRAI-1581',
    fps: 30,
    duration: 300,
    altitude: '45m (Low Altitude)',
    sensor: 'FLIR Duo Pro R',
    restrictedZoneName: 'VIP Lawn Outer Ring',
  },
  {
    id: 'dronecrowd-festival',
    name: 'DroneCrowd Dense Plaza',
    location: 'Metropolitan Square Mainstage',
    description: 'Densely packed crowd tracking from a high angle. Individual persons are extremely small (8-15px). Demonstrates SAHI (Sliced Inference) patching and spatial NMS merging.',
    dataset: 'DroneCrowd',
    fps: 15,
    duration: 300,
    altitude: '160m (High Altitude)',
    sensor: 'Hasselblad L1D-20c',
    restrictedZoneName: 'Stage Backstage Access',
  },
];

export const DEPLOYMENT_PROFILES: DeploymentProfile[] = [
  {
    name: 'PyTorch (FP32 Core)',
    fps: 7.4,
    latencyMs: 135.2,
    accuracyMap: 48.7,
    powerWatts: 14.8,
    memoryMb: 2450,
  },
  {
    name: 'ONNX Runtime',
    fps: 16.2,
    latencyMs: 61.7,
    accuracyMap: 48.5,
    powerWatts: 15.1,
    memoryMb: 1120,
  },
  {
    name: 'TensorRT (FP16 Engine)',
    fps: 36.8,
    latencyMs: 27.1,
    accuracyMap: 48.2,
    powerWatts: 9.8,
    memoryMb: 680,
  },
  {
    name: 'TensorRT (INT8 Quantized)',
    fps: 59.4,
    latencyMs: 16.8,
    accuracyMap: 47.6,
    powerWatts: 8.2,
    memoryMb: 520,
  },
];

export const DATALOADER_SAMPLES: DataloaderSample[] = [
  {
    id: 'dt-visdrone',
    name: 'Visdrone-2019-S',
    sourceDataset: 'VisDrone2019',
    imageCount: 6471,
    defaultAltitude: 'Medium',
    purpose: 'Object detection fine-tuning for UAV-specific viewing angles and small targets.',
  },
  {
    id: 'dt-uavdt',
    name: 'UAV-Benchmark-MOT',
    sourceDataset: 'UAVDT',
    imageCount: 2382,
    defaultAltitude: 'Low',
    purpose: 'Kalman filtering and Camera Motion Compensation under extreme drone altitude panning.',
  },
  {
    id: 'dt-prai',
    name: 'PRAI-ReID-1581',
    sourceDataset: 'PRAI-1581',
    imageCount: 15810,
    defaultAltitude: 'High',
    purpose: 'Person re-identification featuring high-altitude appearance matching and clothing-centric models.',
  },
  {
    id: 'dt-crowd',
    name: 'DroneCrowd-Val',
    sourceDataset: 'DroneCrowd',
    imageCount: 1120,
    defaultAltitude: 'Very High',
    purpose: 'Tiny crowd modeling and Sliced Inference validation under high spatial noise.',
  },
];

// Helper to generate coordinates path simulating targets
export function generateScenarioTracks(scenarioId: string, totalFramesCount: number = 300): Target[] {
  const targets: Target[] = [];
  const baseSeed = scenarioId === 'visdrone-crossing' ? 100 : scenarioId === 'uavdt-highway' ? 200 : scenarioId === 'prai-park' ? 300 : 400;

  if (scenarioId === 'visdrone-crossing') {
    // Target 1: A vehicle passing through the intersection
    targets.push(createTarget(
      baseSeed + 1, 'car', 45, 10, totalFramesCount, [0, -1], '#3b82f6', [
        [45, 10], [50, 40], [55, 75], [60, 95]
      ]
    ));

    // Target 2: A pedestrian crossing near the warning zone
    targets.push(createTarget(
      baseSeed + 2, 'person', 20, 30, totalFramesCount, [0.3, 0.4], '#ef4444', [
        [15, 35], [20, 42], [28, 55], [30, 65], [32, 75], [35, 90]
      ]
    ));

    // Target 3: Truck turning
    targets.push(createTarget(
      baseSeed + 3, 'truck', 78, 20, totalFramesCount, [-0.5, 0.8], '#10b981', [
        [78, 20], [70, 40], [60, 55], [50, 68], [35, 75], [10, 80]
      ]
    ));

    // Target 4: Person near boundary (crossing in/out)
    targets.push(createTarget(
      baseSeed + 4, 'person', 85, 80, totalFramesCount, [-0.4, -0.4], '#f59e0b', [
        [85, 80], [75, 75], [68, 70], [60, 65], [52, 60], [45, 55]
      ]
    ));
  } else if (scenarioId === 'uavdt-highway') {
    // Fast-moving highway cars
    targets.push(createTarget(
      baseSeed + 1, 'car', 10, 48, totalFramesCount, [3.5, 0], '#3b82f6', [
        [10, 48], [30, 48], [55, 48], [80, 48], [95, 48]
      ]
    ));
    targets.push(createTarget(
      baseSeed + 2, 'car', 90, 52, totalFramesCount, [-3.0, 0], '#10b981', [
        [90, 52], [70, 52], [45, 52], [25, 52], [5, 52]
      ]
    ));
    targets.push(createTarget(
      baseSeed + 3, 'truck', 25, 45, totalFramesCount, [2.0, 0], '#84cc16', [
        [25, 45], [40, 45], [60, 45], [75, 45], [92, 45]
      ]
    ));
  } else if (scenarioId === 'prai-park') {
    // Re-ID target: Person #42 who starts tracking, undergoes occlusion, and triggers re-ID!
    // We name him specifically targetId: 42 to match the OSNet case.
    targets.push({
      id: 42,
      class: 'person',
      bbox: { x: 40, y: 15, w: 2.5, h: 4 },
      confidence: 0.92,
      velocity: [0.3, 0.8],
      color: '#ed64a6',
      status: 'active',
      firstSeen: '07:42:01',
      lastSeen: '07:44:32',
      camera: 'UAV-01-A',
      reidScore: 1.0,
      reidConfirmed: true,
      baseId: 42,
      history: Array.from({ length: 15 }, (_, i) => [40 - i * 0.4, 15 - i * 0.3]),
      future: Array.from({ length: 10 }, (_, i) => [40 + i * 0.4, 15 + i * 0.8]),
    });

    // Person #43 (regular person)
    targets.push(createTarget(
      343, 'person', 15, 60, totalFramesCount, [0.5, -0.2], '#8b5cf6', [
        [15, 60], [25, 56], [35, 52], [45, 48], [55, 44]
      ]
    ));

    // Person #44 (occluded and re-enters later)
    targets.push(createTarget(
      344, 'person', 65, 30, totalFramesCount, [0, 0.4], '#06b6d4', [
        [65, 30], [65, 45], [65, 75], [65, 90]
      ]
    ));
  } else {
    // DroneCrowd: tiny small dots, demonstrating SAHI Slices
    const classes: ObjectClass[] = ['person', 'person', 'person', 'car'];
    const colors = ['#f43f5e', '#ec4899', '#ec4899', '#3b82f6'];
    for (let i = 0; i < 20; i++) {
      const cls = classes[i % classes.length];
      const startX = 15 + (i * 4.3) % 70;
      const startY = 10 + (i * 5.1) % 80;
      const spdX = 0.05 + (i % 3) * 0.02;
      const spdY = 0.04 + (i % 2) * 0.03;
      targets.push({
        id: baseSeed + i,
        class: cls,
        bbox: {
          x: startX,
          y: startY,
          w: cls === 'car' ? 2.5 : 1.2,
          h: cls === 'car' ? 3.5 : 2.0
        },
        confidence: 0.72 + (i % 5) * 0.05,
        velocity: [spdX, spdY],
        color: colors[i % colors.length],
        status: i % 7 === 0 ? 'occluded' : 'active',
        firstSeen: '10:14:15',
        lastSeen: '10:15:30',
        camera: 'UAV-04-H',
        reidConfirmed: i % 4 === 0,
        history: Array.from({ length: 8 }, (_, idx) => [startX - idx * spdX * 2, startY - idx * spdY * 2]),
        future: Array.from({ length: 6 }, (_, idx) => [startX + idx * spdX * 2, startY + idx * spdY * 2]),
      });
    }
  }

  return targets;
}

function createTarget(
  id: number,
  cls: ObjectClass,
  x: number,
  y: number,
  maxFrames: number,
  velocity: [number, number],
  color: string,
  waypoints: [number, number][]
): Target {
  // Linear interpolation along waypoints to make historical line
  const history: [number, number][] = [...waypoints];
  const lastPt = waypoints[waypoints.length - 1] || [x, y];
  // build micro future path
  const future: [number, number][] = [];
  for (let i = 1; i <= 8; i++) {
    future.push([lastPt[0] + i * velocity[0] * 1.5, lastPt[1] + i * velocity[1] * 1.5]);
  }

  return {
    id,
    class: cls,
    bbox: {
      x,
      y,
      w: cls === 'person' ? 3 : cls === 'car' ? 6 : cls === 'truck' ? 8 : 4,
      h: cls === 'person' ? 5 : cls === 'car' ? 4 : cls === 'truck' ? 5 : 4
    },
    confidence: 0.85 + (id % 15) * 0.01,
    velocity,
    history,
    future,
    reidConfirmed: id % 3 === 0,
    status: 'active',
    firstSeen: '08:12:10',
    lastSeen: '08:14:25',
    camera: 'UAV-01-A',
    color
  };
}

// Generate Restricted Zones for each scenario
export function getScenarioZones(scenarioId: string): Zone[] {
  if (scenarioId === 'visdrone-crossing') {
    return [
      {
        id: 'zone-pedestrian-cross',
        name: 'Restricted Pedestrian Cross',
        polygon: [[15, 45], [40, 45], [40, 80], [15, 80]],
        allowedClasses: ['car', 'truck'],
        isActive: true,
      },
      {
        id: 'zone-intersection-core',
        name: 'VIP Direct Air Corridor',
        polygon: [[50, 20], [80, 20], [80, 50], [50, 50]],
        allowedClasses: [],
        isActive: true,
      }
    ];
  } else if (scenarioId === 'uavdt-highway') {
    return [
      {
        id: 'zone-highway-toll',
        name: 'Express Toll Violation Zone',
        polygon: [[45, 0], [55, 0], [55, 100], [45, 100]],
        allowedClasses: ['car'],
        isActive: true,
      }
    ];
  } else if (scenarioId === 'prai-park') {
    return [
      {
        id: 'zone-plaza-reid',
        name: 'VIP Lawn Outer Ring',
        polygon: [[30, 10], [55, 10], [55, 45], [30, 45]],
        allowedClasses: [],
        isActive: true,
      }
    ];
  } else {
    return [
      {
        id: 'zone-festival-backstage',
        name: 'Stage Backstage Access',
        polygon: [[0, 0], [30, 0], [30, 30], [0, 30]],
        allowedClasses: [],
        isActive: true,
      }
    ];
  }
}

// OSNet Features crop simulation gallery database
export const REID_GALLERY = [
  {
    targetId: 42,
    baseId: 42,
    class: 'person',
    confidence: 0.94,
    camera: 'UAV-01-A',
    timeFirstSeen: '07:42:01',
    timeLastSeen: '07:44:32',
    status: '🟡 Occluded',
    model: 'OSNet (Omni-Scale)',
    featureVectorSample: '[-0.12, 0.45, -0.78, ..., 0.31, -0.05, 0.62]',
    matchingConfidence: 0.942,
    visualSignature: 'Red jacket, dark trousers, black backpack, 1.76m height',
    scenarioId: 'prai-park',
  },
  {
    targetId: 102,
    baseId: 102,
    class: 'car',
    confidence: 0.88,
    camera: 'UAV-01-A',
    timeFirstSeen: '08:12:10',
    timeLastSeen: '08:13:58',
    status: '🔴 Out of Camera',
    model: 'ResNet50-BoT',
    featureVectorSample: '[0.51, -0.22, 0.11, ..., -0.58, 0.91, -0.04]',
    matchingConfidence: 0.881,
    visualSignature: 'Blue sedan, steel alloy rims, sunroof, high aspect ratio',
    scenarioId: 'visdrone-crossing',
  },
  {
    targetId: 103,
    baseId: 103,
    class: 'truck',
    confidence: 0.91,
    camera: 'UAV-01-A',
    timeFirstSeen: '08:12:15',
    timeLastSeen: '08:14:10',
    status: '🟢 Tracking',
    model: 'OSNet-IBN',
    featureVectorSample: '[-0.05, 0.88, -0.23, ..., 0.14, 0.44, 0.10]',
    matchingConfidence: 0.915,
    visualSignature: 'White container rig, silver trailer bumper, commercial decal',
    scenarioId: 'visdrone-crossing',
  },
  {
    targetId: 201,
    baseId: 201,
    class: 'car',
    confidence: 0.95,
    camera: 'UAV-02-H',
    timeFirstSeen: '09:01:44',
    timeLastSeen: '09:03:12',
    status: '🟢 Tracking',
    model: 'OSNet',
    featureVectorSample: '[0.34, 0.12, -0.99, ..., -0.12, 0.65, 0.83]',
    matchingConfidence: 0.954,
    visualSignature: 'Grey pickup truck, dual rear tires, active load bed tarp',
    scenarioId: 'uavdt-highway',
  }
];
