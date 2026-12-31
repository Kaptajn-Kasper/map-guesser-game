import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

const LANGUAGE_KEY = 'map-guesser-language';

export type Language = 'da' | 'en';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);

  readonly current = signal<Language>(this.load());

  constructor() {
    this.translate.setFallbackLang('da');
    this.apply(this.current());
  }

  toggle(): void {
    const next = this.current() === 'da' ? 'en' : 'da';
    this.current.set(next);
    this.apply(next);
    try {
      localStorage.setItem(LANGUAGE_KEY, next);
    } catch {
      /* storage unavailable */
    }
  }

  private apply(language: Language): void {
    this.translate.use(language);
    document.documentElement.lang = language;
  }

  private load(): Language {
    try {
      return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'da';
    } catch {
      return 'da';
    }
  }
}
