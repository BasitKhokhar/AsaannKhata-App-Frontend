import React, { forwardRef, useContext, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useT } from '../../store/languageStore';
import { KeyboardAwareContext } from './KeyboardAwareContext';

// A product-form input with its label above the outline. Keeping the label
// outside the border prevents long translated labels from being clipped.
export const SimpleInput = forwardRef(function SimpleInput({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  left,
  right,
  error,
  style,
  multiline,
  fieldHeight = multiline ? 84 : 48,
  textAlign,
  onFocus,
  onBlur,
  accessibilityLabel,
  ...rest
}, ref) {
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const keyboardAware = useContext(KeyboardAwareContext);
  const inputRef = useRef(null);
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const [focused, setFocused] = useState(false);
  const isPassword = !!secureTextEntry;

  function handleFocus(event) {
    setFocused(true);
    keyboardAware?.focusInput(inputRef.current);
    onFocus?.(event);
  }

  function handleBlur(event) {
    setFocused(false);
    onBlur?.(event);
  }

  return (
    <View style={style}>
      {label ? <Text style={[typography.label, { color: colors.ink.secondary, marginBottom: spacing.xs, textAlign, flexShrink: 1 }]}>{label}</Text> : null}
      <View
        style={{
          minHeight: fieldHeight,
          borderRadius: radii.md,
          borderWidth: focused ? 1.5 : 1,
          borderColor: error ? colors.semantic.danger : focused ? colors.brand.primary : colors.surface.border,
          backgroundColor: colors.surface.raised,
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          paddingHorizontal: spacing.md,
        }}
      >
        {left}
        <TextInput
          ref={(node) => {
            inputRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          style={[typography.body, { flex: 1, minWidth: 0, color: colors.ink.primary, paddingVertical: multiline ? spacing.md : 0, textAlignVertical: multiline ? 'top' : 'center', opacity: rest.editable === false ? 0.55 : 1 }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.ink.secondary}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          multiline={multiline}
          textAlign={textAlign}
          numberOfLines={multiline ? undefined : 1}
          ellipsizeMode="tail"
          accessibilityLabel={accessibilityLabel || label}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />
        {isPassword ? (
          <Pressable onPress={() => setHidden((current) => !current)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t(hidden ? 'common.showPassword' : 'common.hidePassword')}>
            {hidden ? <Eye size={18} color={colors.ink.secondary} /> : <EyeOff size={18} color={colors.ink.secondary} />}
          </Pressable>
        ) : right}
      </View>
      {error ? <Text style={[typography.caption, { color: colors.semantic.danger, marginTop: spacing.xs }]}>{error}</Text> : null}
    </View>
  );
});
