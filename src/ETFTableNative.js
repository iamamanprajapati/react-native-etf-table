import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const EMPTY = [];
const useDeferredQuery = React.useDeferredValue || ((query) => query);
const alignments = { left: 'flex-start', center: 'center', right: 'flex-end' };

const LIGHT = {
  background: '#f9fafb',
  cell: '#ffffff',
  text: '#374151',
  fixedText: '#111827',
  tableHeader: '#1f2937',
  tableHeaderText: '#ffffff',
  border: '#e5e7eb',
  fixedBorder: '#e5e7eb',
  footer: '#f3f4f6',
  footerText: '#6b7280',
};

const DARK = {
  background: '#111827',
  cell: '#1f2937',
  text: '#f3f4f6',
  fixedText: '#ffffff',
  tableHeader: '#111827',
  tableHeaderText: '#ffffff',
  border: '#374151',
  fixedBorder: '#4b5563',
  footer: '#1f2937',
  footerText: '#9ca3af',
};

function getDefaultText(value, isReturn, formatValue, formatReturn) {
  if (value == null) return '-';
  if (!isReturn) return formatValue ? formatValue(value) : value;
  if (formatReturn) return formatReturn(value);
  const number = typeof value === 'string' && value.trim() ? Number(value) : value;
  if (!Number.isFinite(number)) return '-';
  return `${number >= 0 ? '+' : ''}${number.toFixed(2)}%`;
}

const TableRow = memo(function TableRow({
  item,
  index,
  fixedColumn,
  metricColumns,
  metricsTransform,
  appearance,
  alternateRowColor,
  renderValue,
  onRowPress,
}) {
  const isAlternate = alternateRowColor != null && index % 2 === 1;
  const Row = onRowPress ? TouchableOpacity : View;
  const pressProps = onRowPress ? {
    accessibilityRole: 'button',
    activeOpacity: 0.75,
    onPress: () => onRowPress(item),
  } : null;
  const stripe = isAlternate && { backgroundColor: alternateRowColor };
  const { column, size, alignment } = fixedColumn;

  return (
    <Row style={[styles.row, appearance.row]} {...pressProps}>
      <View style={[appearance.cell, appearance.fixedCell, stripe, size, alignment]}>
        {renderValue(item[column.key], column, item, true)}
      </View>
      <Animated.View style={[styles.metrics, metricsTransform]}>
        {metricColumns.map(({ column, size, alignment }) => (
          <View
            key={column.key}
            style={[appearance.cell, stripe, size, alignment]}
          >
            {renderValue(item[column.key], column, item, false)}
          </View>
        ))}
      </Animated.View>
    </Row>
  );
});

