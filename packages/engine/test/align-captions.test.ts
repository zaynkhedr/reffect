import { describe, expect, it } from 'vitest';
import { alignInFrame, parseCaptions } from '../src';

const none = { top: 0, right: 0, bottom: 0, left: 0 };

describe('alignInFrame', () => {
  const frame = { w: 1000, h: 2000 };
  const box = { w: 200, h: 100 };
  it('puts the box inside a corner', () => expect(alignInFrame(frame, box, 'left', 'top', none)).toEqual({ x: -0.4, y: -0.475 }));
  it('keeps the margins', () => expect(alignInFrame(frame, box, 'right', 'bottom', { ...none, right: 50, bottom: 100 })).toEqual({ x: 0.35, y: 0.425 }));
  it('centres between unequal margins', () => expect(alignInFrame(frame, box, 'center', 'middle', { ...none, left: 100 })).toEqual({ x: 0.05, y: 0 }));
  it('measures a turned box', () => expect(alignInFrame(frame, box, 'left', 'middle', none, 90).x).toBeCloseTo(-0.45));
});

describe('parseCaptions', () => {
  it('reads SubRip', () => {
    const srt = '1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>Hello</i>\r\n\r\n2\r\n00:00:02,000 --> 00:00:03,000\r\nWorld';
    expect(parseCaptions(srt)).toEqual([{ start: 1_000_000, duration: 1_000_000, text: 'Hello' }, { start: 2_000_000, duration: 1_000_000, text: 'World' }]);
  });
  it('reads WebVTT without hours', () => expect(parseCaptions('WEBVTT\n\n00:01.000 --> 00:02.000\nHi')).toEqual([{ start: 1_000_000, duration: 1_000_000, text: 'Hi' }]));
  it('times plain lines one after another', () => {
    const cues = parseCaptions('One\n\nTwo', 5_000_000);
    expect(cues.map((c) => c.start)).toEqual([5_000_000, 6_200_000]);
  });
});
