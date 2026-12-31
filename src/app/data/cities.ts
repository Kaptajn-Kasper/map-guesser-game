import citiesData from '../../assets/data/cities.dk.json';
import { City, Difficulty } from '../models/city.model';

/** Difficulty is decided by population: from `min` up to, but not including, `max`. */
const TIERS: Record<Difficulty, { min: number; max: number }> = {
  easy: { min: 40000, max: Infinity },
  medium: { min: 20000, max: 40000 },
  hard: { min: 0, max: 20000 },
};

const cities = [...(citiesData as City[])].sort((a, b) => b.population - a.population);

export function citiesFor(difficulty: Difficulty): City[] {
  const { min, max } = TIERS[difficulty];
  return cities.filter((c) => c.population >= min && c.population < max);
}
