import { useCallback, useRef, useEffect } from "react";

export function useNotificationSound() {
  const cashSoundRef = useRef<HTMLAudioElement | null>(null);
  
  // Pré-carrega o áudio para reprodução instantânea
  useEffect(() => {
    cashSoundRef.current = new Audio("/sounds/cash-register.mp3");
    cashSoundRef.current.preload = "auto";
    cashSoundRef.current.volume = 0.7;
  }, []);

  const playOrderSound = useCallback(() => {
    if (cashSoundRef.current) {
      cashSoundRef.current.currentTime = 0;
      cashSoundRef.current.play().catch(console.error);
    }
  }, []);

  return { playOrderSound };
}
