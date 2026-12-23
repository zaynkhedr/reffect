import { describe, expect, it } from 'vitest';

describe('the host entry in a place with no page', () => {
  it('can be imported without a document or a window (the export worker has neither)', async () => {
    expect(typeof document).toBe('undefined');
    expect(typeof window).toBe('undefined');
    const host = await import('../../src/host');
    expect(typeof host.renderPlan).toBe('function');
    expect(typeof host.openVideoSource).toBe('function');
    expect(typeof host.capabilities).toBe('function');
  });
});
