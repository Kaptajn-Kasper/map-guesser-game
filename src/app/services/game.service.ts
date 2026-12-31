import { Injectable, computed, inject, signal } from '@angular/core';
import { City, RoundResult } from '../models/city.model';
import { HighScoreService } from './high-score.service';
import { RANDOM } from './random';
import { SettingsService } from './settings.service';

const CHOICE_COUNT = 4;

export type ScreenState = 'start' | 'playing' | 'finished';
export type RoundState = 'playing' | 'correct' | 'wrong';

/** The rules of the game, and the state of the one being played. */
@Injectable({ providedIn: 'root' })
export class GameService {
  private readonly settings = inject(SettingsService);
  private readonly highScores = inject(HighScoreService);
  private readonly random = inject(RANDOM);

  readonly screenState = signal<ScreenState>('start');

  // Current round
  readonly currentCity = signal<City | null>(null);
  readonly choiceOptions = signal<string[]>([]);
  readonly gameState = signal<RoundState>('playing');
  readonly lastGuess = signal('');

  // Current game
  readonly results = signal<RoundResult[]>([]);
  readonly streak = signal(0);
  readonly bestStreak = signal(0);
  readonly highScore = signal(0);
  readonly isNewHighScore = signal(false);

  readonly totalRounds = this.settings.totalRounds;
  readonly correctCount = computed(() => this.results().filter((r) => r.correct).length);
  readonly playedCount = computed(() => this.results().length);
  readonly currentRound = computed(
    () => this.playedCount() + (this.gameState() === 'playing' ? 1 : 0)
  );
  readonly isLastRound = computed(() => this.playedCount() >= this.totalRounds());
  readonly accuracy = computed(() =>
    this.playedCount() === 0
      ? 0
      : Math.round((this.correctCount() / this.playedCount()) * 100)
  );
  readonly missedCities = computed(() =>
    this.results()
      .filter((r) => !r.correct)
      .map((r) => r.name)
  );

  beginPlaying(): void {
    this.results.set([]);
    this.streak.set(0);
    this.bestStreak.set(0);
    this.isNewHighScore.set(false);
    this.highScore.set(this.highScores.get(this.settings.difficulty(), this.totalRounds()));
    this.screenState.set('playing');
    this.startNewRound();
  }

  startNewRound(): void {
    if (this.isLastRound()) {
      this.endGame();
      return;
    }

    const played = new Set(this.results().map((r) => r.name));
    const eligible = this.settings.pool().filter((c) => !played.has(c.name));
    const city = eligible[Math.floor(this.random() * eligible.length)];
    this.currentCity.set(city);
    this.gameState.set('playing');
    this.lastGuess.set('');
    this.choiceOptions.set(this.choicesFor(city));
  }

  submitGuess(guess: string): void {
    const city = this.currentCity();
    if (!city || this.gameState() !== 'playing') return;

    const correct = guess === city.name;
    this.results.update((r) => [...r, { name: city.name, correct }]);
    this.lastGuess.set(guess);
    this.streak.update((s) => (correct ? s + 1 : 0));
    this.bestStreak.update((b) => Math.max(b, this.streak()));
    this.gameState.set(correct ? 'correct' : 'wrong');
  }

  endGame(): void {
    if (this.playedCount() === 0) {
      this.returnToStart();
      return;
    }
    const score = this.correctCount();
    if (score > this.highScore()) {
      this.isNewHighScore.set(true);
      this.highScore.set(score);
      this.highScores.save(this.settings.difficulty(), this.totalRounds(), score);
    }
    this.screenState.set('finished');
  }

  returnToStart(): void {
    this.screenState.set('start');
    this.currentCity.set(null);
    this.gameState.set('playing');
  }

  /** The city's name and three others from the same pool, in random order. */
  private choicesFor(city: City): string[] {
    const others = this.settings
      .pool()
      .map((c) => c.name)
      .filter((name) => name !== city.name);
    return this.shuffle([city.name, ...this.shuffle(others).slice(0, CHOICE_COUNT - 1)]);
  }

  private shuffle<T>(items: T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}
