import { Alert, Linking, Platform } from 'react-native';
import { DEFAULT_COUNTRY_CODE } from './restaurantInfo';

// These open the phone's own dialer, WhatsApp, SMS or email app, so the
// message goes out from whatever number/account is set up on this device —
// use the restaurant's phone and the restaurant's WhatsApp on POS devices.

function digitsOnly(phone: string): string {
  return phone.replace(/[^0-9+]/g, '');
}

// "0151 2345678" -> "491512345678", "+49 151 ..." -> "49151...", "0049..." -> "49..."
export function toInternationalNumber(phone: string): string {
  let n = digitsOnly(phone);
  if (n.startsWith('+')) return n.slice(1);
  if (n.startsWith('00')) return n.slice(2);
  if (n.startsWith('0')) return DEFAULT_COUNTRY_CODE + n.slice(1);
  return n;
}

async function open(url: string, appName: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open ' + appName, `Please check that ${appName} is installed on this device.`);
  }
}

export function callCustomer(phone: string) {
  return open(`tel:${digitsOnly(phone)}`, 'the phone app');
}

export function whatsAppCustomer(phone: string, message: string) {
  return open(
    `https://wa.me/${toInternationalNumber(phone)}?text=${encodeURIComponent(message)}`,
    'WhatsApp'
  );
}

export function smsCustomer(phone: string, message: string) {
  // iOS separates the body with "&", Android with "?"
  const separator = Platform.OS === 'ios' ? '&' : '?';
  return open(`sms:${digitsOnly(phone)}${separator}body=${encodeURIComponent(message)}`, 'the SMS app');
}

export function emailCustomer(email: string, subject: string, message: string) {
  return open(
    `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
    'an email app'
  );
}
