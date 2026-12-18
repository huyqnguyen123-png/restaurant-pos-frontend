import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { reservationApi } from '../api/reservationApi';
import { Reservation, ReservationStatus } from '../types/reservation';
import { usePendingReservations } from '../context/PendingReservationsContext';
import ContactCustomerModal from '../components/ContactCustomerModal';
import { reservationTemplates } from '../utils/messageTemplates';
import { useLiveRefresh } from '../hooks/useLiveRefresh';

export default function ReservationsScreen() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { setFromReservations } = usePendingReservations();
  const [contactTarget, setContactTarget] = useState<Reservation | null>(null);

  // silent: used by automatic refreshes, which must not pop up an error
  // every 20 seconds while the connection is down.
  const loadReservations = useCallback(async (silent = false) => {
    try {
      const data = await reservationApi.getAll();
      setReservations(data);
      setFromReservations(data);
    } catch {
      if (!silent) {
        Alert.alert('Error', 'Failed to load reservations. Check your network connection and backend server.');
      }
    }
  }, [setFromReservations]);

  const silentReload = useCallback(() => {
    loadReservations(true);
  }, [loadReservations]);
  useLiveRefresh(silentReload);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadReservations().finally(() => setLoading(false));
    }, [loadReservations])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadReservations();
    setRefreshing(false);
  };

  const handleChangeStatus = async (reservation: Reservation, status: ReservationStatus) => {
    try {
      await reservationApi.updateStatus(reservation.id, status);
      await loadReservations();
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.error || 'Failed to update reservation');
    }
  };

  const handleDelete = (reservation: Reservation) => {
    Alert.alert(
      'Delete reservation',
      `Permanently delete the reservation for ${reservation.customerName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await reservationApi.remove(reservation.id);
              await loadReservations();
            } catch (error: any) {
              Alert.alert('Error', error?.response?.data?.error || 'Failed to delete reservation');
            }
          },
        },
      ]
    );
  };

  // Asked first because it sits right next to Confirm and is hard to undo
  // (the customer may already have been told).
  const handleCancelBooking = (reservation: Reservation) => {
    Alert.alert(
      'Cancel booking',
      `Mark the reservation for ${reservation.customerName} as cancelled?`,
      [
        { text: 'Back', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: () => handleChangeStatus(reservation, 'CANCELLED'),
        },
      ]
    );
  };

  const statusColor = (status: ReservationStatus) => {
    if (status === 'CONFIRMED') return styles.badgeConfirmed;
    if (status === 'CANCELLED') return styles.badgeCancelled;
    return styles.badgePending;
  };

  const renderItem = ({ item }: { item: Reservation }) => {
    const dateStr = new Date(`${item.reservationDate}T${item.reservationTime}`).toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.customerName}>{item.customerName}</Text>
          <View style={[styles.badge, statusColor(item.status)]}>
            <Text style={styles.badgeText}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.dateText}>{dateStr}</Text>
        <Text style={styles.detailText}>Party of {item.partySize}</Text>
        <Text style={styles.detailText}>{[item.phone, item.email].filter(Boolean).join(' · ')}</Text>
        {item.notes ? <Text style={styles.notesText}>📝 {item.notes}</Text> : null}
        {/* Inline buttons instead of one Alert: Android shows at most three
            Alert buttons, which used to hide Delete on pending bookings. */}
        <View style={styles.actionsRow}>
          <TouchableOpacity style={[styles.actionButton, styles.contactButton]} onPress={() => setContactTarget(item)}>
            <Text style={styles.actionButtonText}>💬 Contact</Text>
          </TouchableOpacity>
          {item.status !== 'CONFIRMED' ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.confirmButton]}
              onPress={() => handleChangeStatus(item, 'CONFIRMED')}
            >
              <Text style={styles.actionButtonText}>✓ Confirm</Text>
            </TouchableOpacity>
          ) : null}
          {item.status !== 'CANCELLED' ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={() => handleCancelBooking(item)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDelete(item)}>
            <Text style={styles.deleteButtonText}>🗑 Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <Text style={styles.title}>Reservations</Text>

      {loading ? (
        <ActivityIndicator size="large" style={styles.loader} />
      ) : (
        <FlatList
          data={reservations}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No reservations yet.</Text>}
        />
      )}

      <ContactCustomerModal
        visible={contactTarget !== null}
        onClose={() => setContactTarget(null)}
        customerName={contactTarget?.customerName ?? ''}
        phone={contactTarget?.phone}
        email={contactTarget?.email}
        templates={contactTarget ? reservationTemplates(contactTarget) : []}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  loader: {
    marginTop: 40,
  },
  card: {
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 2,
  },
  detailText: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  notesText: {
    fontSize: 12,
    color: '#7c3aed',
    fontStyle: 'italic',
    marginTop: 6,
    backgroundColor: '#fff',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  actionButton: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  contactButton: {
    backgroundColor: '#16a34a',
  },
  confirmButton: {
    backgroundColor: '#2563eb',
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '700',
  },
  deleteButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#fca5a5',
  },
  deleteButtonText: {
    color: '#dc2626',
    fontWeight: '700',
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgePending: {
    backgroundColor: '#fef3c7',
  },
  badgeConfirmed: {
    backgroundColor: '#dcfce7',
  },
  badgeCancelled: {
    backgroundColor: '#fee2e2',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#333',
    backgroundColor: 'transparent',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 40,
  },
});