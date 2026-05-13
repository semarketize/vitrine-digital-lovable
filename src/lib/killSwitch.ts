/**
 * Kill Switch - Força atualização do Service Worker e cache em novos deploys
 *
 * Funcionamento:
 * 1. No build, o Vite gera /version.json com um BUILD_ID único.
 * 2. Em runtime, comparamos o BUILD_ID embutido no bundle (import.meta.env.VITE_BUILD_ID)
 *    com o /version.json servido pela rede (sempre fresh, sem cache).
 * 3. Se forem diferentes, significa que há um deploy novo no servidor mas o usuário
 *    está com um bundle antigo (provavelmente servido por SW). Disparamos o kill switch:
 *    desregistra todos os SWs, limpa caches e recarrega.
 *
 * Também faz um check periódico (a cada 5 min) enquanto a aba está aberta.
 */

const BUILD_ID = (import.meta as any).env?.VITE_BUILD_ID as string | undefined;
const VERSION_URL = "/version.json";
const CHECK_INTERVAL_MS = 5 * 60 * 1000; // 5 minutos
const STORAGE_KEY = "kill_switch_build_id";

let killing = false;

async function fetchRemoteBuildId(): Promise<string | null> {
  try {
    const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { "cache-control": "no-cache" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.buildId === "string" ? data.buildId : null;
  } catch {
    return null;
  }
}

async function killAndReload(reason: string): Promise<void> {
  if (killing) return;
  killing = true;
  console.warn(`[KillSwitch] Disparado: ${reason}. Limpando SW e caches...`);

  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
  } catch (e) {
    console.warn("[KillSwitch] Erro ao desregistrar SW:", e);
  }

  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
  } catch (e) {
    console.warn("[KillSwitch] Erro ao limpar caches:", e);
  }

  try {
    if (BUILD_ID) localStorage.setItem(STORAGE_KEY, BUILD_ID);
  } catch {}

  // Pequeno delay para garantir que unregister propagou
  setTimeout(() => {
    window.location.reload();
  }, 50);
}

async function checkVersion(): Promise<void> {
  if (!BUILD_ID) return; // Sem build id (dev), não faz nada
  const remote = await fetchRemoteBuildId();
  if (!remote) return;

  if (remote !== BUILD_ID) {
    await killAndReload(`build local ${BUILD_ID} != remoto ${remote}`);
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, BUILD_ID);
  } catch {}
}

export function initKillSwitch(): void {
  if (typeof window === "undefined") return;
  if (!BUILD_ID) return;

  // Check inicial (não bloqueia render)
  setTimeout(() => {
    void checkVersion();
  }, 1500);

  // Check periódico
  setInterval(() => {
    void checkVersion();
  }, CHECK_INTERVAL_MS);

  // Check ao voltar para a aba
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkVersion();
    }
  });
}
