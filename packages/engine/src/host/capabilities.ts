import { canvasFilter } from './render';

/** What this browser can do for the engine and the apps around it. Cheap to call; nothing is probed beyond the existence of APIs. */
export interface Capabilities {
  videoDecoder: boolean;
  videoEncoder: boolean;
  audioEncoder: boolean;
  offscreenCanvas: boolean;
  worker: boolean;
  /** CSS filters on canvas (Safari cannot yet): blur, brightness, ... */
  canvasFilter: boolean;
  /** The browser can ask where to save a file, and can open files in a way that lets a project link to them. */
  fileSavePicker: boolean;
  fileOpenPicker: boolean;
  secureContext: boolean;
  /** Everything needed to export in a worker: encoders, offscreen drawing, workers. */
  workerExport: boolean;
}

const has = (name: string): boolean => typeof (globalThis as Record<string, unknown>)[name] !== 'undefined';

export function capabilities(): Capabilities {
  const videoEncoder = has('VideoEncoder') && has('VideoFrame');
  const offscreenCanvas = has('OffscreenCanvas');
  const worker = has('Worker');
  return {
    videoDecoder: has('VideoDecoder'),
    videoEncoder,
    audioEncoder: has('AudioEncoder') && has('AudioData'),
    offscreenCanvas,
    worker,
    canvasFilter: canvasFilter(),
    fileSavePicker: has('showSaveFilePicker'),
    fileOpenPicker: has('showOpenFilePicker'),
    secureContext: (globalThis as { isSecureContext?: boolean }).isSecureContext === true,
    workerExport: videoEncoder && offscreenCanvas && worker,
  };
}
