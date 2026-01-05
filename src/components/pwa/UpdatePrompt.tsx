import { useEffect, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function UpdatePrompt() {
  const [showUpdate, setShowUpdate] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    // Check for service worker updates
    if ('serviceWorker' in navigator) {
      try {
        navigator.serviceWorker.ready.then((reg) => {
          setRegistration(reg);
          
          // Listen for new service worker waiting
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  setShowUpdate(true);
                }
              });
            }
          });
        }).catch((err) => {
          console.warn('[SW] Erro ao registrar service worker:', err);
        });

        // Listen for controller change and reload
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          window.location.reload();
        });

        // Check for updates every 30 minutes
        const interval = setInterval(() => {
          navigator.serviceWorker.ready.then((reg) => {
            reg.update().catch((err) => {
              console.warn('[SW] Erro ao atualizar SW:', err);
            });
          }).catch((err) => {
            console.warn('[SW] Erro ao verificar atualização:', err);
          });
        }, 30 * 60 * 1000);

        return () => clearInterval(interval);
      } catch (err) {
        console.warn('[SW] Erro não crítico de Service Worker:', err);
      }
    }
  }, []);

  const handleUpdate = useCallback(() => {
    if (registration?.waiting) {
      // Tell the waiting SW to skip waiting and become active
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else if (registration) {
      // Force update check and reload
      registration.update().then(() => {
        window.location.reload();
      });
    } else {
      // Fallback: just reload
      window.location.reload();
    }
  }, [registration]);

  const handleDismiss = useCallback(() => {
    setShowUpdate(false);
  }, []);

  if (!showUpdate) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -100 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -100 }}
        className="fixed top-4 left-4 right-4 z-50 sm:left-auto sm:right-4 sm:max-w-sm"
      >
        <Card className="border-primary/20 shadow-xl bg-card/95 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <RefreshCw className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground text-sm">
                  Nova versão disponível!
                </h3>
                <p className="text-xs text-muted-foreground">
                  Atualize para ter as últimas melhorias.
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleUpdate}>
                  Atualizar
                </Button>
                <Button size="sm" variant="ghost" onClick={handleDismiss}>
                  Depois
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
