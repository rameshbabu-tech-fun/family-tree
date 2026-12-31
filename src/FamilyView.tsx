import { useLayoutEffect, useRef, useState } from 'react'
import { Avatar } from './Avatar'
import * as t from './tree'

const plural = (n: number, one: string, many: string) => (n ? [`${n}\u00a0${n === 1 ? one : many}`] : [])

function Card({ tree, person, selected, onSelect }: {
  tree: t.Tree; person: t.Person; selected?: boolean; onSelect: (id: string) => void
}) {
  const links = [
    ...plural(person.parents.length, 'parent', 'parents'),
    ...plural(person.spouses.length, 'spouse', 'spouses'),
    ...plural(t.kidsOf(tree, person.id).length, 'kid', 'kids'),
  ].join(' · ')
  const born = [person.birthYear, person.birthPlace].filter(Boolean).join(', ')
  return (
    <button type="button" className="card" data-id={person.id} aria-current={selected || undefined} onClick={() => onSelect(person.id)}>
      <Avatar person={person} />
      <span className="name">{person.name}</span>
      <span className="born">{born}</span>
      <span className="links">{links || 'No links yet'}</span>
    </button>
  )
}

/** The selected person in the middle, parents above, spouse beside, kids below. */
export function FamilyView({ tree, person, onSelect }: { tree: t.Tree; person: t.Person; onSelect: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const [path, setPath] = useState('')
  const parents = t.parentsOf(tree, person.id)
  const spouses = t.spousesOf(tree, person.id)
  const kids = t.kidsOf(tree, person.id)

  useLayoutEffect(() => {
    const el = root.current!
    const draw = () => setPath(lines(el, person, spouses.map((s) => s.id), kids))
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(el)
    return () => observer.disconnect()
  }, [tree, person.id])

  const row = (label: string, people: t.Person[]) => people.length > 0 && (
    <section aria-label={label}>
      <h2>{label}</h2>
      <div className="row">
        {people.map((p) => <Card key={p.id} tree={tree} person={p} selected={p.id === person.id} onSelect={onSelect} />)}
      </div>
    </section>
  )

  return (
    <div className="family" ref={root}>
      <svg className="lines" aria-hidden="true"><path d={path} /></svg>
      {row('Parents', parents)}
      {row(spouses.length ? 'Selected person and spouse' : 'Selected person', [person, ...spouses])}
      {row('Kids', kids)}
    </div>
  )
}

function lines(root: HTMLElement, me: t.Person, spouses: string[], kids: t.Person[]) {
  const base = root.getBoundingClientRect()
  const box = (id: string) => {
    const r = root.querySelector(`[data-id="${CSS.escape(id)}"]`)!.getBoundingClientRect()
    const left = r.left - base.left, top = r.top - base.top
    return { left, top, x: left + r.width / 2, y: top + r.height / 2, bottom: top + r.height }
  }
  const mine = box(me.id)
  let d = ''
  for (const id of me.parents) {
    const p = box(id)
    d += `M${p.x} ${p.bottom}V${mine.top - 32}H${mine.x}V${mine.top}`
  }
  for (const id of spouses) {
    const s = box(id)
    d += s.top === mine.top ? `M${mine.x} ${mine.y}H${s.x}` : `M${mine.x} ${mine.y}V${s.top - 6}H${s.x}V${s.top}`
  }
  for (const kid of kids) {
    const k = box(kid.id)
    // Start between the couple when the other parent is shown in the same row.
    const n = spouses.findIndex((id) => kid.parents.includes(id))
    const other = n >= 0 ? box(spouses[n]) : undefined
    const from = other?.top === mine.top ? { x: other.left - 6, y: mine.y } : { x: mine.x, y: mine.bottom }
    d += `M${from.x} ${from.y}V${mine.bottom + 12 + Math.max(n, 0) * 5}H${k.x}V${k.top}`
  }
  return d
}
