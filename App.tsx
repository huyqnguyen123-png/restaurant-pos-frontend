import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ActivityIndicator, View } from 'react-native';
import RootNavigator from './src/navigation/RootNavigator';
import { initApiClient } from './src/api/client';
import { listenForForegroundNotifications, setupPushNotifications } from './src/services/NotificationService';
import { PendingReservationsProvider } from './src/context/PendingReservationsContext';

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initApiClient()
      // Push notification setup runs after the API client is ready (it
      // needs apiClient's baseURL configured to register the device token
      // with the correct backend), but a permission dialog or a slow
      // network call here should never block the app from loading — so
      // its own failures are caught and logged rather than propagated.
      .then(() => setupPushNotifications().catch((err) => console.warn('Push notification setup failed:', err)))
      .finally(() => setReady(true));

    const stopListening = listenForForegroundNotifications();
    return stopListening;
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <PendingReservationsProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </PendingReservationsProvider>
    </SafeAreaProvider>
  );
}