import { describe, expect, it } from 'vitest'
import { example } from './example'
import * as t from './tree'

const names = (tree: t.Tree) => tree.map((p) => p.name)

describe('links', () => {
  it('finds parents, spouse and kids, oldest kid first', () => {
    expect(names(t.parentsOf(example, 'david'))).toEqual(['Arthur Reed', 'Helen Reed'])
    expect(names(t.spousesOf(example, 'david'))).toEqual(['Maria Reed'])
    expect(names(t.kidsOf(example, 'david'))).toEqual(['Emma Reed', 'Lucas Reed'])
  })
  it('records a spouse on both people', () => {
    const tree = t.link(example, 'susan', 'spouse', 'carlos')
    expect(t.find(tree, 'susan')!.spouses).toEqual(['carlos'])
    expect(t.find(tree, 'carlos')!.spouses).toEqual(['ana', 'susan'])
  })
  it('adds a kid through the kid\'s parents', () => {
    const tree = t.link(example, 'susan', 'kid', 'noah')
    expect(t.find(tree, 'noah')!.parents).toEqual(['susan'])
  })
  it('refuses a third parent, self links and loops', () => {
    expect(t.canLink(example, 'david', 'parent', 'susan')).toBe(false)
    expect(t.canLink(example, 'susan', 'spouse', 'susan')).toBe(false)
    expect(t.canLink(example, 'arthur', 'parent', 'lily')).toBe(false)
    expect(t.canLink(example, 'lily', 'kid', 'arthur')).toBe(false)
    expect(t.canLink(example, 'arthur', 'spouse', 'lily')).toBe(false)
    expect(t.link(example, 'arthur', 'parent', 'lily')).toBe(example)
  })
  it('unlinks from either side', () => {
    expect(t.parentsOf(t.unlink(example, 'arthur', 'david'), 'david')).toHaveLength(1)
    const tree = t.unlink(example, 'maria', 'david')
    expect(t.spousesOf(tree, 'david')).toEqual([])
    expect(t.spousesOf(tree, 'maria')).toEqual([])
  })
  it('leaves no trace of a removed person', () => {
    expect(JSON.stringify(t.removePerson(example, 'david'))).not.toContain('"david"')
  })
  it('editing keeps links and can clear details', () => {
    const p = t.find(t.updatePerson(example, 'david', { name: 'Dave', avatar: 'man' }), 'david')!
    expect(p.parents).toHaveLength(2)
    expect(p.birthYear).toBeUndefined()
  })
})

describe('search', () => {
  it('matches any part of the name, in any order, ignoring case and accents', () => {
    expect(names(t.search(example, 'reed emma'))).toEqual(['Emma Reed'])
    const more = t.addPerson(example, 'x', { name: 'José Núñez', avatar: 'man' })
    expect(names(t.search(more, 'nunez jose'))).toEqual(['José Núñez'])
  })
  it('keeps Tamil vowel signs', () => {
    const tree = t.addPerson([], 'x', { name: 'குமார்', avatar: 'man' })
    expect(t.search(tree, 'குமா')).toHaveLength(1)
    expect(t.search(tree, 'கிமா')).toHaveLength(0)
  })
  it('lists everyone when empty', () => expect(t.search(example, ' ')).toHaveLength(example.length))
})

describe('backup', () => {
  const file = (people: unknown) => JSON.stringify({ format: 'family-tree-backup', version: 1, people })
  it('round-trips', () => {
    const photo = 'data:image/jpeg;base64,AAAA'
    const tree = t.updatePerson(example, 'lily', { name: 'Lily', avatar: 'woman', photo })
    expect(t.fromBackup(t.toBackup(tree))).toEqual(tree)
  })
  it('rejects other files', () => {
    for (const bad of ['', 'null', '[]', '{"people":[]}']) expect(() => t.fromBackup(bad)).toThrow(/not a Family Tree/)
    expect(() => t.fromBackup(file([{ id: 'a' }]))).toThrow(/damaged/)
    expect(() => t.fromBackup('{"format":"family-tree-backup","version":2,"people":[]}')).toThrow(/newer/)
  })
  it('repairs one-sided, missing and looping links, and drops remote photos', () => {
    const tree = t.fromBackup(file([
      { id: 'a', name: 'A', parents: ['b', 'gone'], spouses: ['c'], photo: 'https://example.com/x.png' },
      { id: 'b', name: 'B', parents: ['a'] },
      { id: 'c', name: 'C' },
    ]))
    expect(t.find(tree, 'a')).toMatchObject({ parents: ['b'], spouses: ['c'], photo: undefined })
    expect(t.find(tree, 'b')!.parents).toEqual([])
    expect(t.find(tree, 'c')!.spouses).toEqual(['a'])
  })
})
