import { Component, effect, inject } from '@angular/core';
import { color } from '@kaptajn-kasper/brand';
import { PlayScreen } from './screens/play/play-screen';
import { ResultsScreen } from './screens/results/results-screen';
import { StartScreen } from './screens/start/start-screen';
import { GameService } from './services/game.service';

@Component({
  selector: 'app-root',
  imports: [StartScreen, PlayScreen, ResultsScreen],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly game = inject(GameService);

  constructor() {
    // Match the page background to each screen so iOS overscroll blends in
    effect(() => {
      const bg = this.game.screenState() === 'playing' ? color.brand.slate[100] : color.brand.purple[200];
      document.body.style.background = bg;
      document.documentElement.style.background = bg;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    });
  }
}
