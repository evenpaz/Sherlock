import { useState, useEffect, useCallback } from 'react'
import { getProjects, getTables, getProcedures } from '../api/client.js'

export default function useProjects() {
  const [projects,   setProjects]   = useState([])
  const [tables,     setTables]     = useState({ tables: {}, files: [] })
  const [procedures, setProcedures] = useState({ procedures: {}, files: [] })
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [proj, tbl, proc] = await Promise.all([
        getProjects(),
        getTables(),
        getProcedures(),
      ])
      setProjects(proj.projects ?? [])
      setTables(tbl)
      setProcedures(proc)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  return { projects, tables, procedures, loading, error, refetch: fetch }
}
