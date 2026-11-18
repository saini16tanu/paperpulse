import { useCallback, useEffect, useState } from 'react';

/**
 * Small helper hook: runs an async function and tracks loading / error / data.
 * `deps` works like useEffect deps: when they change, the call runs again.
 * Returns { data, error, loading, reload }.
 */
export function useApi(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  const reload = useCallback(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    run()
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((error) => !cancelled && setState({ data: null, error, loading: false }));
    return () => {
      cancelled = true; // ignore results from an old request
    };
  }, [run]);

  useEffect(() => reload(), [reload]);

  return { ...state, reload };
}
