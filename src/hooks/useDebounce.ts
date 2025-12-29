import { useState, useEffect, useRef } from "react";

export function useDebounce<T>(value: T, delay: number, immediate?: boolean): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const isFirstRender = useRef(true);

  useEffect(() => {
    // On first render with immediate=true, set value immediately
    if (isFirstRender.current && immediate && value) {
      setDebouncedValue(value);
      isFirstRender.current = false;
      return;
    }
    
    isFirstRender.current = false;

    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay, immediate]);

  return debouncedValue;
}
