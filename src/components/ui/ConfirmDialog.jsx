import React, { useEffect } from 'react';
import { Modal, Pressable, View, Text } from 'react-native';
import { useTheme } from '../../theme';
import { useConfirmStore } from '../../store/confirmStore';
import { Button } from './Button';
import { haptics } from '../../utils/haptics';

// Mounted once near the app root (see App.jsx). Renders whatever
// useConfirmStore currently holds — screens never render this directly,
// they call showConfirm() from src/store/confirmStore.js and await the
// boolean result.
export function ConfirmDialog() {
  const { colors, typography, spacing, radii, elevation } = useTheme();
  const request = useConfirmStore((s) => s.request);
  const resolve = useConfirmStore((s) => s.resolve);

  useEffect(() => {
    if (request) (request.isUrgent ? haptics.warning : haptics.tap)();
  }, [request]);

  return (
    <Modal visible={!!request} transparent animationType="fade" onRequestClose={() => resolve(false)}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl }}>
        <Pressable onPress={() => resolve(false)} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.surface.overlay }} />
        <View style={{ width: '100%', maxWidth: 420, borderRadius: radii.xl, padding: spacing.xl, backgroundColor: colors.surface.raised, borderWidth: 1, borderColor: colors.surface.border, ...elevation.xl }}>
          {request?.icon ? <View style={{ alignItems: 'center', marginBottom: spacing.md }}>{request.icon}</View> : null}
          <Text style={[typography.h2, { color: colors.ink.primary, textAlign: 'center' }]}>{request?.title}</Text>
          <Text style={[typography.body, { color: colors.ink.secondary, textAlign: 'center', marginTop: spacing.sm }]}>{request?.message}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl }}>
            <Button title={request?.cancelLabel} variant="outline" onPress={() => resolve(false)} style={{ flex: 1 }} />
            <Button title={request?.confirmLabel} variant={request?.isUrgent ? 'danger' : 'primary'} onPress={() => resolve(true)} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
