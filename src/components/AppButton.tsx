import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';

export interface AppButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'danger';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  icon,
  style,
  onPress,
  ...rest
}) => {
  const isDisabled = disabled || loading;

  let containerStyle: ViewStyle = styles.primaryButton;
  let textStyle: TextStyle = styles.primaryText;
  let loaderColor: string = COLORS.textLight;

  switch (variant) {
    case 'secondary':
      containerStyle = styles.secondaryButton;
      textStyle = styles.secondaryText;
      loaderColor = COLORS.primary;
      break;
    case 'accent':
      containerStyle = styles.accentButton;
      textStyle = styles.accentText;
      loaderColor = COLORS.textLight;
      break;
    case 'outline':
      containerStyle = styles.outlineButton;
      textStyle = styles.outlineText;
      loaderColor = COLORS.primary;
      break;
    case 'danger':
      containerStyle = styles.dangerButton;
      textStyle = styles.dangerText;
      loaderColor = COLORS.textLight;
      break;
    case 'primary':
    default:
      containerStyle = styles.primaryButton;
      textStyle = styles.primaryText;
      loaderColor = COLORS.textLight;
      break;
  }

  let sizeStyle: ViewStyle = styles.mediumSize;
  let textSize = 16;
  if (size === 'small') {
    sizeStyle = styles.smallSize;
    textSize = 14;
  } else if (size === 'large') {
    sizeStyle = styles.largeSize;
    textSize = 18;
  }

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={isDisabled}
      style={[
        styles.base,
        containerStyle,
        sizeStyle,
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={loaderColor} />
      ) : (
        <View style={styles.contentRow}>
          {icon ? <View style={styles.iconWrapper}>{icon}</View> : null}
          <AppText weight="bold" size={textSize} style={textStyle}>
            {title}
          </AppText>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconWrapper: {
    marginRight: 4,
  },
  smallSize: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  mediumSize: {
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  largeSize: {
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryText: {
    color: COLORS.textLight,
  },
  secondaryButton: {
    backgroundColor: COLORS.primaryBackground,
  },
  secondaryText: {
    color: COLORS.primary,
  },
  accentButton: {
    backgroundColor: COLORS.accent,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  accentText: {
    color: COLORS.textLight,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  outlineText: {
    color: COLORS.primary,
  },
  dangerButton: {
    backgroundColor: COLORS.danger,
  },
  dangerText: {
    color: COLORS.textLight,
  },
  disabled: {
    opacity: 0.5,
  },
});
