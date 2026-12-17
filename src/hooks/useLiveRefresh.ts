import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getMessaging, onMessage } from '@react-native-firebase/messaging';

// How often a visible list re-checks the backend, in case a push
// notification never arrives (no internet at that moment, Firebase delay…).
const DEFAULT_INTERVAL_MS = 20000;

// Keeps a screen's data fresh while it is on screen, without pulling down:
// reloads when a push notification arrives, when the app comes back to the
// foreground, and every 20 seconds. Pass a stable (useCallback) function
// that reloads quietly, without error popups.
export function useLiveRefresh(refresh: () => void, intervalMs = DEFAULT_INTERVAL_MS) {
  useFocusEffect(
    useCallback(() => {
      const unsubscribeMessages = onMessage(getMessaging(), () => refresh());
      const appStateSub = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      const timer = setInterval(() => {
        if (AppState.currentState === 'active') refresh();
      }, intervalMs);

      return () => {
        unsubscribeMessages();
        appStateSub.remove();
        clearInterval(timer);
      };
    }, [refresh, intervalMs])
  );
}
