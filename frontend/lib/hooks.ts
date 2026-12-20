import { useState, useEffect } from 'react';

/**
 * Returns a debounced copy of `value` that updates only after `delayMs`
 * of inactivity. Useful for search inputs to avoid excessive API calls.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
