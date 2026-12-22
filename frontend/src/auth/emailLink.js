/**
 * Where to go when the page was opened from the link in our confirmation email,
 * or null for every other visit. Pure, so main.jsx can run it before anything renders.
 *
 * Supabase sends people back to the site root with the outcome in the address:
 *   #access_token=…&type=signup, or ?code=…                 the email is confirmed
 *   #error=…&error_code=otp_expired (sometimes in the query)   the link no longer works
 *
 * The tokens are thrown away on purpose. Anyone could send a link that carries their own
 * session, and using it would sign the reader in to someone else's account.
 */
export function emailLinkTarget({ pathname, search, hash }) {
  if (pathname !== '/') return null
  const query = new URLSearchParams(search)
  const fragment = new URLSearchParams(hash.replace(/^#/, ''))
  const read = name => fragment.get(name) || query.get(name)

  if (read('error') || read('error_code')) {
    return `/signin?link=${read('error_code') === 'otp_expired' ? 'expired' : 'failed'}`
  }
  if (fragment.get('access_token')) {
    // Other kinds of email link carry tokens too. Drop those just the same, but claim nothing.
    return fragment.get('type') === 'signup' ? '/signin?link=confirmed' : '/signin'
  }
  return query.get('code') ? '/signin?link=confirmed' : null
}
