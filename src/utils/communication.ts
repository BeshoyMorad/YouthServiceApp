import { Linking, Alert, Platform } from 'react-native';

/**
 * Strips formatting symbols from phone number.
 */
export const sanitizePhoneNumber = (phone?: string | null): string => {
  if (!phone) return '';
  return phone.replace(/[\s\-\(\)\.]/g, '');
};

/**
 * Normalizes phone number for WhatsApp URL (defaults to Egyptian country code 20).
 * Handles numbers starting with '01' (standard Egypt mobile) or '1'.
 */
export const normalizeWhatsAppPhone = (phone?: string | null): string => {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  if (digits.startsWith('0')) {
    return '20' + digits.slice(1);
  }
  if (digits.startsWith('1') && digits.length === 10) {
    return '20' + digits;
  }
  return digits;
};

/**
 * Initiates a standard phone call.
 */
export const makePhoneCall = async (phone?: string | null): Promise<void> => {
  const clean = sanitizePhoneNumber(phone);
  if (!clean) {
    Alert.alert('تنبيه', 'رقم الهاتف غير متوفر');
    return;
  }

  const url = `tel:${clean}`;
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported || Platform.OS === 'android') {
      await Linking.openURL(url);
    } else {
      Alert.alert('خطأ', 'الجهاز لا يدعم إجراء المكالمات المباشرة');
    }
  } catch (error) {
    console.error('[makePhoneCall] Failed to open phone url:', error);
    Alert.alert('خطأ', 'تعذر فتح تطبيق الهاتف');
  }
};

/**
 * Opens WhatsApp chat with normalized Egyptian phone number and optional message.
 */
export const openWhatsApp = async (
  phone?: string | null,
  message?: string
): Promise<void> => {
  const normalized = normalizeWhatsAppPhone(phone);
  if (!normalized) {
    Alert.alert('تنبيه', 'رقم الهاتف غير متوفر أو غير صالح لتطبيق واتساب');
    return;
  }

  let url = `https://wa.me/${normalized}`;
  if (message && message.trim()) {
    url += `?text=${encodeURIComponent(message.trim())}`;
  }

  try {
    await Linking.openURL(url);
  } catch (error) {
    console.error('[openWhatsApp] Failed to open WhatsApp URL:', error);
    Alert.alert('خطأ', 'تعذر فتح تطبيق واتساب. يرجى التأكد من تثبيت التطبيق.');
  }
};

/**
 * Generates a default Arabic birthday wish message.
 */
export const getBirthdayWishMessage = (name?: string): string => {
  const prefix = name ? `كل سنة وانت طيب يا ${name} ` : 'كل سنة وانت طيب يغالي ';
  return `${prefix}وعقبال سنين كتير مع حبايبك وصحابك🎉🎂❤️`;
};