const ETFTableNative = ({
  data = EMPTY,
  columns = EMPTY,
  keyExtractor,
  searchKeys = EMPTY,
  searchPlaceholder = 'Search ETFs',
  onRowPress,
  headerTitle = 'ETF Performance',
  headerSubtitle = null,
  showHeader = true,
  headerHeight = null,
  headerBackgroundColor = '#2563eb',
  headerTitleColor = '#ffffff',
  headerSubtitleColor = '#bfdbfe',
  headerTitleSize = 20,
  headerSubtitleSize = 14,
  showTableHeader = true,
  tableHeaderHeight = 50,
  tableHeaderBackgroundColor,
  tableHeaderTextColor,
  tableHeaderTextSize = 11,
  tableHeaderFontWeight = '600',
  tableHeaderBorderColor = '#4b5563',
  cellHeight = 50,
  cellMinWidth = 80,
  cellPadding = 12,
  cellBackgroundColor,
  cellTextColor,
  cellTextSize = 14,
  cellBorderColor,
  alternateRowColor,
  fixedColumnBackgroundColor,
  fixedColumnTextColor,
  fixedColumnTextSize = 14,
  fixedColumnFontWeight = '600',
  fixedColumnBorderColor,
  positiveReturnColor = '#16a34a',
  negativeReturnColor = '#dc2626',
  neutralReturnColor = '#4b5563',
  theme = 'light',
  backgroundColor,
  showFooter = true,
  footerText = '↕️ Scroll vertically • ↔️ Scroll horizontally',
  footerBackgroundColor,
  footerTextColor,
  footerTextSize = 11,
  footerBorderColor = '#e5e7eb',
  statusBarStyle = 'light-content',
  statusBarHeight = null,
  autoSizeColumns = true,
  minColumnWidth = 80,
  showsHorizontalScrollIndicator = false,
  showsVerticalScrollIndicator = true,
  scrollEventThrottle = 16,
  bounces = false,
  containerStyle,
  headerStyle,
  tableHeaderStyle,
  tableBodyStyle,
  footerStyle,
  cellStyle,
  headerCellStyle,
  fixedColumnStyle,
  formatValue,
  formatReturn,
  renderCell,
  renderHeaderCell,
  renderFixedCell,
  enableSorting = true,
  initialSortColumn = null,
  initialSortDirection = 'asc',
  onSort,
  customSortFunction,
  sortAscIcon,
  sortDescIcon,
  sortUnsortedIcon,
  sortIconSize = 12,
  sortIconColor,
  sortIconPosition = 'right',
  showSortIcon = true,
}) => {
  const palette = theme === 'dark' ? DARK : LIGHT;
  const headerColor = tableHeaderBackgroundColor ?? palette.tableHeader;
  const headerTextColor = tableHeaderTextColor ?? palette.tableHeaderText;
  const background = backgroundColor ?? palette.background;
  const cellBackground = cellBackgroundColor ?? palette.cell;
  const textColor = cellTextColor ?? palette.text;
  const fixedTextColor = fixedColumnTextColor ?? palette.fixedText;
  const borderColor = cellBorderColor ?? palette.border;
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [sort, setSort] = useState({ key: initialSortColumn, direction: initialSortDirection });
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredQuery(query).trim().toLowerCase();
  const listRef = useRef(null);
  const scrollX = useRef(null);
  if (scrollX.current === null) scrollX.current = new Animated.Value(0);
  const offset = scrollX.current;
  const onHorizontalScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { x: offset } } }],
    { useNativeDriver: true },
  ), [offset]);
  const pinnedTransform = useMemo(() => ({ transform: [{ translateX: offset }] }), [offset]);
  const metricsTransform = useMemo(() => ({ transform: [{ translateX: Animated.multiply(offset, -1) }] }), [offset]);

  const { fixedColumn, metricColumns, tableWidth } = useMemo(() => {
    const headerMin = StyleSheet.flatten(headerCellStyle)?.minWidth;
    const cellMin = StyleSheet.flatten(cellStyle)?.minWidth;
    const fixedMin = StyleSheet.flatten(fixedColumnStyle)?.minWidth;
    const layout = columns.map((column, index) => {
      const width = Math.max(
        column.width || cellMinWidth,
        index === 0 ? cellMinWidth : 0,
        typeof headerMin === 'number' ? headerMin : 0,
        typeof cellMin === 'number' ? cellMin : 0,
        index === 0 && typeof fixedMin === 'number' ? fixedMin : 0,
        autoSizeColumns && !column.width ? minColumnWidth : 0,
      );
      return {
        column,
        size: { width, minWidth: width, maxWidth: width, flexShrink: 0 },
        alignment: column.align ? { alignItems: alignments[column.align] } : null,
      };
    });
    return {
      fixedColumn: layout[0],
      metricColumns: layout.slice(1),
      tableWidth: layout.reduce((width, entry) => width + entry.size.width, 0),
    };
  }, [columns, autoSizeColumns, minColumnWidth, cellMinWidth, headerCellStyle, cellStyle, fixedColumnStyle]);
  const scrollContentWidth = Math.max(viewport.width, tableWidth);

  const searchIndex = useMemo(() => {
    if (!searchKeys.length) return null;
    return data.map((item) => searchKeys.map((key) => item[key] ?? '').join(' ').toLowerCase());
  }, [data, searchKeys]);

  const rows = useMemo(() => {
    const filtered = searchIndex && deferredQuery
      ? data.filter((_, index) => searchIndex[index].includes(deferredQuery))
      : data;
    const column = enableSorting && columns.find((entry) => entry.key === sort.key);
    if (!column || column.sortable === false) return filtered;

    const { key, direction } = sort;
    if (customSortFunction) {
      return [...filtered].sort((a, b) => customSortFunction(a, b, key, direction, column));
    }
    const multiplier = direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const aValue = a[key] ?? '';
      const bValue = b[key] ?? '';
      if (typeof aValue === 'number' && typeof bValue === 'number') return (aValue - bValue) * multiplier;
      const left = String(aValue).toLowerCase();
      const right = String(bValue).toLowerCase();
      return (left < right ? -1 : left > right ? 1 : 0) * multiplier;
    });
  }, [data, searchIndex, deferredQuery, enableSorting, columns, sort, customSortFunction]);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [deferredQuery, sort]);

  const appearance = useMemo(() => ({
    row: { height: cellHeight, backgroundColor: cellBackground },
    cell: [
      styles.cell,
      { padding: cellPadding, borderColor, backgroundColor: cellBackground },
      cellStyle,
      { height: cellHeight },
    ],
    fixedCell: [
      { backgroundColor: fixedColumnBackgroundColor ?? cellBackground, borderBottomColor: fixedColumnBorderColor ?? palette.fixedBorder },
      fixedColumnStyle,
      { height: cellHeight },
      styles.pinned,
    ],
  }), [cellHeight, cellBackground, cellPadding, borderColor, cellStyle, fixedColumnStyle, fixedColumnBackgroundColor, fixedColumnBorderColor, palette]);

  const renderValue = useCallback((value, column, item, fixed) => {
    const renderer = fixed ? renderFixedCell : renderCell;
    if (renderer) return renderer(value, column, item);

    let color = fixed ? fixedTextColor : textColor;
    if (!fixed && column.isReturn) {
      color = value > 0 ? positiveReturnColor : value < 0 ? negativeReturnColor : neutralReturnColor;
    }
    return (
      <Text
        numberOfLines={2}
        style={{
          color,
          fontSize: fixed ? fixedColumnTextSize : cellTextSize,
          fontWeight: fixed ? fixedColumnFontWeight : undefined,
        }}
      >
        {getDefaultText(value, !fixed && column.isReturn, formatValue, formatReturn)}
      </Text>
    );
  }, [renderFixedCell, renderCell, fixedTextColor, textColor, positiveReturnColor, negativeReturnColor,
    neutralReturnColor, fixedColumnTextSize, cellTextSize, fixedColumnFontWeight, formatValue, formatReturn]);

  const renderItem = useCallback(({ item, index }) => (
    <TableRow
      item={item}
      index={index}
      fixedColumn={fixedColumn}
      metricColumns={metricColumns}
      metricsTransform={metricsTransform}
      appearance={appearance}
      alternateRowColor={alternateRowColor}
      renderValue={renderValue}
      onRowPress={onRowPress}
    />
  ), [fixedColumn, metricColumns, metricsTransform, appearance, alternateRowColor, renderValue, onRowPress]);

  const getItemLayout = useCallback((_, index) => (
    { length: cellHeight, offset: cellHeight * index, index }
  ), [cellHeight]);

  const handleViewportLayout = useCallback(({ nativeEvent }) => {
    const { width, height } = nativeEvent.layout;
    setViewport((current) => current.width === width && current.height === height ? current : { width, height });
  }, []);

  const renderHeading = ({ column, size, alignment }, fixed = false) => {
    const active = enableSorting && sort.key === column.key && column.sortable !== false;
    const sortable = enableSorting && column.sortable !== false;
    const style = [
      styles.cell,
      { backgroundColor: headerColor, borderColor: tableHeaderBorderColor, padding: cellPadding, height: tableHeaderHeight },
      headerCellStyle,
      size,
      alignment,
      fixed && styles.pinned,
    ];
    if (renderHeaderCell) {
      return <View key={column.key} style={style}>{renderHeaderCell(column, active, sort.direction)}</View>;
    }

    let icon = null;
    if (sortable && showSortIcon) {
      const color = sortIconColor ?? headerTextColor;
      const customIcon = !active ? sortUnsortedIcon : sort.direction === 'asc' ? sortAscIcon : sortDescIcon;
      const symbol = !active ? '⇅' : sort.direction === 'asc' ? '▲' : '▼';
      icon = typeof customIcon === 'function'
        ? customIcon({ size: sortIconSize, color })
        : customIcon ?? <Text style={{ color, fontSize: sortIconSize, opacity: active ? 1 : 0.5 }}>{symbol}</Text>;
    }
    const content = (
      <View style={styles.heading}>
        {sortIconPosition === 'left' && icon != null && <View style={styles.icon}>{icon}</View>}
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{ color: headerTextColor, fontSize: tableHeaderTextSize, fontWeight: tableHeaderFontWeight, flexShrink: 1 }}
        >
          {column.label}
        </Text>
        {sortIconPosition === 'right' && icon != null && <View style={styles.icon}>{icon}</View>}
      </View>
    );

    if (!sortable) return <View key={column.key} style={style}>{content}</View>;
    const handleSort = () => {
      const direction = active && sort.direction === 'asc' ? 'desc' : 'asc';
      setSort({ key: column.key, direction });
      onSort?.(column.key, direction);
    };
    return (
      <TouchableOpacity
        key={column.key}
        style={style}
        accessibilityRole="button"
        accessibilityLabel={column.label}
        accessibilityState={{ selected: active }}
        accessibilityHint={active ? `Sorted ${sort.direction === 'asc' ? 'ascending' : 'descending'}` : undefined}
        onPress={handleSort}
        activeOpacity={0.7}
      >
        {content}
      </TouchableOpacity>
    );
  };

  const count = deferredQuery && searchIndex ? rows.length : data.length;
  const displaySubtitle = headerSubtitle ?? `${count} ${count === 1 ? 'ETF' : 'ETFs'}`;
  const emptySearch = deferredQuery && searchIndex
    ? <Text style={[styles.emptySearch, { color: textColor }]}>No ETFs found</Text>
    : null;

  return (
    <View style={[styles.container, { backgroundColor: background }, containerStyle]}>
      <StatusBar barStyle={statusBarStyle} />
      {showHeader && (
        <View style={[styles.header, {
          backgroundColor: headerBackgroundColor,
          paddingTop: statusBarHeight ?? StatusBar.currentHeight ?? 40,
          height: headerHeight ?? undefined,
        }, headerStyle]}>
          <Text style={{ color: headerTitleColor, fontSize: headerTitleSize, fontWeight: 'bold' }}>{headerTitle}</Text>
          {!!displaySubtitle && (
            <Text style={{ color: headerSubtitleColor, fontSize: headerSubtitleSize, marginTop: 4 }}>{displaySubtitle}</Text>
          )}
        </View>
      )}
      {!!searchIndex && (
        <TextInput
          accessibilityLabel={searchPlaceholder}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          onChangeText={setQuery}
          placeholder={searchPlaceholder}
          placeholderTextColor={footerTextColor ?? palette.footerText}
          returnKeyType="search"
          value={query}
          style={[styles.search, { color: textColor, backgroundColor: cellBackground, borderColor }]}
        />
      )}
      <View style={styles.container} onLayout={handleViewportLayout}>
        {viewport.width > 0 && viewport.height > 0 && (
          <Animated.ScrollView
            horizontal
            bounces={bounces}
            nestedScrollEnabled
            onScroll={onHorizontalScroll}
            scrollEventThrottle={scrollEventThrottle}
            showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ width: scrollContentWidth, height: viewport.height }}>
              {/* Keep the vertical list within the viewport so its scroll indicator can stay visible. */}
              <Animated.View style={[styles.container, { width: viewport.width }, pinnedTransform]}>
                {showTableHeader && fixedColumn && (
                  <View style={[styles.tableHeader, { backgroundColor: headerColor }, tableHeaderStyle]}>
                    {renderHeading(fixedColumn, true)}
                    <Animated.View style={[styles.metrics, metricsTransform]}>
                      {metricColumns.map((entry) => renderHeading(entry))}
                    </Animated.View>
                  </View>
                )}
                <FlatList
                  ref={listRef}
                  data={fixedColumn ? rows : EMPTY}
                  keyExtractor={keyExtractor}
                  renderItem={renderItem}
                  getItemLayout={getItemLayout}
                  ListEmptyComponent={emptySearch}
                  initialNumToRender={16}
                  maxToRenderPerBatch={16}
                  windowSize={5}
                  nestedScrollEnabled
                  removeClippedSubviews={false}
                  keyboardDismissMode="on-drag"
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={showsVerticalScrollIndicator}
                  style={[styles.container, tableBodyStyle]}
                />
              </Animated.View>
            </View>
          </Animated.ScrollView>
        )}
      </View>
      {showFooter && (
        <View style={[styles.footer, {
          backgroundColor: footerBackgroundColor ?? palette.footer,
          borderTopColor: footerBorderColor,
        }, footerStyle]}>
          <Text style={{ color: footerTextColor ?? palette.footerText, fontSize: footerTextSize, textAlign: 'center' }}>{footerText}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 16 },
  search: { margin: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  emptySearch: { padding: 24, textAlign: 'center' },
  tableHeader: { flexDirection: 'row', overflow: 'hidden', zIndex: 1 },
  row: { flexDirection: 'row', overflow: 'hidden' },
  metrics: { flexDirection: 'row', flexShrink: 0 },
  pinned: { zIndex: 1 },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  icon: { marginHorizontal: 4 },
  footer: { padding: 12, borderTopWidth: 1 },
});

export default ETFTableNative;
