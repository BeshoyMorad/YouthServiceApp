import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { COLORS } from '@/constants/colors';

export interface AppTextProps extends TextProps {
  weight?: 'regular' | 'semiBold' | 'bold';
  color?: string;
  size?: number;
  align?: 'left' | 'center' | 'right' | 'auto';
}

export const AppText: React.FC<AppTextProps> = ({
  children,
  style,
  weight = 'regular',
  color = COLORS.textPrimary,
  size = 15,
  align = 'right',
  ...rest
}) => {
  const fontFamily =
    weight === 'bold'
      ? 'Cairo_700Bold'
      : weight === 'semiBold'
      ? 'Cairo_600SemiBold'
      : 'Cairo_400Regular';

  return (
    <Text
      style={[
        styles.base,
        {
          fontFamily,
          color,
          fontSize: size,
          textAlign: align,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
};

const styles = StyleSheet.create({
  base: {
    writingDirection: 'rtl',
  },
});
