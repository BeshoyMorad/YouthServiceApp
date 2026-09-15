import React, { forwardRef } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { COLORS } from '@/constants/colors';
import { AppText } from './AppText';

export interface AppTextInputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const AppTextInput = forwardRef<TextInput, AppTextInputProps>(
  (
    {
      label,
      error,
      containerStyle,
      leftIcon,
      rightIcon,
      style,
      placeholderTextColor = COLORS.textMuted,
      ...rest
    },
    ref,
  ) => {
    const hasError = !!error;

    return (
      <View style={[styles.wrapper, containerStyle]}>
        {label ? (
          <AppText weight="semiBold" size={14} color={COLORS.textSecondary} style={styles.label}>
            {label}
          </AppText>
        ) : null}

        <View
          style={[
            styles.inputContainer,
            hasError && styles.inputContainerError,
          ]}
        >
          {leftIcon ? <View style={styles.iconContainer}>{leftIcon}</View> : null}
          <TextInput
            ref={ref}
            style={[styles.input, style]}
            placeholderTextColor={placeholderTextColor}
            textAlign="right"
            {...rest}
          />
          {rightIcon ? <View style={styles.iconContainer}>{rightIcon}</View> : null}
        </View>

        {hasError ? (
          <AppText size={12} color={COLORS.danger} style={styles.errorText}>
            {error}
          </AppText>
        ) : null}
      </View>
    );
  },
);

AppTextInput.displayName = 'AppTextInput';

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 6,
    textAlign: 'right',
  },
  inputContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  inputContainerError: {
    borderColor: COLORS.danger,
    backgroundColor: COLORS.dangerLight + '20',
  },
  input: {
    flex: 1,
    fontFamily: 'Cairo_400Regular',
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 10,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  iconContainer: {
    paddingHorizontal: 4,
  },
  errorText: {
    marginTop: 4,
    textAlign: 'right',
  },
});
