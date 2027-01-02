import { Component, ElementRef, afterRenderEffect, effect, inject } from '@angular/core';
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

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private opened = false;

  constructor() {
    // Match the page background to each screen so iOS overscroll blends in
    effect(() => {
      const bg = this.game.screenState() === 'playing' ? '#cfe7ed' : '#d0b1e3';
      document.body.style.background = bg;
      document.documentElement.style.background = bg;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
    });
    // The button that led to a new screen is gone. Move the focus to the new screen's title,
    // but leave it alone when the page opens. The play screen has no title, and does it itself.
    afterRenderEffect(() => {
      this.game.screenState();
      if (this.opened) {
        this.element.nativeElement.querySelector('h1')?.focus({ preventScroll: true });
      }
      this.opened = true;
    });
  }
}
