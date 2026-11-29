import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { useTheme } from '../../theme';
import { useIsUrdu } from '../../store/languageStore';

// Shared dense table for operational lists. Columns own their width and cell
// renderer, so Records, Stock and Expenses can share the same alignment and
// horizontal-overflow behavior without sharing domain-specific row markup.
export function DataTable({
  columns,
  data,
  keyExtractor,
  renderEmpty,
  renderHeader,
  renderFooter,
  refreshing,
  onRefresh,
  onEndReached,
  onEndReachedThreshold = 0.6,
  estimatedItemSize = 64,
  onRowPress,
  contentContainerStyle,
  style,
  fill = true,
}) {
  const { colors, typography, spacing } = useTheme();
  const isUrdu = useIsUrdu();
  const direction = isUrdu ? 'row-reverse' : 'row';
  const tableWidth = columns.reduce((sum, column) => sum + column.width, 0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);
  const maxScroll = Math.max(0, tableWidth - viewportWidth);
  const thumbWidth = viewportWidth ? Math.max(36, Math.min(viewportWidth, viewportWidth * viewportWidth / Math.max(tableWidth, viewportWidth))) : 0;
  const thumbTravel = Math.max(0, viewportWidth - thumbWidth);
  const thumbOffset = maxScroll ? Math.min(thumbTravel, (scrollX / maxScroll) * thumbTravel) : 0;
  const cellStyle = (column, header = false) => ({
    width: column.width,
    paddingHorizontal: spacing.xs,
    textAlign: column.align || (isUrdu ? 'right' : 'left'),
    color: header ? colors.ink.secondary : colors.ink.primary,
    ...(header ? typography.caption : typography.body),
  });

  const row = ({ item }) => {
    const content = <View style={{ flexDirection: direction, alignItems: 'center', minHeight: estimatedItemSize, paddingHorizontal: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.surface.border }}>
      {columns.map((column) => { const value = column.render ? column.render(item) : item[column.key]; return <View key={column.key} style={{ width: column.width, paddingHorizontal: spacing.xs, alignItems: column.align === 'center' ? 'center' : column.align === 'right' ? 'flex-end' : 'flex-start' }}>{typeof value === 'string' || typeof value === 'number' ? <Text numberOfLines={column.numberOfLines || 1} style={cellStyle(column)}>{value}</Text> : value}</View>; })}
    </View>;
    return onRowPress ? <Pressable accessibilityRole="button" onPress={() => onRowPress(item)}>{content}</Pressable> : content;
  };

  return <View
    onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
    style={[fill ? { flex: 1 } : null, { borderWidth: 1, borderColor: colors.surface.border, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surface.card }, style]}
  >
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      onScroll={(event) => setScrollX(event.nativeEvent.contentOffset.x)}
      scrollEventThrottle={16}
      style={fill ? { flex: 1 } : null}
      contentContainerStyle={{ minWidth: tableWidth }}
    >
      <View style={{ width: tableWidth, ...(fill ? { flex: 1 } : null) }}>
        {renderHeader || <View style={{ flexDirection: direction, alignItems: 'center', minHeight: 38, paddingHorizontal: spacing.sm, backgroundColor: colors.surface.raised, borderBottomWidth: 1, borderBottomColor: colors.surface.border }}>{columns.map((column) => <Text key={column.key} style={cellStyle(column, true)}>{column.label}</Text>)}</View>}
        <FlatList style={fill ? { flex: 1 } : null} data={data} keyExtractor={keyExtractor} renderItem={row} refreshing={refreshing} onRefresh={onRefresh} onEndReached={onEndReached} onEndReachedThreshold={onEndReachedThreshold} estimatedItemSize={estimatedItemSize} ListEmptyComponent={renderEmpty} ListFooterComponent={renderFooter} contentContainerStyle={contentContainerStyle} />
      </View>
    </ScrollView>
    <View accessibilityLabel="Horizontal table scrollbar" style={{ height: 18, paddingHorizontal: spacing.sm, justifyContent: 'center', backgroundColor: colors.surface.raised, borderTopWidth: 1, borderTopColor: colors.surface.border }}>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.surface.border, overflow: 'hidden' }}>
        {thumbWidth ? <View style={{ width: thumbWidth, height: 4, borderRadius: 2, backgroundColor: colors.brand.primary, transform: [{ translateX: thumbOffset }] }} /> : null}
      </View>
    </View>
  </View>;
}
