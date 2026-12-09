import { useEffect, useState } from 'react'

// A tiny router: just enough for 4 pages, so we don't need a routing library.
// The URL in the address bar is the "source of truth" for which page shows.

export type Path = '/login' | '/dashboard' | '/projects/new' | '/team'

// Change the URL without reloading the page, then tell listeners about it.
export function navigate(path: Path) {
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

// React hook: returns the current path and re-renders when it changes
// (on navigate() above, or when the user presses Back/Forward).
export function usePath(): string {
  const [path, setPath] = useState(window.location.pathname)
  useEffect(() => {
    const onChange = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onChange)
    return () => window.removeEventListener('popstate', onChange)
  }, [])
  return path
}
