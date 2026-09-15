import React from 'react';
import { View, ViewProps, StyleSheet } from 'react-native';
import { COLORS } from '@/constants/colors';

export interface AppCardProps extends ViewProps {
  elevated?: boolean;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  style,
  elevated = true,
  ...rest
}) => {
  return (
    <View
      style={[
        styles.card,
        elevated ? styles.elevated : styles.flat,
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  flat: {
    elevation: 0,
    shadowOpacity: 0,
  },
});
