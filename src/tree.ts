// The family tree itself: plain data and pure functions, no browser code.

export type Avatar = 'woman' | 'man' | 'neutral'

export interface Details {
  name: string
  birthYear?: number
  birthPlace?: string
  avatar: Avatar
  photo?: string // small data: URL
}

export interface Person extends Details {
  id: string
  parents: string[] // at most two
  spouses: string[] // always recorded on both people
}

export type Tree = Person[]
export type Relation = 'parent' | 'spouse' | 'kid'

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')

export const find = (tree: Tree, id: string) => tree.find((p) => p.id === id)
export const kidsOf = (tree: Tree, id: string) =>
  tree.filter((p) => p.parents.includes(id)).sort((a, b) => (a.birthYear ?? 9999) - (b.birthYear ?? 9999))

const pick = (tree: Tree, ids: string[]) => ids.flatMap((id) => find(tree, id) ?? [])
export const parentsOf = (tree: Tree, id: string) => pick(tree, find(tree, id)?.parents ?? [])
export const spousesOf = (tree: Tree, id: string) => pick(tree, find(tree, id)?.spouses ?? [])

export function isAncestor(tree: Tree, ancestor: string, of: string): boolean {
  const seen = new Set<string>()
  const todo = [...(find(tree, of)?.parents ?? [])]
  while (todo.length) {
    const id = todo.pop()!
    if (id === ancestor) return true
    if (seen.has(id)) continue
    seen.add(id)
    todo.push(...(find(tree, id)?.parents ?? []))
  }
  return false
}

const change = (tree: Tree, id: string, fn: (p: Person) => Partial<Person>): Tree =>
  tree.map((p) => (p.id === id ? { ...p, ...fn(p) } : p))

export function canLink(tree: Tree, id: string, relation: Relation, other: string): boolean {
  if (relation === 'kid') return canLink(tree, other, 'parent', id)
  const person = find(tree, id)
  if (!person || !find(tree, other) || id === other) return false
  if (person.parents.includes(other) || person.spouses.includes(other)) return false
  if (isAncestor(tree, id, other)) return false
  return relation === 'parent' ? person.parents.length < 2 : !isAncestor(tree, other, id)
}

/** Makes `other` the parent, spouse or kid of `id`. An impossible link leaves the tree as it is. */
export function link(tree: Tree, id: string, relation: Relation, other: string): Tree {
  if (!canLink(tree, id, relation, other)) return tree
  if (relation === 'kid') return link(tree, other, 'parent', id)
  if (relation === 'parent') return change(tree, id, (p) => ({ parents: [...p.parents, other] }))
  const half = change(tree, id, (p) => ({ spouses: [...p.spouses, other] }))
  return change(half, other, (p) => ({ spouses: [...p.spouses, id] }))
}

/** Removes every direct link between two people. */
export function unlink(tree: Tree, a: string, b: string): Tree {
  const drop = (id: string) => (p: Person) => ({
    parents: p.parents.filter((x) => x !== id),
    spouses: p.spouses.filter((x) => x !== id),
  })
  return change(change(tree, a, drop(b)), b, drop(a))
}

export const addPerson = (tree: Tree, id: string, details: Details): Tree => [
  ...tree,
  { ...details, id, parents: [], spouses: [] },
]

export const updatePerson = (tree: Tree, id: string, details: Details): Tree =>
  tree.map((p) => (p.id === id ? { ...details, id, parents: p.parents, spouses: p.spouses } : p))

export const removePerson = (tree: Tree, id: string): Tree =>
  tree
    .filter((p) => p.id !== id)
    .map((p) => ({
      ...p,
      parents: p.parents.filter((x) => x !== id),
      spouses: p.spouses.filter((x) => x !== id),
    }))

const fold = (s: string) => s.normalize('NFKD').replace(/\p{Script=Latin}\p{M}+/gu, (m) => m[0]).toLowerCase()

export function search(tree: Tree, query: string): Tree {
  const words = fold(query).split(/\s+/).filter(Boolean)
  return tree
    .filter((p) => words.every((w) => fold(p.name).includes(w)))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const isYear = (y: unknown): y is number =>
  typeof y === 'number' && Number.isInteger(y) && y >= 1 && y <= new Date().getFullYear()

// ---- Backup files ----

const FORMAT = 'family-tree-backup'

export const toBackup = (tree: Tree) => JSON.stringify({ format: FORMAT, version: 1, people: tree }, null, 1)

/** Reads a backup file. Throws a readable error if it isn't one; repairs broken links. */
export function fromBackup(text: string): Tree {
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is not a Family Tree backup.')
  }
  if (data?.format !== FORMAT || !Array.isArray(data.people)) throw new Error('This file is not a Family Tree backup.')
  if (data.version !== 1) throw new Error('This backup was made by a newer version of the app.')

  let tree: Tree = []
  for (const p of data.people) {
    if (typeof p?.id !== 'string' || typeof p.name !== 'string' || !p.name.trim() || find(tree, p.id))
      throw new Error('This backup file is damaged, so nothing was loaded.')
    tree = addPerson(tree, p.id, {
      name: p.name,
      birthYear: isYear(p.birthYear) ? p.birthYear : undefined,
      birthPlace: typeof p.birthPlace === 'string' ? p.birthPlace : undefined,
      avatar: p.avatar === 'woman' || p.avatar === 'man' ? p.avatar : 'neutral',
      photo: typeof p.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p.photo) ? p.photo : undefined,
    })
  }
  const ids = (x: unknown): string[] => (Array.isArray(x) ? x.filter((i) => typeof i === 'string') : [])
  for (const p of data.people) for (const id of ids(p.parents)) tree = link(tree, p.id, 'parent', id)
  for (const p of data.people) for (const id of ids(p.spouses)) tree = link(tree, p.id, 'spouse', id)
  return tree
}
