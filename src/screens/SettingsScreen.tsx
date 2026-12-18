import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import {
  getStoredBackendHost,
  saveBackendHost,
  buildBaseUrl,
  getStoredApiKey,
  saveApiKey,
} from '../utils/backendConfig';
import { apiClient, setApiClientHost, setApiClientKey } from '../api/client';
import { describeApiError } from '../api/errors';
import {
  isHistoryPasswordSet,
  verifyHistoryPassword,
  setHistoryPassword,
  removeHistoryPassword,
} from '../utils/historyPassword';
import PasswordInput from '../components/PasswordInput';

type PasswordFormMode =
  | 'idle'
  | 'settingNew'
  | 'verifyingOld'
  | 'enteringNewAfterVerify'
  | 'confirmingRemove';

type SettingsNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function SettingsScreen() {
  const navigation = useNavigation<SettingsNavigationProp>();

  // --- backend address section ---
  const [host, setHost] = useState('');
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingBackend, setEditingBackend] = useState(false);
  const [draftHost, setDraftHost] = useState('');
  
  // --- API key section ---
  const [apiKeySet, setApiKeySet] = useState(false);
  const [editingApiKey, setEditingApiKey] = useState(false);
  const [draftApiKey, setDraftApiKey] = useState('');

  // --- history password section ---
  const [passwordSet, setPasswordSet] = useState(false);
  const [formMode, setFormMode] = useState<PasswordFormMode>('idle');
  const [oldPasswordInput, setOldPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [removePasswordInput, setRemovePasswordInput] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    getStoredBackendHost().then((h) => {
      setHost(h);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    getStoredApiKey().then((key) => setApiKeySet(key !== ''));
  }, []);


  useFocusEffect(
    useCallback(() => {
      isHistoryPasswordSet()
        .then(setPasswordSet)
        .catch(async (error) => {
          // A new device has no key yet: the API key section below already
          // says "Not set", so don't pop up an error on top of it.
          if (error?.response?.status === 401 && (await getStoredApiKey()) === '') return;
          const { title, message } = describeApiError(error);
          Alert.alert(title, message);
        });
    }, [])
  );

  // --- backend address handlers ---

  const startEditBackend = () => {
    setDraftHost(host);
    setEditingBackend(true);
  };

  const cancelEditBackend = () => {
    setEditingBackend(false);
    setDraftHost('');
  };

  const handleTestConnection = async () => {
    if (!draftHost.trim()) {
      Alert.alert('Validation error', 'Please enter an address first');
      return;
    }
    setTesting(true);
    const previousBaseUrl = apiClient.defaults.baseURL;
    try {
      apiClient.defaults.baseURL = buildBaseUrl(draftHost.trim());
      await apiClient.get('/menu-items');
      Alert.alert('Success', 'Connected to the backend successfully.');
    } catch (error: any) {
      apiClient.defaults.baseURL = previousBaseUrl;
      if (error?.response?.status === 401) {
        Alert.alert(
          'Wrong API key',
          'The backend was reached, but it rejected the API key. Check the API key below.'
        );
        return;
      }
      Alert.alert(
        'Connection failed',
        'Could not reach the backend. Check the IP address, port, and that both devices are on the same Wi-Fi network.'
      );
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!draftHost.trim()) {
      Alert.alert('Validation error', 'Please enter a backend address (e.g. 192.168.1.10:8080)');
      return;
    }
    try {
      setSaving(true);
      await saveBackendHost(draftHost.trim());
      setApiClientHost(draftHost.trim());
      setHost(draftHost.trim());
      setEditingBackend(false);
      Alert.alert('Saved', 'Backend address updated.');
    } finally {
      setSaving(false);
    }
  };


  // --- API key handlers ---

  const startEditApiKey = () => {
    setDraftApiKey('');
    setEditingApiKey(true);
  };

  const cancelEditApiKey = () => {
    setEditingApiKey(false);
    setDraftApiKey('');
  };

  const handleSaveApiKey = async () => {
    const key = draftApiKey.trim();
    await saveApiKey(key);
    setApiClientKey(key);
    setApiKeySet(key !== '');
    setEditingApiKey(false);
    setDraftApiKey('');
    if (!key) {
      Alert.alert('Saved', 'API key removed from this device.');
      return;
    }
    // Check the key against the backend right away, so a typo shows up now
    // instead of as a vague error later.
    try {
      setPasswordSet(await isHistoryPasswordSet());
      Alert.alert('Saved', 'API key saved and accepted by the backend.');
    } catch (error: any) {
      const { title, message } = describeApiError(error);
      Alert.alert(title, `The key was saved, but it could not be confirmed.\n\n${message}`);
    }
  };

  // --- history password handlers ---

  const resetPasswordForm = () => {
    setFormMode('idle');
    setOldPasswordInput('');
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setRemovePasswordInput('');
  };

  const startSetPassword = () => {
    setFormMode('settingNew');
    setNewPasswordInput('');
    setConfirmPasswordInput('');
  };

  const startChangePassword = () => {
    setFormMode('verifyingOld');
    setOldPasswordInput('');
  };

  const startRemovePassword = () => {
    setFormMode('confirmingRemove');
    setRemovePasswordInput('');
  };

  const handleVerifyOldPassword = async () => {
    try {
      setVerifying(true);
      const valid = await verifyHistoryPassword(oldPasswordInput);
      if (!valid) {
        Alert.alert('Incorrect password', 'The current password you entered is incorrect.');
        return;
      }
      setFormMode('enteringNewAfterVerify');
      setNewPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      Alert.alert('Error', 'Could not verify password. Check your connection.');
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveNewPassword = async () => {
    if (!newPasswordInput || newPasswordInput.length < 4) {
      Alert.alert('Validation error', 'Password must be at least 4 characters');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      Alert.alert('Validation error', 'Passwords do not match');
      return;
    }

    const oldPasswordToSend = formMode === 'enteringNewAfterVerify' ? oldPasswordInput : null;

    try {
      setSavingPassword(true);
      await setHistoryPassword(oldPasswordToSend, newPasswordInput);
      setPasswordSet(true);
      resetPasswordForm();
      Alert.alert('Saved', 'History password updated for all devices.');
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.error || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleConfirmRemove = async () => {
    try {
      await removeHistoryPassword(removePasswordInput);
      setPasswordSet(false);
      resetPasswordForm();
      Alert.alert('Removed', 'History password protection has been removed for all devices.');
    } catch (error: any) {
      Alert.alert(
        'Incorrect password',
        error?.response?.data?.error || 'The current password you entered is incorrect.'
      );
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" style={styles.loader} />;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <Text style={styles.title}>Settings</Text>

      <Text style={styles.label}>Menu</Text>
      <TouchableOpacity
        style={styles.navRow}
        onPress={() => navigation.navigate('MenuManagement')}
      >
        <Text style={styles.navRowText}>Manage Menu Items</Text>
        <Text style={styles.navRowArrow}>›</Text>
      </TouchableOpacity>

      <View style={styles.divider} />

      <Text style={styles.label}>Backend server address</Text>
      <Text style={styles.hint}>
        Cloud backend: just the domain (e.g. myapp.up.railway.app){'\n'}
        Local network: full URL with http:// (e.g. http://192.168.1.10:8080)
      </Text>

      {!editingBackend ? (
        <View style={styles.lockedRow}>
          <Text style={styles.lockedValue} numberOfLines={1}>
            {host}
          </Text>
          <TouchableOpacity onPress={startEditBackend}>
            <Text style={styles.editLink}>Edit</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <TextInput
            style={styles.input}
            value={draftHost}
            onChangeText={setDraftHost}
            placeholder="myapp.up.railway.app"
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.testButton} onPress={handleTestConnection} disabled={testing}>
              <Text style={styles.testButtonText}>{testing ? 'Testing...' : 'Test Connection'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save'}</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={cancelEditBackend} style={styles.cancelLinkTouch}>
            <Text style={styles.cancelLink}>Cancel</Text>
          </TouchableOpacity>
        </>
      )}

      <View style={styles.divider} />

      <Text style={styles.label}>API key</Text>
      <Text style={styles.hint}>Must match POS_API_KEY on the backend. Stored only on this device.</Text>

      {!editingApiKey ? (
        <View style={styles.lockedRow}>
          <Text style={styles.lockedValue}>{apiKeySet ? '••••••••' : 'Not set'}</Text>
          <TouchableOpacity onPress={startEditApiKey}>
            <Text style={styles.editLink}>{apiKeySet ? 'Change' : 'Set'}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <PasswordInput
            placeholder="Paste the API key"
            value={draftApiKey}
            onChangeText={setDraftApiKey}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveApiKey}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.testButton} onPress={cancelEditApiKey}>
              <Text style={styles.testButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <View style={styles.divider} />


      <Text style={styles.label}>History password protection</Text>
      <Text style={styles.hint}>
        {passwordSet
          ? 'A password is required every time History is opened. Shared across all devices.'
          : 'No password set — History is open to anyone on any device.'}
      </Text>

      {formMode === 'idle' && (
        <View style={styles.buttonRow}>
          {!passwordSet ? (
            <TouchableOpacity style={styles.testButton} onPress={startSetPassword}>
              <Text style={styles.testButtonText}>Set Password</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity style={styles.testButton} onPress={startChangePassword}>
                <Text style={styles.testButtonText}>Change Password</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.removeButton} onPress={startRemovePassword}>
                <Text style={styles.saveButtonText}>Remove</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {formMode === 'settingNew' && (
        <View style={styles.passwordForm}>
          <PasswordInput
            numeric
            placeholder="New password"
            value={newPasswordInput}
            onChangeText={setNewPasswordInput}
          />
          <PasswordInput
            numeric
            placeholder="Confirm new password"
            value={confirmPasswordInput}
            onChangeText={setConfirmPasswordInput}
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveNewPassword} disabled={savingPassword}>
              <Text style={styles.saveButtonText}>{savingPassword ? 'Saving...' : 'Save Password'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.testButton} onPress={resetPasswordForm}>
              <Text style={styles.testButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {formMode === 'verifyingOld' && (
        <View style={styles.passwordForm}>
          <PasswordInput
            numeric
            placeholder="Current password"
            value={oldPasswordInput}
            onChangeText={setOldPasswordInput}
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.saveButton} onPress={handleVerifyOldPassword} disabled={verifying}>
              <Text style={styles.saveButtonText}>{verifying ? 'Checking...' : 'Verify'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.testButton} onPress={resetPasswordForm}>
              <Text style={styles.testButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {formMode === 'enteringNewAfterVerify' && (
        <View style={styles.passwordForm}>
          <PasswordInput
            numeric
            placeholder="New password"
            value={newPasswordInput}
            onChangeText={setNewPasswordInput}
          />
          <PasswordInput
            numeric
            placeholder="Confirm new password"
            value={confirmPasswordInput}
            onChangeText={setConfirmPasswordInput}
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveNewPassword} disabled={savingPassword}>
              <Text style={styles.saveButtonText}>{savingPassword ? 'Saving...' : 'Save Password'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.testButton} onPress={resetPasswordForm}>
              <Text style={styles.testButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {formMode === 'confirmingRemove' && (
        <View style={styles.passwordForm}>
          <Text style={styles.hint}>Enter the current password to remove protection on all devices.</Text>
          <PasswordInput
            numeric
            placeholder="Current password"
            value={removePasswordInput}
            onChangeText={setRemovePasswordInput}
          />
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.removeButton} onPress={handleConfirmRemove}>
              <Text style={styles.saveButtonText}>Confirm Remove</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.testButton} onPress={resetPasswordForm}>
              <Text style={styles.testButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  loader: { flex: 1, marginTop: 40 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  label: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  hint: { fontSize: 12, color: '#999', marginBottom: 8 },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  navRowText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#fff',
  },
  navRowArrow: {
    fontSize: 18,
    color: '#9ca3af',
    backgroundColor: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 10,
  },
  lockedValue: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  editLink: {
    color: '#2563eb',
    fontWeight: '600',
    fontSize: 13,
    backgroundColor: '#f9fafb',
  },
  cancelLinkTouch: {
    marginTop: 8,
    marginBottom: 8,
  },
  cancelLink: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 13,
    backgroundColor: '#fff',
    textAlign: 'center',
  },
  buttonRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  testButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  testButtonText: { color: '#fff', fontWeight: 'bold' },
  saveButton: {
    flex: 1,
    backgroundColor: '#16a34a',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonText: { color: '#fff', fontWeight: 'bold' },
  removeButton: {
    flex: 1,
    backgroundColor: '#ef4444',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 16,
  },
  passwordForm: {
    marginTop: 4,
  },
});