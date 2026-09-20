import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';

export interface AppImagePickerProps {
  value?: string; // base64 data uri or remote url
  onChange: (base64OrUri: string) => void;
  onRemove?: () => void;
  label?: string;
  size?: number;
  containerStyle?: ViewStyle;
  disabled?: boolean;
}

export const AppImagePicker: React.FC<AppImagePickerProps> = ({
  value,
  onChange,
  onRemove,
  label,
  size = 120,
  containerStyle,
  disabled = false,
}) => {
  const [loading, setLoading] = useState(false);

  const handlePickFromCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('تنبيه', 'يجب السماح للتطبيق بالوصول إلى الكاميرا لالتقاط الصورة');
        return;
      }

      setLoading(true);
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const imagePayload = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        onChange(imagePayload);
      }
    } catch (error) {
      console.error('[AppImagePicker] Camera error:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء التقاط الصورة');
    } finally {
      setLoading(false);
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('تنبيه', 'يجب السماح للتطبيق بالوصول إلى معرض الصور');
        return;
      }

      setLoading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const imagePayload = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        onChange(imagePayload);
      }
    } catch (error) {
      console.error('[AppImagePicker] Gallery error:', error);
      Alert.alert('خطأ', 'حدث خطأ أثناء اختيار الصورة من المعرض');
    } finally {
      setLoading(false);
    }
  };

  const handlePress = () => {
    if (disabled || loading) return;

    const options: {
      text: string;
      onPress?: () => void;
      style?: 'default' | 'cancel' | 'destructive';
    }[] = [
      { text: 'التقاط بالكاميرا 📷', onPress: handlePickFromCamera },
      { text: 'اختيار من المعرض 🖼️', onPress: handlePickFromGallery },
    ];

    if (value) {
      options.push({
        text: 'حذف الصورة 🗑️',
        style: 'destructive',
        onPress: () => {
          if (onRemove) {
            onRemove();
          } else {
            onChange('');
          }
        },
      });
    }

    options.push({ text: 'إلغاء', style: 'cancel' });

    Alert.alert('صورة المخدوم', 'اختر الطريقة المناسبة لتحديد الصورة:', options);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText weight="semiBold" size={14} color={COLORS.textSecondary} style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handlePress}
        disabled={disabled || loading}
        style={[
          styles.photoBox,
          { width: size, height: size, borderRadius: size / 2 },
          disabled && styles.disabled,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : value ? (
          <Image
            source={{ uri: value }}
            style={[styles.previewImage, { width: size, height: size, borderRadius: size / 2 }]}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="camera-outline" size={32} color={COLORS.primary} />
            <AppText size={11} color={COLORS.primary} weight="semiBold" style={styles.photoText}>
              إضافة صورة
            </AppText>
          </View>
        )}

        {/* Camera badge icon at bottom right */}
        <View style={styles.cameraBadge}>
          <Ionicons name="camera" size={14} color="#FFFFFF" />
        </View>
      </TouchableOpacity>

      {value ? (
        <TouchableOpacity
          onPress={handlePress}
          disabled={disabled || loading}
          style={styles.changeBtn}
        >
          <AppText size={13} color={COLORS.primary} weight="semiBold">
            تغيير الصورة
          </AppText>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 12,
  },
  label: {
    marginBottom: 8,
    textAlign: 'center',
  },
  photoBox: {
    backgroundColor: COLORS.card,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  previewImage: {
    resizeMode: 'cover',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoText: {
    textAlign: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  changeBtn: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  disabled: {
    opacity: 0.5,
  },
});
