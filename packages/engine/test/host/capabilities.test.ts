import { afterEach, describe, expect, it, vi } from 'vitest';
import { capabilities } from '../../src/host/capabilities';

afterEach(() => vi.unstubAllGlobals());

describe('capabilities', () => {
  it('reports nothing where nothing exists', () => {
    const c = capabilities();
    expect(c.videoEncoder).toBe(false);
    expect(c.workerExport).toBe(false);
    expect(c.canvasFilter).toBe(false);
  });

  it('allows worker export only with encoders, offscreen drawing and workers together', () => {
    vi.stubGlobal('VideoEncoder', class {});
    vi.stubGlobal('VideoFrame', class {});
    vi.stubGlobal('Worker', class {});
    expect(capabilities().workerExport).toBe(false); // no OffscreenCanvas yet
    vi.stubGlobal('OffscreenCanvas', class {});
    expect(capabilities().workerExport).toBe(true);
    vi.stubGlobal('Worker', undefined);
    expect(capabilities().workerExport).toBe(false);
  });

  it('needs both the encoder and its frame type for video, and both for audio', () => {
    vi.stubGlobal('VideoEncoder', class {});
    expect(capabilities().videoEncoder).toBe(false);
    vi.stubGlobal('VideoFrame', class {});
    expect(capabilities().videoEncoder).toBe(true);
    vi.stubGlobal('AudioEncoder', class {});
    expect(capabilities().audioEncoder).toBe(false);
    vi.stubGlobal('AudioData', class {});
    expect(capabilities().audioEncoder).toBe(true);
  });

  it('sees the file pickers and the secure context', () => {
    vi.stubGlobal('showSaveFilePicker', () => undefined);
    vi.stubGlobal('isSecureContext', true);
    const c = capabilities();
    expect(c.fileSavePicker).toBe(true);
    expect(c.fileOpenPicker).toBe(false);
    expect(c.secureContext).toBe(true);
  });
});
