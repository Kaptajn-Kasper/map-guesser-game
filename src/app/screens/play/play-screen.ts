import {
  Component,
  ElementRef,
  HostListener,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import confetti from 'canvas-confetti';
import { mapStyle } from '../../components/map/map-style';
import { MapComponent } from '../../components/map/map.component';
import { City } from '../../models/city.model';
import { GameService } from '../../services/game.service';

const BRAND_CONFETTI = ['#d0b1e3', '#abdee5', '#5b426c', '#0099e5', '#8bc6d4', '#9a66bf'];

@Component({
  selector: 'app-play-screen',
  imports: [TranslateModule, MapComponent],
  templateUrl: './play-screen.html',
  styleUrl: './play-screen.scss',
})
export class PlayScreen {
  readonly game = inject(GameService);
  readonly mapStyle = mapStyle;
  readonly choiceTilts = [-1.5, 1, 1.2, -1];

  private readonly prompt = viewChild.required<ElementRef<HTMLElement>>('prompt');
  private readonly choices = viewChild.required<ElementRef<HTMLElement>>('choices');

  /** The city whose map finished loading most recently. */
  readonly loadedCity = signal<City | null>(null);

  /**
   * Two maps take turns: one shows the current city while the other loads the next one out of
   * sight. It waits until the current map has loaded, so it doesn't slow that down.
   */
  maps = computed(() => {
    const current = this.game.currentCity();
    const next = this.game.nextCity();
    const loaded = this.loadedCity();
    const maps = [
      { city: current, visible: true },
      { city: loaded === current || loaded === next ? next : null, visible: false },
    ];
    return this.game.currentRound() % 2 ? maps : maps.reverse();
  });

  /** Round-by-round strip: one slot per round. */
  progressSlots = computed(() => {
    const results = this.game.results();
    const total = this.game.totalRounds();
    const playing = this.game.gameState() === 'playing';
    return Array.from({ length: total }, (_, i) => {
      const r = results[i];
      if (r) return r.correct ? 'correct' : 'wrong';
      return playing && i === results.length ? 'current' : 'todo';
    });
  });

  constructor() {
    effect(() => {
      if (this.game.gameState() === 'correct') this.fireConfetti();
    });
    // The button just pressed is disabled or gone. Without this, the focus would be lost with it.
    // Never focus a button here: a held Enter would press it.
    afterRenderEffect(() => {
      this.game.currentCity();
      const target = this.game.gameState() === 'playing' ? this.choices() : this.prompt();
      target.nativeElement.focus({ preventScroll: true });
    });
  }

  choiceState(option: string): 'idle' | 'correct' | 'wrong' | 'faded' {
    const state = this.game.gameState();
    if (state === 'playing') return 'idle';
    if (option === this.game.currentCity()?.name) return 'correct';
    if (option === this.game.lastGuess()) return 'wrong';
    return 'faded';
  }

  /** Keys 1 to 4 answer, but only with the focus among the answers, so they can't be hit by accident. */
  onChoiceKey(event: KeyboardEvent): void {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const option = /^[1-4]$/.test(event.key) && this.game.choiceOptions()[Number(event.key) - 1];
    if (option) this.game.submitGuess(option);
  }

  @HostListener('document:keydown.enter', ['$event'])
  onEnter(event: Event): void {
    // A focused button or link handles Enter itself, and a held key must not skip the answer.
    // The choice just made is disabled, but can keep the focus for a moment.
    const onControl = event.target instanceof Element && event.target.closest('button:enabled, a');
    if (onControl || (event as KeyboardEvent).repeat) return;
    if (this.game.gameState() !== 'playing') {
      event.preventDefault();
      this.game.startNewRound();
    }
  }

  private fireConfetti(): void {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;
    confetti({
      particleCount: 90,
      spread: 70,
      startVelocity: 35,
      origin: { y: 0.35 },
      colors: BRAND_CONFETTI,
      disableForReducedMotion: true,
    });
  }
}
