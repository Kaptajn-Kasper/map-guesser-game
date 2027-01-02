/** The map's zoom in a porthole that is 288px wide inside its frame, as on a 390px wide phone. */
const BASE_ZOOM = 11.6;
const BASE_SIZE = 288;

/**
 * The zoom at which a map of this width shows the same area of land as on a phone.
 * A bigger map must not show more, because that would make the game easier.
 */
export function zoomForSize(width: number): number {
  // A map without a size yet gets the right zoom once it is resized
  return width > 0 ? BASE_ZOOM + Math.log2(width / BASE_SIZE) : BASE_ZOOM;
}
