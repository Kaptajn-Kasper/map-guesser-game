import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { LanguageService } from './language.service';

describe('LanguageService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
  });

  it('starts in Danish and toggles to English', () => {
    const language = TestBed.inject(LanguageService);
    expect(language.current()).toBe('da');
    language.toggle();
    expect(language.current()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });
});
