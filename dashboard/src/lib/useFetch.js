import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./api";

/** GET `path` on mount. Returns { data, error, loading, reload, setData }. */
export const useFetch = (path, pick = (d) => d) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(path);
      setData(pick(res.data));
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
};
