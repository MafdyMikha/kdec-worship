import { describe, expect, it } from 'vitest'
import {
  canAccessAdminControl, canManageWorship, getAccessLevel, hasAnyPermission,
  hasPermission, isAdminUser, isSuperAdminUser,
} from './permissions.js'

const user = (accessLevel, extra = {}) => ({ accessLevel, status: 'active', ...extra })

describe('access levels', () => {
  it('ranks super admin, admin, leader and member correctly', () => {
    expect(isSuperAdminUser(user('super_admin'))).toBe(true)
    expect(isAdminUser(user('super_admin'))).toBe(true)
    expect(isAdminUser(user('admin'))).toBe(true)
    expect(isSuperAdminUser(user('admin'))).toBe(false)
    expect(isAdminUser(user('leader'))).toBe(false)
    expect(isAdminUser(user('member'))).toBe(false)
  })

  it('falls back to member for unknown or missing data', () => {
    expect(getAccessLevel({})).toBe('member')
    expect(getAccessLevel(null)).toBe('member')
    expect(getAccessLevel({ accessLevel: 'owner' })).toBe('member')
  })
})

describe('hasPermission', () => {
  it('gives an ordinary member only service viewing by default', () => {
    const member = user('member')
    expect(hasPermission(member, 'services.view')).toBe(true)
    for (const permission of ['users.view', 'services.edit', 'invitations.manage', 'reports.view', 'settings.manage']) {
      expect(hasPermission(member, permission)).toBe(false)
    }
  })

  it('lets leaders manage worship but not users, invitations or settings', () => {
    const leader = user('leader')
    expect(canManageWorship(leader)).toBe(true)
    expect(hasPermission(leader, 'invitations.manage')).toBe(false)
    expect(hasPermission(leader, 'settings.manage')).toBe(false)
    expect(canAccessAdminControl(leader)).toBe(false)
  })

  it('gives admins invitations but not permission management', () => {
    const admin = user('admin')
    expect(hasPermission(admin, 'invitations.manage')).toBe(true)
    expect(hasPermission(admin, 'permissions.manage')).toBe(false)
  })

  it('gives super admins every permission', () => {
    expect(hasPermission(user('super_admin'), 'permissions.manage')).toBe(true)
    expect(hasPermission(user('super_admin'), 'anything.at.all')).toBe(true)
  })

  it('denies everything to inactive, on-leave and signed-out users', () => {
    expect(hasPermission(user('super_admin', { status: 'inactive' }), 'services.view')).toBe(false)
    expect(hasPermission(user('admin', { status: 'on-leave' }), 'services.view')).toBe(false)
    expect(hasPermission(null, 'services.view')).toBe(false)
    expect(hasPermission(undefined, 'services.view')).toBe(false)
  })

  it('uses the permission list loaded from the database when present', () => {
    const custom = user('leader', { permissions: ['reports.view'] })
    expect(hasPermission(custom, 'reports.view')).toBe(true)
    expect(hasPermission(custom, 'services.edit')).toBe(false)
  })

  it('adds ministry-role permissions on top of the access level', () => {
    const pastoral = user('member', { ministryRoles: ['pastoral_admin'] })
    expect(hasPermission(pastoral, 'reports.view')).toBe(true)
    expect(hasPermission(pastoral, 'services.edit')).toBe(false)
  })

  it('hasAnyPermission requires an array and at least one match', () => {
    expect(hasAnyPermission(user('member'), ['users.view', 'services.view'])).toBe(true)
    expect(hasAnyPermission(user('member'), ['users.view'])).toBe(false)
    expect(hasAnyPermission(user('admin'), 'users.view')).toBe(false)
  })
})
