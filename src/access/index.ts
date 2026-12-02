import type { Access, FieldAccess } from 'payload'

// Prijíma User z req aj ClientUser z admin UI.
export const isAdmin = (user: unknown): boolean =>
  typeof user === 'object' && user !== null && 'role' in user && user.role === 'admin'

/** Prihlásený používateľ (admin aj editor). */
export const authenticated: Access = ({ req }) => Boolean(req.user)

export const adminOnly: Access = ({ req }) => isAdmin(req.user)

/** Admin vidí všetkých, editor len seba. */
export const adminOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  if (isAdmin(req.user)) return true
  return { id: { equals: req.user.id } }
}

export const adminOnlyField: FieldAccess = ({ req }) => isAdmin(req.user)

/** Verejné čítanie (obsah webu). */
export const anyone: Access = () => true

/** Verejnosť číta len publikované dokumenty, prihlásený aj koncepty. */
export const publishedOrAuthenticated: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}

/** Štandardné práva obsahových kolekcií: čítanie verejné, zápis editor | admin. */
export const contentAccess = {
  read: anyone,
  create: authenticated,
  update: authenticated,
  delete: authenticated,
}
