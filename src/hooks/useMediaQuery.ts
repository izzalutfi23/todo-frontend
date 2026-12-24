import { useCallback, useSyncExternalStore } from 'react'

/**
 * Membaca media query secara reaktif tanpa effect + setState.
 * Dipakai untuk memilih tampilan board/list di desktop dan tab status di mobile.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onStoreChange)
      return () => media.removeEventListener('change', onStoreChange)
    },
    [query],
  )

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}
