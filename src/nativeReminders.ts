/**
 * nativeReminders.ts — Haven Space
 *
 * Les rappels programmés (planning, traitements, hydratation, sauvegarde) n'existent plus dans l'app.
 * Ce fichier ne garde que de quoi savoir si on tourne dans l'app Android, et le nettoyage des rappels
 * que d'anciennes versions avaient confiés au système : sans cela, Android continuerait de les faire sonner.
 */

export const isNativeApp = (): boolean => {
  try {
    const cap = (window as any).Capacitor;
    return !!cap && !!cap.isNativePlatform?.();
  } catch {
    return false;
  }
};

// Plage d'identifiants qu'utilisaient les anciens rappels programmés. Les notifications immédiates
// (messages, switchs) ont des identifiants aléatoires hors de cette plage : on n'y touche jamais.
const ID_BASE = 700_000_000;
const ID_SPAN = 100_000;

/** Annule les anciens rappels programmés. Renvoie true si le nettoyage a abouti. */
export async function cancelAllNativeReminders(): Promise<boolean> {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const pending = await LocalNotifications.getPending();
    const ours = pending.notifications.filter(n => n.id >= ID_BASE && n.id < ID_BASE + ID_SPAN);
    if (ours.length > 0) await LocalNotifications.cancel({ notifications: ours.map(n => ({ id: n.id })) });
    return true;
  } catch (e) {
    console.warn('[Haven Space] Annulation des anciens rappels natifs impossible :', e);
    return false;
  }
}
