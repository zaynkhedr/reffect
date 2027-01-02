// Browser-only code, entry "@diamotion/engine/host". Needs WebCodecs, OffscreenCanvas and DOM types.
export { openVideoSource, type VideoSource } from './source';
export { decodeStream, type StreamOptions } from './stream';
export { generateThumbnails, drawUpright, type Thumbnail, type ThumbnailOptions } from './thumbnails';
export { WebCodecsDecoderPort } from './webcodecs-port';
export type { PictureFrame } from './picture';
export { capabilities, type Capabilities } from './capabilities';
export { drawWatermark, watermarkRect, type Watermark, type WatermarkCorner } from './watermark';
export { renderPlan, textBox, fontOf, canvasFilter, type Canvas2D } from './render';
export {
  acquireRenderer, Renderer, FALLBACK_REASON, probeGpu, isSoftwareGpu, probeWebCodecs, parseUserAgent, FrameStats,
  type RendererKind, type RendererState, type RendererOptions, type RendererContext, type GpuInfo,
  type DecoderInfo, type DecoderMode, type WebCodecsProbe, type FrameTiming, type PlatformInfo,
} from './diagnostics';
