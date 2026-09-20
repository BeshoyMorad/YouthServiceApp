import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';

export interface AppLocationPickerProps {
  value?: string; // "lat,lng" e.g. "30.044420,31.235712"
  onChange: (coords: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

export const AppLocationPicker: React.FC<AppLocationPickerProps> = ({
  value,
  onChange,
  label = 'موقع المنزل (GPS)',
  placeholder = 'اضغط لتحديد موقع المنزل الجغرافي',
  error,
  containerStyle,
  disabled = false,
}) => {
  const [isLocating, setIsLocating] = useState(false);

  const handleGetLocation = async () => {
    if (disabled || isLocating) return;

    try {
      setIsLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('تنبيه', 'يجب السماح للتطبيق بالوصول إلى الموقع الجغرافي لتسجيل الإحداثيات');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const gpsCoords = `${location.coords.latitude.toFixed(6)},${location.coords.longitude.toFixed(6)}`;
      onChange(gpsCoords);
      Alert.alert('تم بنجاح', `تم التقاط إحداثيات الموقع بنجاح:\n${gpsCoords}`);
    } catch (err) {
      console.error('[AppLocationPicker] GPS error:', err);
      Alert.alert('خطأ', 'تعذر الحصول على الموقع الجغرافي. تأكد من تفعيل خدمة GPS.');
    } finally {
      setIsLocating(false);
    }
  };

  const handleOpenInMap = () => {
    if (!value) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${value}`;
    Linking.openURL(url).catch(() => {
      Alert.alert('خطأ', 'تعذر فتح خرائط جوجل');
    });
  };

  const handleClear = () => {
    Alert.alert('تأكيد', 'هل تريد حذف موقع GPS المسجل؟', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'حذف', style: 'destructive', onPress: () => onChange('') },
    ]);
  };

  const hasError = !!error;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <AppText weight="semiBold" size={14} color={COLORS.textSecondary} style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <View style={[styles.card, hasError && styles.cardError]}>
        <View style={styles.contentRow}>
          <TouchableOpacity
            style={styles.mainAction}
            onPress={handleGetLocation}
            disabled={disabled || isLocating}
            activeOpacity={0.7}
          >
            {isLocating ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={styles.icon} />
            ) : (
              <Ionicons
                name={value ? 'location' : 'location-outline'}
                size={22}
                color={value ? COLORS.primary : COLORS.textMuted}
                style={styles.icon}
              />
            )}

            <View style={styles.textWrap}>
              {value ? (
                <AppText size={14} weight="bold" color={COLORS.textPrimary}>
                  {value}
                </AppText>
              ) : (
                <AppText size={14} color={COLORS.textMuted}>
                  {placeholder}
                </AppText>
              )}
            </View>
          </TouchableOpacity>

          {value ? (
            <View style={styles.actionBtns}>
              <TouchableOpacity
                onPress={handleOpenInMap}
                style={styles.iconBtn}
                accessibilityLabel="فتح في الخريطة"
              >
                <Ionicons name="map-outline" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClear}
                style={styles.iconBtn}
                accessibilityLabel="حذف الموقع"
              >
                <Ionicons name="close-circle-outline" size={20} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={[styles.locateBtn, disabled && styles.disabled]}
          onPress={handleGetLocation}
          disabled={disabled || isLocating}
        >
          {isLocating ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="navigate-outline" size={16} color="#FFFFFF" />
              <AppText size={13} weight="bold" color="#FFFFFF">
                {value ? 'إعادة التقاط موقع GPS' : 'التقاط موقع GPS الحالي'}
              </AppText>
            </>
          )}
        </TouchableOpacity>
      </View>

      {hasError ? (
        <AppText size={12} color={COLORS.danger} style={styles.errorText}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 6,
    textAlign: 'right',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
  },
  cardError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight + '20',
  },
  contentRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mainAction: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  icon: {
    marginLeft: 2,
  },
  textWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: COLORS.background,
  },
  locateBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  errorText: {
    marginTop: 4,
    textAlign: 'right',
  },
  disabled: {
    opacity: 0.5,
  },
});
