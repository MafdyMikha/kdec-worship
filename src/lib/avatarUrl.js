/**
 * Profile photos are shown only when they live in this project's Supabase
 * Storage. Members can write their own avatar_url, so any other address
 * (including another *.supabase.co project) is ignored rather than loaded
 * on teammates' screens.
 */
export function safeAvatarUrl(value, supabaseUrl) {
  if (!value || !supabaseUrl) return ''
  try {
    const project = new URL(supabaseUrl)
    const url = new URL(String(value))
    if (url.protocol !== 'https:' || url.origin !== project.origin) return ''
    if (!url.pathname.startsWith('/storage/v1/object/') && !url.pathname.startsWith('/storage/v1/render/image/')) return ''
    if (url.username || url.password) return ''
    return url.href
  } catch {
    return ''
  }
}
