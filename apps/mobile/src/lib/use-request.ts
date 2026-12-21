import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage } from '@/lib/api/client';

type State<T> = {
  data: T | null;
  error: string | null;
  rawError: unknown;
  loading: boolean;
  /** deps key of the last finished auto request */
  key: string | null;
};

/**
 * Minimal async state for one API call (TanStack Query can replace this later).
 * `fn` must be stable (a module-level function). Pass `auto` to run on mount
 * and again whenever `deps` change.
 */
export function useRequest<T, A extends unknown[]>(
  fn: (...args: A) => Promise<T>,
  opts: { auto?: A; deps?: unknown[] } = {},
) {
  const [state, setState] = useState<State<T>>({ data: null, error: null, rawError: null, loading: false, key: null });
  const latest = useRef(0);
  const autoKey = opts.auto ? JSON.stringify(opts.deps ?? []) : null;
  const autoArgs = opts.auto;

  const run = useCallback(
    async (...args: A): Promise<T | null> => {
      const id = ++latest.current;
      setState((s) => ({ ...s, loading: true, error: null, rawError: null }));
      try {
        const data = await fn(...args);
        if (id === latest.current) setState((s) => ({ ...s, data, loading: false }));
        return data;
      } catch (err) {
        if (id === latest.current) setState((s) => ({ ...s, error: errorMessage(err), rawError: err, loading: false }));
        return null;
      }
    },
    [fn],
  );

  useEffect(() => {
    if (autoKey === null || !autoArgs) return;
    const id = ++latest.current;
    fn(...autoArgs).then(
      (data) => {
        if (id === latest.current) setState({ data, error: null, rawError: null, loading: false, key: autoKey });
      },
      (err: unknown) => {
        if (id === latest.current) {
          setState({ data: null, error: errorMessage(err), rawError: err, loading: false, key: autoKey });
        }
      },
    );
    // re-run only when the caller's deps change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoKey]);

  const setData = useCallback((data: T | null) => setState((s) => ({ ...s, data, error: null, rawError: null })), []);

  return {
    data: state.data,
    setData,
    error: state.error,
    rawError: state.rawError,
    loading: state.loading || (autoKey !== null && state.key !== autoKey),
    run,
  };
}
