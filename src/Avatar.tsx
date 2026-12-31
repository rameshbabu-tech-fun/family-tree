import type { Details } from './tree'

const hair = {
  woman: 'M15 41V22a13 13 0 0 1 26 0v19z',
  man: 'M17 23a11 11 0 0 1 22 0z',
  neutral: '',
}

export function Avatar({ person }: { person: Pick<Details, 'avatar' | 'photo'> }) {
  if (person.photo) return <img className="avatar" src={person.photo} alt="" />
  return (
    <svg className={`avatar ${person.avatar}`} viewBox="0 0 56 56" aria-hidden="true">
      <rect width="56" height="56" className="back" />
      <path d={hair[person.avatar]} className="body" />
      <path d="M9 56a19 15 0 0 1 38 0z" className="body" />
      <circle cx="28" cy="25" r="9.5" className="face" />
    </svg>
  )
}
