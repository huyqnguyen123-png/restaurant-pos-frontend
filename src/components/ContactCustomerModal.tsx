import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MessageTemplate } from '../utils/messageTemplates';
import { callCustomer, emailCustomer, smsCustomer, whatsAppCustomer } from '../utils/contact';

interface Props {
  visible: boolean;
  onClose: () => void;
  customerName: string;
  phone: string | null | undefined;
  email?: string | null;
  templates: MessageTemplate[];
}

// Lets staff pick a ready-made message, edit it, then send it through the
// device's WhatsApp, SMS or email app — or just call the customer.
export default function ContactCustomerModal({
  visible,
  onClose,
  customerName,
  phone,
  email,
  templates,
}: Props) {
  const [selected, setSelected] = useState(0);
  const [message, setMessage] = useState('');

  // Start from the first template every time the modal opens.
  useEffect(() => {
    if (visible) {
      setSelected(0);
      setMessage(templates[0]?.text ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const pickTemplate = (index: number) => {
    setSelected(index);
    setMessage(templates[index].text);
  };

  const subject = templates[selected]?.subject ?? '';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Contact {customerName}</Text>
            <Text style={styles.contactLine}>
              {[phone, email].filter(Boolean).join('  ·  ') || 'No contact details'}
            </Text>

            <Text style={styles.label}>Message</Text>
            <View style={styles.templateRow}>
              {templates.map((t, i) => (
                <TouchableOpacity
                  key={t.label}
                  style={[styles.templateChip, i === selected && styles.templateChipActive]}
                  onPress={() => pickTemplate(i)}
                >
                  <Text style={[styles.templateChipText, i === selected && styles.templateChipTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.hint}>Replace "___" and edit the text before sending.</Text>
            <TextInput
              style={styles.messageInput}
              value={message}
              onChangeText={setMessage}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.actions}>
              {phone ? (
                <>
                  <TouchableOpacity style={[styles.action, styles.whatsApp]} onPress={() => whatsAppCustomer(phone, message)}>
                    <Text style={styles.actionText}>💬 WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.action, styles.sms]} onPress={() => smsCustomer(phone, message)}>
                    <Text style={styles.actionText}>✉️ SMS</Text>
                  </TouchableOpacity>
                </>
              ) : null}
              {email ? (
                <TouchableOpacity style={[styles.action, styles.email]} onPress={() => emailCustomer(email, subject, message)}>
                  <Text style={styles.actionText}>📧 Email</Text>
                </TouchableOpacity>
              ) : null}
              {phone ? (
                <TouchableOpacity style={[styles.action, styles.call]} onPress={() => callCustomer(phone)}>
                  <Text style={styles.actionText}>📞 Call</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  sheet: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    maxHeight: '90%',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  contactLine: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  templateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  templateChip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  templateChipActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  templateChipText: {
    fontSize: 13,
    color: '#333',
  },
  templateChipTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    marginBottom: 4,
  },
  messageInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    minHeight: 150,
    fontSize: 14,
    color: '#111827',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  action: {
    flexGrow: 1,
    flexBasis: '45%',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  whatsApp: {
    backgroundColor: '#16a34a',
  },
  sms: {
    backgroundColor: '#2563eb',
  },
  email: {
    backgroundColor: '#7c3aed',
  },
  call: {
    backgroundColor: '#374151',
  },
  actionText: {
    color: '#fff',
    fontWeight: '700',
  },
  closeButton: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#666',
    fontWeight: '600',
  },
});
