import { useSyncExternalStore } from 'react'

function subscribe(onChange) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

const getOnlineStatus = () => navigator.onLine

export function useOnlineStatus() {
  return useSyncExternalStore(subscribe, getOnlineStatus)
}
