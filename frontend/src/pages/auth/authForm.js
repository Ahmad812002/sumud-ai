export const MIN_PASSWORD = 10 // same rule as SignUpRequest in routers/auth.py

// Good enough to catch typos before sending; the server has the final say.
export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())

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
