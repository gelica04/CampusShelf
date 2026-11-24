
import { useEffect, useState } from 'react'

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  useEffect(() => {
    const updateStatus = () => {
      setIsOnline(navigator.onLine)
    }

    window.addEventListener('online', updateStatus)
    window.addEventListener('offline', updateStatus)

    return () => {
      window.removeEventListener('online', updateStatus)
      window.removeEventListener('offline', updateStatus)
    }
  }, [])

  if (isOnline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        top: '12px',
        left: '12px',
        right: '12px',
        maxWidth: '520px',
        margin: '0 auto',
        padding: '14px 20px',
        background: '#382039',
        color: '#ffffff',
        borderRadius: '12px',
        textAlign: 'center',
        fontSize: '14px',
        fontWeight: '600',
        zIndex: 99999,
        boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
      }}
    >
      📡 Offline Mode — You can browse saved books.
      Login, AI and Maya payment require internet.
    </div>
  )
}
