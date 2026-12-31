import { Component, inject } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { Difficulty } from '../../models/city.model';
import { GameService } from '../../services/game.service';
import { LanguageService } from '../../services/language.service';
import { SettingsService } from '../../services/settings.service';

@Component({
  selector: 'app-start-screen',
  imports: [TranslateModule],
  templateUrl: './start-screen.html',
  styleUrl: './start-screen.scss',
})
export class StartScreen {
  readonly game = inject(GameService);
  readonly settings = inject(SettingsService);
  readonly language = inject(LanguageService);

  readonly difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
  readonly difficultyTilts: Record<Difficulty, number> = { easy: -2, medium: 1.5, hard: -1 };
}
