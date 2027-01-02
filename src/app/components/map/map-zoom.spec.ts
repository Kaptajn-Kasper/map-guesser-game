import { zoomForSize } from './map-zoom';

describe('zoomForSize', () => {
  it('keeps the zoom the game has always had on a phone', () => {
    expect(zoomForSize(288)).toBe(11.6);
  });

  it('shows the same area of land at every size', () => {
    // One zoom level doubles the number of pixels per kilometre
    const land = (width: number) => width / 2 ** zoomForSize(width);
    for (const width of [190, 216, 304, 544]) expect(land(width)).toBeCloseTo(land(288), 10);
    expect(zoomForSize(576)).toBeCloseTo(12.6, 10);
  });

  it('has a usable zoom before the map has a size', () => {
    expect(zoomForSize(0)).toBe(11.6);
  });
});
