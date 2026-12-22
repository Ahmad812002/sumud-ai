import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Loads something when the page opens. Returns { data, error, loading, reload, setData }.
 * `load` must be defined outside the component or memoised. A failed reload keeps the old data.
 */
export function useLoad(load) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true })
  const latest = useRef(0)

  const run = useCallback(() => {
    const turn = ++latest.current
    return load().then(
      data => turn === latest.current && setState({ data, error: null, loading: false }),
      error => turn === latest.current && setState(old => ({ ...old, error, loading: false })),
    )
  }, [load])

  useEffect(() => {
    run()
    const turns = latest
    return () => {
      turns.current++ // ignore answers that arrive after the page has closed
    }
  }, [run])

  const reload = useCallback(() => {
    setState(old => ({ ...old, loading: true }))
    return run()
  }, [run])
  const setData = useCallback(data => setState({ data, error: null, loading: false }), [])

  return { ...state, reload, setData }
}
