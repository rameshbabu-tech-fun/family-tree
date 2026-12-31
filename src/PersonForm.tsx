import { useState, type ReactNode } from 'react'
import { Avatar } from './Avatar'
import { shrinkPhoto } from './storage'
import { isYear, type Avatar as AvatarKind, type Details } from './tree'

interface Props {
  start?: Details
  submit: string
  onSave: (details: Details) => void
  children?: ReactNode
}

export function PersonForm({ start, submit, onSave, children }: Props) {
  const [name, setName] = useState(start?.name ?? '')
  const [year, setYear] = useState(start?.birthYear?.toString() ?? '')
  const [place, setPlace] = useState(start?.birthPlace ?? '')
  const [avatar, setAvatar] = useState<AvatarKind>(start?.avatar ?? 'neutral')
  const [photo, setPhoto] = useState(start?.photo)
  const [error, setError] = useState('')

  async function choosePhoto(file?: File) {
    if (!file) return
    try {
      setPhoto(await shrinkPhoto(file))
      setError('')
    } catch {
      setError('That picture could not be opened. Try a JPEG or PNG photo.')
    }
  }

  function save() {
    const birthYear = year.trim() ? Number(year) : undefined
    if (!name.trim()) return setError('Enter a full name.')
    if (birthYear !== undefined && !isYear(birthYear)) return setError(`Enter a birth year up to ${new Date().getFullYear()}.`)
    onSave({ name: name.trim(), birthYear, birthPlace: place.trim() || undefined, avatar, photo })
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="photo-row">
        <Avatar person={{ avatar, photo }} />
        <div>
          <label className="button">
            {photo ? 'Change photo' : 'Add photo'}
            <input type="file" accept="image/*" className="hidden-file"
              onChange={(e) => { void choosePhoto(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {photo && <button type="button" className="quiet" onClick={() => setPhoto(undefined)}>Remove photo</button>}
        </div>
      </div>
      <label>Full name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" autoCapitalize="words" autoFocus />
      </label>
      <div className="two">
        <label>Birth year
          <input value={year} onChange={(e) => setYear(e.target.value)} inputMode="numeric" autoComplete="off" />
        </label>
        <label>Place of birth
          <input value={place} onChange={(e) => setPlace(e.target.value)} autoComplete="off" autoCapitalize="words" />
        </label>
      </div>
      {!photo && (
        <fieldset>
          <legend>Avatar</legend>
          {(['woman', 'man', 'neutral'] as const).map((kind) => (
            <label key={kind} className="choice">
              <input type="radio" name="avatar" checked={avatar === kind} onChange={() => setAvatar(kind)} />
              {{ woman: 'Woman', man: 'Man', neutral: 'Neutral' }[kind]}
            </label>
          ))}
        </fieldset>
      )}
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary">{submit}</button>
    </form>
  )
}
