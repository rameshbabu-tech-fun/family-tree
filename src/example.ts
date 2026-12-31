import type { Avatar, Tree } from './tree'

const person = (
  id: string, name: string, birthYear: number, birthPlace: string, avatar: Avatar,
  parents: string[] = [], spouses: string[] = [],
) => ({ id, name, birthYear, birthPlace, avatar, parents, spouses })

/** A made-up family to look around in. */
export const example: Tree = [
  person('david', 'David Reed', 1966, 'Boston', 'man', ['arthur', 'helen'], ['maria']),
  person('arthur', 'Arthur Reed', 1938, 'Boston', 'man', [], ['helen']),
  person('helen', 'Helen Reed', 1941, 'Dublin', 'woman', [], ['arthur']),
  person('maria', 'Maria Reed', 1968, 'Madrid', 'woman', ['carlos', 'ana'], ['david']),
  person('carlos', 'Carlos Vega', 1940, 'Seville', 'man', [], ['ana']),
  person('ana', 'Ana Vega', 1943, 'Madrid', 'woman', [], ['carlos']),
  person('susan', 'Susan Reed', 1970, 'Boston', 'woman', ['arthur', 'helen']),
  person('emma', 'Emma Reed', 1994, 'Charlotte', 'woman', ['david', 'maria'], ['noah']),
  person('noah', 'Noah Clark', 1992, 'Atlanta', 'man', [], ['emma']),
  person('lucas', 'Lucas Reed', 1997, 'Charlotte', 'man', ['david', 'maria']),
  person('lily', 'Lily Clark', 2021, 'Charlotte', 'woman', ['emma', 'noah']),
]
