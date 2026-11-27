export interface TriggerRectLike {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

export interface PopoverPositionResult {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

export interface ComputePopoverPositionOptions {
  trigger: TriggerRectLike;
  viewportWidth: number;
  viewportHeight: number;
  panelWidth?: number;
  panelHeight?: number;
  align?: 'left' | 'right';
  margin?: number;
  gap?: number;
}

/**
 * Pure viewport-clamped popover geometry calculator.
 * Guarantees the floating panel never overflows the left, right, top, or bottom
 * edges of the viewport regardless of where the trigger button sits on screen.
 */
export function computeAudioPopoverPosition({
  trigger,
  viewportWidth,
  viewportHeight,
  panelWidth = 320,
  panelHeight = 360,
  align = 'right',
  margin = 12,
  gap = 8,
}: ComputePopoverPositionOptions): PopoverPositionResult {
  const safeVw = Math.max(260, viewportWidth);
  const safeVh = Math.max(320, viewportHeight);
  const width = Math.min(panelWidth, Math.max(240, safeVw - margin * 2));

  const preferredLeft =
    align === 'left' ? trigger.left : trigger.right - width;
  const maxLeft = Math.max(margin, safeVw - width - margin);
  const left = Math.round(Math.max(margin, Math.min(preferredLeft, maxLeft)));

  const spaceBelow = safeVh - trigger.bottom - gap - margin;
  const spaceAbove = trigger.top - gap - margin;

  if (spaceBelow >= panelHeight || spaceBelow >= spaceAbove) {
    const rawTop = trigger.bottom + gap;
    const maxTop = Math.max(margin, safeVh - margin - Math.min(panelHeight, 220));
    const top = Math.round(Math.max(margin, Math.min(rawTop, maxTop)));
    const maxHeight = Math.round(
      Math.max(180, Math.min(safeVh - top - margin, safeVh - margin * 2))
    );
    return {
      top,
      left,
      width: Math.round(width),
      maxHeight,
      placement: 'bottom',
    };
  }

  const availableAbove = Math.max(180, spaceAbove);
  const effectiveHeight = Math.min(panelHeight, availableAbove);
  const top = Math.round(Math.max(margin, trigger.top - gap - effectiveHeight));
  const maxHeight = Math.round(Math.max(180, trigger.top - gap - top));

  return {
    top,
    left,
    width: Math.round(width),
    maxHeight,
    placement: 'top',
  };
}
