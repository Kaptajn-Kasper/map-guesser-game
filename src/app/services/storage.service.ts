import { Injectable } from '@angular/core';

/** localStorage, except that nothing breaks where it is unavailable: values just aren't kept. */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  write(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Unavailable (private mode etc.)
    }
  }
}
