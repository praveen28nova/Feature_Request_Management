import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Syncs list filters and pagination to URL query parameters.
 */
export default function useUrlFilters() {
  const [params, setParams] = useSearchParams();

  const get = useCallback((key, fallback = '') => params.get(key) ?? fallback, [params]);

  const set = useCallback((key, value) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === '' || value === null || value === undefined) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
      if (key !== 'page') {
        next.delete('page');
      }
      return next;
    });
  }, [setParams]);

  const reset = useCallback(() => setParams({}), [setParams]);

  return { params, get, set, reset };
}
