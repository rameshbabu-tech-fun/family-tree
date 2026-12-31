import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Dialog } from './Dialog'
import { example } from './example'
import { FamilyView } from './FamilyView'
import { PersonForm } from './PersonForm'
import { RelativeDialog } from './RelativeDialog'
import { loadTree, onSavedElsewhere, recall, remember, saveTree } from './storage'
import * as t from './tree'

type Open = t.Relation | 'edit' | 'menu' | 'first' | null

// The selected person is in the address, so the Back button returns to the previous person.
const select = (id: string) => { location.hash = `p=${id}` }
const useSelected = () => useSyncExternalStore(
  (fn) => { addEventListener('hashchange', fn); return () => removeEventListener('hashchange', fn) },
  () => location.hash.replace(/^#p=/, ''),
)

export function App() {
  const [tree, setTree] = useState<t.Tree>()
  const [fatal, setFatal] = useState('')
  const [open, setOpen] = useState<Open>(null)
  const [notice, setNotice] = useState<{ text: string; undo?: t.Tree }>()
  const latest = useRef<t.Tree>([])
  const selected = useSelected()

  const show = (next: t.Tree) => { latest.current = next; setTree(next) }

  useEffect(() => {
    const load = () => loadTree().then(show, (e) => setFatal(String(e?.message ?? e)))
    void load()
    return onSavedElsewhere(load)
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(undefined), 10_000)
    return () => clearTimeout(timer)
  }, [notice])

  function change(fn: (tree: t.Tree) => t.Tree) {
    show(fn(latest.current))
    void navigator.storage?.persist?.().catch(() => {})
    saveTree(latest.current).catch(() =>
      setNotice({ text: 'This change could not be saved on this device. Save a backup file from the menu now.' }))
  }

  function replace(next: t.Tree, text: string) {
    const before = latest.current
    change(() => next)
    setOpen(null)
    setNotice({ text, undo: before.length ? before : undefined })
  }

  // Never save over a tree that could not be read.
  if (fatal) return (
    <main className="welcome">
      <h1>Your tree could not be opened</h1>
      <p>Nothing was changed or deleted. Reload the page to try again. If this is a private window, use a normal one.</p>
      <p className="error">{fatal}</p>
    </main>
  )
  if (!tree) return null

  const person = t.find(tree, selected) ?? t.find(tree, recall('person') ?? '') ?? tree[0]
  if (person) remember('person', person.id)
  const close = () => setOpen(null)

  return (
    <>
      <header className="top">
        <h1>Family Tree</h1>
        {person && <Search tree={tree} onSelect={select} />}
        <button type="button" className="quiet" onClick={() => setOpen('menu')}>Menu</button>
      </header>

      {person ? (
        <main>
          <FamilyView tree={tree} person={person} onSelect={select} />
          <div className="actions" role="group" aria-label={`Actions for ${person.name}`}>
            <button type="button" onClick={() => setOpen('edit')}>Edit</button>
            {person.parents.length < 2 && <button type="button" onClick={() => setOpen('parent')}>Add parent</button>}
            <button type="button" onClick={() => setOpen('spouse')}>Add spouse</button>
            <button type="button" onClick={() => setOpen('kid')}>Add kid</button>
          </div>
        </main>
      ) : (
        <main className="welcome">
          <h2>Start your family tree</h2>
          <p>Add yourself first, then your parents, spouse and kids. Everything stays on this device.</p>
          <button type="button" className="primary" onClick={() => setOpen('first')}>Add the first person</button>
          <button type="button" onClick={() => { change(() => example); select('david') }}>Look around an example family</button>
        </main>
      )}

      {open === 'first' && (
        <Dialog title="Add the first person" onClose={close}>
          <PersonForm submit="Add person" onSave={(details) => {
            const id = t.newId()
            change((now) => t.addPerson(now, id, details))
            select(id)
            close()
          }} />
        </Dialog>
      )}
      {person && (open === 'parent' || open === 'spouse' || open === 'kid') && (
        <RelativeDialog key={person.id + open} tree={tree} person={person} relation={open} onChange={change} onClose={close} />
      )}
      {person && open === 'edit' && (
        <Dialog key={person.id} title={`Edit ${person.name}`} onClose={close}>
          <PersonForm start={person} submit="Save changes" onSave={(details) => {
            change((now) => t.updatePerson(now, person.id, details))
            close()
          }} />
          <Links tree={tree} person={person} onUnlink={(id) => change((now) => t.unlink(now, person.id, id))} />
          <button type="button" className="danger" onClick={() => {
            const near = [...t.spousesOf(tree, person.id), ...t.parentsOf(tree, person.id), ...t.kidsOf(tree, person.id)][0]
            replace(t.removePerson(latest.current, person.id), `Deleted ${person.name}.`)
            if (near) select(near.id)
          }}>Delete {person.name}</button>
        </Dialog>
      )}
      {open === 'menu' && <Menu tree={tree} onReplace={replace} onClose={close} />}

      {notice && (
        <div className="notice" role="status">
          <span>{notice.text}</span>
          {notice.undo && <button type="button" onClick={() => { change(() => notice.undo!); setNotice(undefined) }}>Undo</button>}
        </div>
      )}
    </>
  )
}

