/** Same rules as SignUpRequest in routers/auth.py. `needs` completes "Your password still needs …". */
export const PASSWORD_RULES = [
  // Characters, not UTF-16 units, and digits of any script: that is how Python counts them.
  { needs: 'at least 15 characters', test: value => [...value].length >= 15 },
  { needs: 'an uppercase letter', test: value => /[A-Z]/.test(value) },
  { needs: 'a lowercase letter', test: value => /[a-z]/.test(value) },
  { needs: 'a number', test: value => /\p{Nd}/u.test(value) },
  { needs: 'a special character', test: value => /[^A-Za-z0-9\s]/.test(value) },
]

const list = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** What is still wrong with a new password, in one sentence, or null when it is fine. */
export function passwordProblem(password) {
  const missing = PASSWORD_RULES.filter(rule => !rule.test(password)).map(rule => rule.needs)
  return missing.length ? `Your password still needs ${list.format(missing)}.` : null
}

// Good enough to catch typos before sending; the server has the final say.
export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
export const EMAIL_PROBLEM = 'Enter your email address, like name@example.com.'

/** Only ever return to a page inside the app. */
export function safeNext(params) {
  const next = params.get('next') ?? ''
  return /^\/app(\/|\?|$)/.test(next) ? next : '/app'
}

export const toSession = (data, email) => ({
  access_token: data.access_token,
  refresh_token: data.refresh_token,
  user_id: data.user_id,
  email: email.trim().toLowerCase(),
})
