import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { formatPickupTime } from '../utils/format';
import { callCustomer } from '../utils/contact';
import { pickupOrderTemplates } from '../utils/messageTemplates';
import ContactCustomerModal from './ContactCustomerModal';

interface Props {
  pickupTime: string | null | undefined;
  notes: string | null | undefined;
  phone?: string | null;
  customerName?: string | null;
  // compact: one-line summary for the order list card.
  // Otherwise: full box with phone and the whole note, for the order detail.
  compact?: boolean;
}

// Pickup time, customer phone and order note sent by the website.
// Renders nothing for orders that have none of these.
export default function PickupInfo({ pickupTime, notes, phone, customerName, compact }: Props) {
  const [contactVisible, setContactVisible] = useState(false);

  if (!pickupTime && !notes && !phone) return null;

  if (compact) {
    return (
      <View style={styles.compact}>
        {pickupTime ? (
          <Text style={styles.pickupText}>🕒 Pickup {formatPickupTime(pickupTime)}</Text>
        ) : null}
        {notes ? (
          <Text style={styles.compactNotes} numberOfLines={2}>
            📝 {notes}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.box}>
      {pickupTime ? (
        <Text style={styles.pickupText}>🕒 Pickup {formatPickupTime(pickupTime)}</Text>
      ) : null}
      {phone ? (
        <TouchableOpacity onPress={() => callCustomer(phone)}>
          <Text style={styles.phoneText}>📞 {phone}</Text>
        </TouchableOpacity>
      ) : null}
      {notes ? <Text style={styles.notesText}>📝 {notes}</Text> : null}
      {phone ? (
        <TouchableOpacity style={styles.contactButton} onPress={() => setContactVisible(true)}>
          <Text style={styles.contactButtonText}>💬 Contact customer</Text>
        </TouchableOpacity>
      ) : null}

      {phone ? (
        <ContactCustomerModal
          visible={contactVisible}
          onClose={() => setContactVisible(false)}
          customerName={customerName ?? ''}
          phone={phone}
          templates={pickupOrderTemplates({
            customerName: customerName ?? '',
            pickupTimeText: pickupTime ? formatPickupTime(pickupTime) : null,
            notes: notes ?? null,
          })}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  compact: {
    marginTop: 6,
    gap: 2,
  },
  box: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#f59e0b',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    gap: 6,
  },
  pickupText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400e',
  },
  phoneText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  notesText: {
    fontSize: 14,
    color: '#333',
  },
  contactButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#16a34a',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 2,
  },
  contactButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  compactNotes: {
    fontSize: 13,
    color: '#666',
    fontStyle: 'italic',
  },
});
