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

  verdictKey = computed(() => {
    const acc = this.game.accuracy();
    if (acc === 100) return 'RESULTS.VERDICT_PERFECT';
    if (acc >= 70) return 'RESULTS.VERDICT_GREAT';
    if (acc >= 40) return 'RESULTS.VERDICT_OK';
    return 'RESULTS.VERDICT_LOW';
  });
}
