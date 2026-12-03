import { useEffect } from 'react'
import { useSession } from '../auth'
import { startNotebookSync } from './sync'

export function useNotebookSync(): void {
  const session = useSession()
  const userId = session.data?.user?.notebooks_enabled ? session.data.user.id : undefined

  useEffect(() => {
    if (!userId) return
    return startNotebookSync(userId)
  }, [userId])
}
