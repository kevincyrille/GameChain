import { useCallback, useEffect, useRef, useState } from "react";

// Charge des données, les rafraîchit périodiquement et expose reload().
export function useLoad(loader, deps = [], interval = 15000) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const request = useRef(0);

  const reload = useCallback(async () => {
    const current = ++request.current;
    try {
      const data = await loader();
      if (current === request.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (current === request.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setState({ data: null, error: null, loading: true });
    reload();
    const id = interval ? setInterval(reload, interval) : null;
    return () => {
      request.current++;
      if (id) clearInterval(id);
    };
  }, [reload, interval]);

  return { ...state, reload };
}
