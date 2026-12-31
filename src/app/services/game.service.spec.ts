import { TestBed } from '@angular/core/testing';
import { GameService } from './game.service';
import { RANDOM } from './random';
import { SettingsService } from './settings.service';

describe('GameService', () => {
  let service: GameService;
  let settings: SettingsService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(GameService);
    settings = TestBed.inject(SettingsService);
  });

  it('offers four distinct choices including the right city', () => {
    service.beginPlaying();
    const options = service.choiceOptions();
    expect(options.length).toBe(4);
    expect(new Set(options).size).toBe(4);
    expect(options).toContain(service.currentCity()!.name);
  });

  it('tracks score, streak and missed cities', () => {
    settings.setDifficulty('easy');
    service.beginPlaying();

    const first = service.currentCity()!.name;
    service.submitGuess(first);
    expect(service.gameState()).toBe('correct');
    expect(service.streak()).toBe(1);

    service.startNewRound();
    const second = service.currentCity()!.name;
    const wrong = service.choiceOptions().find((o) => o !== second)!;
    service.submitGuess(wrong);
    expect(service.gameState()).toBe('wrong');
    expect(service.streak()).toBe(0);
    expect(service.bestStreak()).toBe(1);

    service.endGame();
    expect(service.screenState()).toBe('finished');
    expect(service.correctCount()).toBe(1);
    expect(service.playedCount()).toBe(2);
    expect(service.accuracy()).toBe(50);
    expect(service.missedCities()).toEqual([second]);
    expect(service.isNewHighScore()).toBe(true);
    expect(service.highScore()).toBe(1);
  });

  it('ignores a second guess in the same round', () => {
    service.beginPlaying();
    const city = service.currentCity()!.name;
    service.submitGuess(city);
    service.submitGuess('Nowhere');
    expect(service.playedCount()).toBe(1);
  });

  it('finishes after the chosen number of rounds', () => {
    settings.setDifficulty('hard');
    while (settings.roundCount() !== 5) settings.cycleRoundCount();
    service.beginPlaying();
    for (let i = 0; i < 5; i++) {
      service.submitGuess(service.currentCity()!.name);
      service.startNewRound();
    }
    expect(service.screenState()).toBe('finished');
    expect(service.correctCount()).toBe(5);
  });

  it('goes back to the start screen when ending before any guess', () => {
    service.beginPlaying();
    service.endGame();
    expect(service.screenState()).toBe('start');
  });

  it('never repeats a city, and plays all of them if there are fewer than the rounds chosen', () => {
    settings.setDifficulty('hard');
    while (settings.roundCount() !== 15) settings.cycleRoundCount();
    service.beginPlaying();
    const seen = new Set<string>();
    while (service.screenState() === 'playing') {
      seen.add(service.currentCity()!.name);
      service.submitGuess(service.currentCity()!.name);
      service.startNewRound();
    }
    expect(service.playedCount()).toBe(14);
    expect(seen.size).toBe(14);
  });

  it('knows the next city a round ahead, except in the last round', () => {
    while (settings.roundCount() !== 5) settings.cycleRoundCount();
    service.beginPlaying();
    for (let round = 1; round <= 5; round++) {
      const next = service.nextCity();
      if (round === 5) expect(next).toBeNull();
      else expect(next!.name).not.toBe(service.currentCity()!.name);
      service.submitGuess(service.currentCity()!.name);
      service.startNewRound();
      if (next) expect(service.currentCity()).toBe(next);
    }
    expect(service.screenState()).toBe('finished');
  });

  it('finds high scores saved by earlier versions, and only replaces them with better ones', () => {
    localStorage.setItem('map-guesser-high-score-easy-10', '1');
    service.beginPlaying();
    expect(service.highScore()).toBe(1);

    service.submitGuess(service.currentCity()!.name);
    service.endGame();
    expect(service.isNewHighScore()).toBe(false);

    service.beginPlaying();
    service.submitGuess(service.currentCity()!.name);
    service.startNewRound();
    service.submitGuess(service.currentCity()!.name);
    service.endGame();
    expect(service.isNewHighScore()).toBe(true);
    expect(localStorage.getItem('map-guesser-high-score-easy-10')).toBe('2');
  });
});

describe('GameService with a fixed draw', () => {
  it('draws cities with the injected random source', () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: RANDOM, useValue: () => 0 }] });
    const service = TestBed.inject(GameService);
    service.beginPlaying();
    expect(service.currentCity()!.name).toBe('København');
  });
});
