import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';

export interface AppBadgeProps {
  label: string;
  variant?: 'primary' | 'accent' | 'success' | 'danger' | 'warning' | 'neutral';
  size?: 'small' | 'medium';
  style?: ViewStyle;
}

export const AppBadge: React.FC<AppBadgeProps> = ({
  label,
  variant = 'primary',
  size = 'small',
  style,
}) => {
  let bgColor: string = COLORS.primaryBackground;
  let textColor: string = COLORS.primary;

  switch (variant) {
    case 'accent':
      bgColor = COLORS.accentLight;
      textColor = COLORS.accentDark;
      break;
    case 'success':
      bgColor = COLORS.successLight;
      textColor = COLORS.success;
      break;
    case 'danger':
      bgColor = COLORS.dangerLight;
      textColor = COLORS.danger;
      break;
    case 'warning':
      bgColor = COLORS.warningLight;
      textColor = COLORS.warning;
      break;
    case 'neutral':
      bgColor = COLORS.background;
      textColor = COLORS.textSecondary;
      break;
    case 'primary':
    default:
      bgColor = COLORS.primaryBackground;
      textColor = COLORS.primary;
      break;
  }

  const isSmall = size === 'small';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bgColor },
        isSmall ? styles.small : styles.medium,
        style,
      ]}
    >
      <AppText
        weight="semiBold"
        size={isSmall ? 11 : 13}
        color={textColor}
        style={styles.text}
      >
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 8,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  medium: {
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  text: {
    textAlign: 'center',
  },
});
