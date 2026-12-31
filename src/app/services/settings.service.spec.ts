import { TestBed } from '@angular/core/testing';
import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  const create = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(SettingsService);
  };

  beforeEach(() => localStorage.clear());

  it('starts on easy with 10 rounds', () => {
    const settings = create();
    expect(settings.difficulty()).toBe('easy');
    expect(settings.roundCount()).toBe(10);
  });

  it('cycles through 5, 10 and 15 rounds', () => {
    const settings = create();
    const seen = [1, 2, 3].map(() => {
      settings.cycleRoundCount();
      return settings.roundCount();
    });
    expect(seen).toEqual([15, 5, 10]);
  });

  it('remembers choices, and ignores stored values it does not know', () => {
    const settings = create();
    settings.setDifficulty('hard');
    settings.cycleRoundCount();
    expect(create().difficulty()).toBe('hard');
    expect(create().roundCount()).toBe(15);

    localStorage.setItem('map-guesser-difficulty', 'extreme');
    localStorage.setItem('map-guesser-round-count', '7');
    expect(create().difficulty()).toBe('easy');
    expect(create().roundCount()).toBe(10);
  });
});
