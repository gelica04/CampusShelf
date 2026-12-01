import React, { createContext, useState } from 'react'

export const AuthContext = createContext(null)

const tokenKey = 'campusshelf_token'
const userKey = 'campusshelf_user'
const signedOut = { token: '', user: null }

function readSession() {
  try {
    const token = sessionStorage.getItem(tokenKey)
    const user = JSON.parse(sessionStorage.getItem(userKey))
    if (token && user?.role) return { token, user }
  } catch {
    // An unavailable or invalid browser session is treated as signed out.
  }
  return signedOut
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)

  function saveSession({ token, user }) {
    if (!token || !user?.role) throw new Error('Sign-in did not return a valid session.')
    sessionStorage.setItem(userKey, JSON.stringify(user))
    sessionStorage.setItem(tokenKey, token)
    setSession({ token, user })
  }

  function clearSession() {
    sessionStorage.removeItem(tokenKey)
    sessionStorage.removeItem(userKey)
    setSession(signedOut)
  }

  return (
    <AuthContext.Provider value={{ ...session, saveSession, clearSession }}>
      {children}
    </AuthContext.Provider>
  )
}
