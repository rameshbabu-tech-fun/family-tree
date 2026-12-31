import { useState } from 'react'
import { Dialog } from './Dialog'
import { PersonForm } from './PersonForm'
import * as t from './tree'

interface Props {
  tree: t.Tree
  person: t.Person
  relation: t.Relation
  onChange: (fn: (tree: t.Tree) => t.Tree) => void
  onClose: () => void
}

/** Adds a parent, spouse or kid: either a new person or someone already in the tree. */
export function RelativeDialog({ tree, person, relation, onChange, onClose }: Props) {
  const spouses = t.spousesOf(tree, person.id)
  const firstParent = t.parentsOf(tree, person.id)[0]
  const singleKids = t.kidsOf(tree, person.id).filter((k) => k.parents.length === 1)
  const candidates = t.search(tree, '').filter((p) => t.canLink(tree, person.id, relation, p.id))

  const [existing, setExisting] = useState(false)
  const [chosen, setChosen] = useState('')
  const [otherParent, setOtherParent] = useState(spouses.length === 1 ? spouses[0].id : '')
  const [marryParents, setMarryParents] = useState(true)
  const [shareKids, setShareKids] = useState(false)

  function connect(current: t.Tree, id: string) {
    let next = t.link(current, person.id, relation, id)
    if (relation === 'kid' && otherParent) next = t.link(next, otherParent, 'kid', id)
    if (relation === 'parent' && firstParent && marryParents) next = t.link(next, firstParent.id, 'spouse', id)
    if (relation === 'spouse' && shareKids) for (const k of singleKids) next = t.link(next, k.id, 'parent', id)
    return next
  }

  const extras = (
    <>
      {relation === 'kid' && spouses.length > 0 && (
        <label>Other parent
          <select value={otherParent} onChange={(e) => setOtherParent(e.target.value)}>
            {spouses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value="">Someone else, or not known</option>
          </select>
        </label>
      )}
      {relation === 'parent' && firstParent && (
        <label className="choice">
          <input type="checkbox" checked={marryParents} onChange={(e) => setMarryParents(e.target.checked)} />
          Also the spouse of {firstParent.name}
        </label>
      )}
      {relation === 'spouse' && singleKids.length > 0 && (
        <label className="choice">
          <input type="checkbox" checked={shareKids} onChange={(e) => setShareKids(e.target.checked)} />
          Also a parent of {singleKids.map((k) => k.name).join(', ')}
        </label>
      )}
    </>
  )

  return (
    <Dialog title={`Add a ${relation} for ${person.name}`} onClose={onClose}>
      {candidates.length > 0 && (
        <div className="tabs">
          <button type="button" aria-pressed={!existing} onClick={() => setExisting(false)}>New person</button>
          <button type="button" aria-pressed={existing} onClick={() => setExisting(true)}>Already in the tree</button>
        </div>
      )}
      {existing ? (
        <form onSubmit={(e) => { e.preventDefault(); onChange((now) => connect(now, chosen)); onClose() }}>
          <label>Person
            <select value={chosen} onChange={(e) => setChosen(e.target.value)} required>
              <option value="" disabled>Choose a person</option>
              {candidates.map((p) => <option key={p.id} value={p.id}>{p.name}{p.birthYear ? ` (${p.birthYear})` : ''}</option>)}
            </select>
          </label>
          {extras}
          <button className="primary">Link {relation}</button>
        </form>
      ) : (
        <PersonForm submit={`Add ${relation}`} onSave={(details) => {
          const id = t.newId()
          onChange((now) => connect(t.addPerson(now, id, details), id))
          onClose()
        }}>{extras}</PersonForm>
      )}
    </Dialog>
  )
}
