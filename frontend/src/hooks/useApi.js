import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

function depsEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

/**
 * Declarative data loader returning { data, error, loading, reload, setData }.
 * Automatically cancels in-flight requests on dependency change or unmount.
 */
export default function useApi(loadFn, deps = []) {
  const [prevDeps, setPrevDeps] = useState(deps);
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  if (!depsEqual(prevDeps, deps)) {
    setPrevDeps(deps);
    setState((prev) => ({ ...prev, loading: true, error: null }));
  }

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;

    Promise.resolve(loadFn(controller.signal))
      .then((res) => {
        if (!ignore) {
          setState({ data: res.data, error: null, loading: false });
        }
      })
      .catch((err) => {
        if (!ignore && !axios.isCancel(err) && err?.name !== 'CanceledError') {
          setState({ data: null, error: err, loading: false });
        }
      });

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [...deps, version]); // eslint-disable-line react-hooks/exhaustive-deps

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setVersion((v) => v + 1);
  }, []);

  const setData = useCallback((data) => setState({ data, error: null, loading: false }), []);

  return { ...state, reload, setData };
}
