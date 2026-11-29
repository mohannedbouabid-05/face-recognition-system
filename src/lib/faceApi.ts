import * as faceapi from 'face-api.js';

let modelsLoaded = false;

export async function loadModels(): Promise<void> {
  if (modelsLoaded) return;
  const MODEL_URL = '/models';
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  modelsLoaded = true;
}

export async function getFaceDescriptor(
  input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
): Promise<Float32Array | null> {
  const detection = await faceapi
    .detectSingleFace(input, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks(true)
    .withFaceDescriptor();
  return detection ? detection.descriptor : null;
}

export function descriptorDistance(a: number[], b: number[]): number {
  return faceapi.euclideanDistance(a, b);
}

export function findBestMatch(
  queryDescriptor: number[],
  labeled: { id: string; descriptor: number[] }[]
): { id: string; distance: number } | null {
  if (!labeled.length) return null;
  let best = { id: '', distance: Infinity };
  for (const entry of labeled) {
    const dist = descriptorDistance(queryDescriptor, entry.descriptor);
    if (dist < best.distance) {
      best = { id: entry.id, distance: dist };
    }
  }
  return best;
}
