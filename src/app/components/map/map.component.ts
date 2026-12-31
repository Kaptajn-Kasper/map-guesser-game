import {
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { Map as MapLibreMap, StyleSpecification, setWorkerUrl } from 'maplibre-gl';
import { City } from '../../models/city.model';

// MapLibre reads map data in a separate script, which angular.json copies next to the app
setWorkerUrl(new URL('maplibre-gl-worker.mjs', document.baseURI).href);

/** A fixed map of one city, with a message and a retry button if it can't be loaded. */
@Component({
  selector: 'app-map',
  imports: [TranslateModule],
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss',
})
export class MapComponent implements OnDestroy {
  city = input.required<City | null>();
  style = input.required<StyleSpecification>();
  /** Shown inside a ~300px round porthole, so a little further out than full screen. */
  zoom = input<number>(11.6);

  /** The city whose map has finished loading. */
  loaded = output<City>();

  failed = signal(false);

  private readonly container = viewChild<ElementRef<HTMLElement>>('container');
  private map?: MapLibreMap;
  private shownCity?: City;
  private shownStyle?: StyleSpecification;
  /** Whether anything has loaded for the current city. If so, a failing tile isn't worth a message. */
  private hasTiles = false;

  constructor() {
    effect(() => {
      const container = this.container()?.nativeElement;
      const city = this.city();
      const style = this.style();
      const zoom = this.zoom();
      if (container && city) untracked(() => this.show(container, city, style, zoom));
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  retry(): void {
    const container = this.container()?.nativeElement;
    const city = this.city();
    if (!container || !city) return;
    this.map?.remove();
    this.map = undefined;
    this.show(container, city, this.style(), this.zoom());
  }

  private show(container: HTMLElement, city: City, style: StyleSpecification, zoom: number): void {
    this.hasTiles = false;
    this.shownCity = city;
    if (!this.map) {
      this.createMap(container, city, style, zoom);
      return;
    }
    if (style !== this.shownStyle) {
      this.shownStyle = style;
      this.map.setStyle(style);
    }
    // No animation: flying there would show the direction and distance
    this.map.jumpTo({ center: [city.lon, city.lat], zoom });
  }

  private createMap(container: HTMLElement, city: City, style: StyleSpecification, zoom: number): void {
    this.failed.set(false);
    this.shownStyle = style;
    container.replaceChildren();
    try {
      this.map = new MapLibreMap({
        container,
        style,
        center: [city.lon, city.lat],
        zoom,
        interactive: false,
        attributionControl: false, // Shown below the map instead, see play-screen.html
      });
    } catch (error) {
      // The browser has no WebGL
      this.onError(error);
      return;
    }
    this.map.on('error', (event) => this.onError(event.error));
    this.map.on('sourcedata', (event) => {
      if (event.tile?.state !== 'loaded') return;
      this.hasTiles = true;
      this.failed.set(false);
    });
    this.map.on('idle', () => {
      if (this.shownCity && !this.failed()) this.loaded.emit(this.shownCity);
    });
  }

  private onError(error: unknown): void {
    console.error(error);
    if (!this.hasTiles) this.failed.set(true);
  }
}
