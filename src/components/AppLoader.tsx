import React from 'react';
import { View, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';
import { STRINGS } from '@/constants/strings';

export interface AppLoaderProps {
  message?: string;
  fullScreen?: boolean;
  style?: ViewStyle;
}

export const AppLoader: React.FC<AppLoaderProps> = ({
  message = STRINGS.loading,
  fullScreen = false,
  style,
}) => {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen, style]}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      {message ? (
        <AppText
          weight="semiBold"
          size={14}
          color={COLORS.textSecondary}
          style={styles.message}
        >
          {message}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  message: {
    marginTop: 12,
    textAlign: 'center',
  },
});
