import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { messageFor } from "@/lib/api";

export function useResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const value = await load();
      if (id === requestId.current) setData(value);
    } catch (reason) {
      if (id === requestId.current) {
        setData(null);
        setError(messageFor(reason));
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        requestId.current += 1;
      };
    }, [reload]),
  );
  return { data, loading, error, reload };
}
