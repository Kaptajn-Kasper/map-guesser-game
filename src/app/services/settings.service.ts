import { Injectable, computed, inject, signal } from '@angular/core';
import { citiesFor } from '../data/cities';
import { Difficulty, RoundCount } from '../models/city.model';
import { StorageService } from './storage.service';

const ROUND_COUNT_KEY = 'map-guesser-round-count';
const DIFFICULTY_KEY = 'map-guesser-difficulty';
const ROUND_COUNTS: RoundCount[] = [5, 10, 15];

/** What the player picks on the start screen, remembered between visits. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly storage = inject(StorageService);

  readonly difficulty = signal<Difficulty>(this.loadDifficulty());
  readonly roundCount = signal<RoundCount>(this.loadRoundCount());

  /** The cities a game with these settings draws from. */
  readonly pool = computed(() => citiesFor(this.difficulty()));
  /** Rounds in a game: fewer than chosen if there aren't enough cities. */
  readonly totalRounds = computed(() => Math.min(this.roundCount(), this.pool().length));

  setDifficulty(difficulty: Difficulty): void {
    this.difficulty.set(difficulty);
    this.storage.write(DIFFICULTY_KEY, difficulty);
  }

  cycleRoundCount(): void {
    const i = ROUND_COUNTS.indexOf(this.roundCount());
    const next = ROUND_COUNTS[(i + 1) % ROUND_COUNTS.length];
    this.roundCount.set(next);
    this.storage.write(ROUND_COUNT_KEY, next.toString());
  }

  private loadDifficulty(): Difficulty {
    const stored = this.storage.read(DIFFICULTY_KEY);
    return stored === 'medium' || stored === 'hard' ? stored : 'easy';
  }

  private loadRoundCount(): RoundCount {
    const stored = Number(this.storage.read(ROUND_COUNT_KEY));
    return ROUND_COUNTS.find((n) => n === stored) ?? 10;
  }
}
