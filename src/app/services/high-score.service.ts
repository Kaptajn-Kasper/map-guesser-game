import { Injectable, inject } from '@angular/core';
import { Difficulty } from '../models/city.model';
import { StorageService } from './storage.service';

/** Most correct answers in a game, kept per difficulty and number of rounds. */
@Injectable({ providedIn: 'root' })
export class HighScoreService {
  private readonly storage = inject(StorageService);

  get(difficulty: Difficulty, rounds: number): number {
    return Number.parseInt(this.storage.read(this.key(difficulty, rounds)) ?? '', 10) || 0;
  }

  save(difficulty: Difficulty, rounds: number, score: number): void {
    this.storage.write(this.key(difficulty, rounds), score.toString());
  }

  /** Changing this format loses the players' existing high scores. */
  private key(difficulty: Difficulty, rounds: number): string {
    return `map-guesser-high-score-${difficulty}-${rounds}`;
  }
}
