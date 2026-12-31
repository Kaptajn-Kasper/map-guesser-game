import { InjectionToken } from '@angular/core';

/** Returns a number from 0 up to 1. Injected, so that tests can decide what is drawn. */
export const RANDOM = new InjectionToken<() => number>('RANDOM', {
  providedIn: 'root',
  factory: () => () => Math.random(),
});
