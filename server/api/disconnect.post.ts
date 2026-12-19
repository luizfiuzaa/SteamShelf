export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  deleteCookie(event, 'steam_session', { path: '/api', httpOnly: true, secure: !import.meta.dev, sameSite: 'strict' })
  return { disconnected: true }
})
