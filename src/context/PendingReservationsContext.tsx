import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { getMessaging, onMessage } from '@react-native-firebase/messaging';
import { reservationApi } from '../api/reservationApi';
import { Reservation } from '../types/reservation';

// How often to re-check while the app is open, in case a push
// notification was missed.
const POLL_INTERVAL_MS = 30000;

interface PendingReservationsValue {
  pendingCount: number;
  refreshPendingCount: () => Promise<void>;
  // Lets the Reservations screen update the badge from data it already has.
  setFromReservations: (reservations: Reservation[]) => void;
}

const PendingReservationsContext = createContext<PendingReservationsValue>({
  pendingCount: 0,
  refreshPendingCount: async () => {},
  setFromReservations: () => {},
});

function todayString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// Reservations still waiting for staff to confirm. Past days are skipped so
// old, never-handled bookings don't keep the badge up forever.
function countPending(reservations: Reservation[]): number {
  const today = todayString();
  return reservations.filter((r) => r.status === 'PENDING' && r.reservationDate >= today).length;
}

export function PendingReservationsProvider({ children }: { children: React.ReactNode }) {
  const [pendingCount, setPendingCount] = useState(0);

  const setFromReservations = useCallback((reservations: Reservation[]) => {
    setPendingCount(countPending(reservations));
  }, []);

  const refreshPendingCount = useCallback(async () => {
    try {
      const pending = await reservationApi.getAll('PENDING');
      setPendingCount(countPending(pending));
    } catch {
      // Keep the last known count if the backend can't be reached.
    }
  }, []);

  useEffect(() => {
    refreshPendingCount();

    // Re-check right away when a push notification (e.g. "New Reservation")
    // arrives while the app is open, and when the app comes back to the
    // foreground.
    const unsubscribeMessages = onMessage(getMessaging(), () => {
      refreshPendingCount();
    });
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshPendingCount();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refreshPendingCount();
    }, POLL_INTERVAL_MS);

    return () => {
      unsubscribeMessages();
      appStateSub.remove();
      clearInterval(timer);
    };
  }, [refreshPendingCount]);

  const value = useMemo(
    () => ({ pendingCount, refreshPendingCount, setFromReservations }),
    [pendingCount, refreshPendingCount, setFromReservations]
  );

  return (
    <PendingReservationsContext.Provider value={value}>{children}</PendingReservationsContext.Provider>
  );
}

export function usePendingReservations() {
  return useContext(PendingReservationsContext);
}
