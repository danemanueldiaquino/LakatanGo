import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const login = useCallback((token, user) => setSession({ token, user }), [])
  const updateUser = useCallback((user, token) => setSession((current) => current && ({
    ...current,
    token: token || current.token,
    user: { ...current.user, ...user },
  })), [])
  const logout = useCallback(() => setSession(null), [])

  const value = useMemo(
    () => ({
      token: session?.token ?? null,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.token),
      login,
      updateUser,
      logout,
    }),
    [login, logout, session, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
