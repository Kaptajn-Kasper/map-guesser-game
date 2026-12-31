import { Component, computed, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { GameService } from '../../services/game.service';

@Component({
  selector: 'app-results-screen',
  imports: [TranslateModule],
  templateUrl: './results-screen.html',
  styleUrl: './results-screen.scss',
})
export class ResultsScreen {
  readonly game = inject(GameService);

  /** Judged on the whole game, so ending early after one lucky guess isn't "flawless". */
  verdictKey = computed(() => {
    const share = this.game.correctCount() / this.game.totalRounds();
    if (share === 1) return 'RESULTS.VERDICT_PERFECT';
    if (share >= 0.7) return 'RESULTS.VERDICT_GREAT';
    if (share >= 0.4) return 'RESULTS.VERDICT_OK';
    return 'RESULTS.VERDICT_LOW';
  });
}