function Search({ tree, onSelect }: { tree: t.Tree; onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const found = open ? t.search(tree, query) : []
  const go = (id: string) => {
    onSelect(id)
    setQuery('')
    setOpen(false)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  return (
    <div className="search" ref={root}
      onBlur={(e) => { if (!root.current!.contains(e.relatedTarget)) setOpen(false) }}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}>
      <input type="search" placeholder="Find a person" aria-label="Find a person" value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) go(found[0].id) }} />
      {open && (
        <ul>
          {found.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => go(p.id)}>
                {p.name} <small>{[p.birthYear, p.birthPlace].filter(Boolean).join(', ')}</small>
              </button>
            </li>
          ))}
          {!found.length && <li className="none">No one by that name</li>}
        </ul>
      )}
    </div>
  )
}

function Links({ tree, person, onUnlink }: { tree: t.Tree; person: t.Person; onUnlink: (id: string) => void }) {
  const linked = [
    ...t.parentsOf(tree, person.id).map((p) => [p, 'parent'] as const),
    ...t.spousesOf(tree, person.id).map((p) => [p, 'spouse'] as const),
    ...t.kidsOf(tree, person.id).map((p) => [p, 'kid'] as const),
  ]
  if (!linked.length) return null
  return (
    <section className="linked">
      <h3>Linked people</h3>
      <ul>
        {linked.map(([p, relation]) => (
          <li key={p.id}>
            <span>{p.name} <small>{relation}</small></span>
            <button type="button" className="quiet" aria-label={`Unlink ${p.name}`} onClick={() => onUnlink(p.id)}>Unlink</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Menu({ tree, onReplace, onClose }: {
  tree: t.Tree; onReplace: (tree: t.Tree, text: string) => void; onClose: () => void
}) {
  const [error, setError] = useState('')
  const [last, setLast] = useState(recall('backup'))
  const people = (n: number) => (n === 1 ? '1 person' : `${n} people`)

  function save() {
    const now = new Date()
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([t.toBackup(tree)], { type: 'application/json' }))
    link.download = `family-tree-${day}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    remember('backup', day)
    setLast(day)
  }

  async function load(file?: File) {
    if (!file) return
    try {
      const next = t.fromBackup(await file.text())
      onReplace(next, `Loaded ${people(next.length)} from the backup.`)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <Dialog title="Menu" onClose={onClose}>
      <div className="menu">
        <p>{people(tree.length)} in this tree, saved only on this device. Use a backup file to keep a copy or move the tree to another device.</p>
        <button type="button" disabled={!tree.length} onClick={save}>Save a backup file</button>
        <small>Last backup: {last ?? 'never'}</small>
        <label className="button">Load a backup file
          <input type="file" accept=".json,application/json" className="hidden-file"
            onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <small>This replaces the tree on this device.</small>
        {error && <p className="error" role="alert">{error}</p>}
        {tree.length > 0 && <button type="button" className="danger" onClick={() => onReplace([], 'Cleared the tree.')}>Clear the tree</button>}
      </div>
    </Dialog>
  )
}
