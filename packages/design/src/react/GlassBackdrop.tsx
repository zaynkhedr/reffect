/**
 * Frosted glass with depth, for a bar that content scrolls under: the blur grows in steps towards the top edge, so
 * that the content seems to sink as it passes. Put it first inside a positioned bar that has no background.
 */
export function GlassBackdrop() {
  return (
    <span aria-hidden className="glass-backdrop">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
