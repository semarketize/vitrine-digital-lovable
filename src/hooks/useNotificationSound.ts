import { useCallback, useRef, useEffect } from "react";

// Base64 encoded cash register "ka-ching" sound
const CASH_REGISTER_SOUND_BASE64 = "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTcIGWi77eefTRAMUKfj8LZjHAY4ktfyy3ksBSR3x/DdkEAKFF606+uoVRQKRp/g8r5sIQUrgs7y2Ik3CBlou+3nn00QDFCn4/C2YxwGOJLX8st5LAUkd8fw3ZBAC=";

export function useNotificationSound() {
  const cashSoundRef = useRef<HTMLAudioElement | null>(null);
  
  // Pré-carrega o áudio para reprodução instantânea
  useEffect(() => {
    // Use base64 encoded sound directly for reliability
    cashSoundRef.current = new Audio(CASH_REGISTER_SOUND_BASE64);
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
