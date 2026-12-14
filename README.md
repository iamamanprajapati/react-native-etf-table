# react-native-etf-table

A searchable, sortable ETF table for React Native. The first column stays pinned so you can keep the ETF symbol in view while you swipe through price, returns, and volume.

## What's new in v2

- **Virtualized rows.** The table starts with 16 rows and renders more as you scroll. In a local render test with 321 sample ETFs, v1 mounted all 321 on first render and v2 mounted 16.
- **Synchronized columns.** A shared native-driven horizontal scroll keeps headings aligned with their values.
- **Search and row actions.** Filter by symbol, index, or category with `searchKeys`, and open an ETF's details with `onRowPress`.
- **Dark mode and custom cells.** Add a second line to the pinned cell, format returns, or supply a sparkline renderer. React and React Native are the only peer dependencies.

## Install

```bash
npm install react-native-etf-table
```

## Build a searchable ETF screen

This example pins the symbol and index, starts with the biggest daily change first, and opens a sample detail alert when you tap a row. Swipe horizontally to see additional columns on narrow screens.

```jsx
import React from 'react';
import { Alert, Text, View } from 'react-native';
import { ETFTableNative } from 'react-native-etf-table';

const rows = [
  { symbol: 'SAMPLE50', index: 'Nifty 50', category: 'Equity', price: 251.65, change: 1.24, volume: 325000 },
  { symbol: 'SAMPLEGOLD', index: 'Domestic Gold', category: 'Gold', price: 82.50, change: -0.48, volume: 86000 },
];

const columns = [
  { key: 'symbol', label: 'ETF', width: 128, align: 'left' },
  { key: 'price', label: 'Price', width: 86, align: 'right' },
  { key: 'change', label: 'Change', width: 96, align: 'right', isReturn: true },
  { key: 'volume', label: 'Volume', width: 104, align: 'right' },
];

const searchKeys = ['symbol', 'index', 'category'];
const keyExtractor = (row) => row.symbol;
const onRowPress = (row) => Alert.alert(row.symbol, row.index);

function renderSymbol(symbol, column, row) {
  return (
    <View>
      <Text numberOfLines={1} style={{ color: '#fff', fontWeight: '700' }}>{symbol}</Text>
      <Text numberOfLines={1} style={{ color: '#aab4c6' }}>{row.index}</Text>
    </View>
  );
}

export default function ETFScreen() {
  return (
    <View style={{ flex: 1 }}>
      <ETFTableNative
        data={rows}
        columns={columns}
        keyExtractor={keyExtractor}
        searchKeys={searchKeys}
        searchPlaceholder="Search symbol, index or category"
        initialSortColumn="change"
        initialSortDirection="desc"
        onRowPress={onRowPress}
        renderFixedCell={renderSymbol}
        theme="dark"
        showHeader={false}
        showFooter={false}
        cellHeight={56}
        alternateRowColor="#20293a"
      />
    </View>
  );
}
```

## Upgrade from v1

- Give the table a parent with a bounded height. A `flex: 1` screen works when its parent provides a height.
- Set row height with `cellHeight` so the list can calculate scroll positions. Store persistent cell state in the parent or row data because rows can unmount outside the render window.
- Use `keyExtractor` with a unique ID or symbol when sorting or searching. Keep `columns` and `searchKeys` stable while their contents stay the same.
- Set `width` on columns with long or custom content. The header and body use the same widths. For columns with no `width`, `autoSizeColumns` applies `minColumnWidth`.

## Add trend sparklines

Add a column such as `{ key: 'history', label: 'Trend', width: 80, sortable: false }` and include a `history` array in each row. Pass a `renderCell` function that draws a sparkline from that array using your chart component. The function runs for every non-pinned cell, so handle the other columns in the same function. Use `renderFixedCell` to customize the pinned column.

## API reference

The package exports `ETFTableNative` as both a default and a named export. TypeScript projects can also import `ETFTableNativeProps` and `Column`. Color defaults in the tables below are for the light theme.

### Data Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `array` | `[]` | Array of row data objects |
| `columns` | `array` | `[]` | Array of column configuration objects |
| `keyExtractor` | `(row, index) => string` | `FlatList` default | Stable key for each row. Use a unique ID or symbol when rows can be sorted or filtered. |
| `searchKeys` | `readonly string[]` | `[]` | Row fields used by the case-insensitive search input |
| `searchPlaceholder` | `string` | `'Search ETFs'` | Search input placeholder and accessibility label |
| `onRowPress` | `(row) => void` | `undefined` | Called with the row data on tap |

### Column Configuration

| Field | Type | Description |
| --- | --- | --- |
| `key` | `string` | Required field name in each row object |
| `label` | `string` | Required column heading |
| `width` | `number` | Optional column width in density-independent pixels |
| `align` | `left`, `center`, or `right` | Header and cell alignment. Defaults to center. |
| `isReturn` | `boolean` | Format a numeric change as a signed percentage and color it by direction |
| `sortable` | `boolean` | Set to `false` to disable sorting for this column |

### Header Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `headerTitle` | `string` | `'ETF Performance'` | Main header title |
| `headerSubtitle` | `string \| null` | `null` | Header subtitle. By default it shows the number of matching ETFs. |
| `showHeader` | `boolean` | `true` | Show/hide the header section |
| `headerHeight` | `number \| null` | `null` | Custom header height (null = auto) |
| `headerBackgroundColor` | `string` | `'#2563eb'` | Header background color |
| `headerTitleColor` | `string` | `'#ffffff'` | Header title text color |
| `headerSubtitleColor` | `string` | `'#bfdbfe'` | Header subtitle text color |
| `headerTitleSize` | `number` | `20` | Header title font size |
| `headerSubtitleSize` | `number` | `14` | Header subtitle font size |

### Table Header Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `showTableHeader` | `boolean` | `true` | Show/hide the table header row |
| `tableHeaderHeight` | `number` | `50` | Height of table header cells |
| `tableHeaderBackgroundColor` | `string` | `'#1f2937'` | Table header background color |
| `tableHeaderTextColor` | `string` | `'#ffffff'` | Table header text color |
| `tableHeaderTextSize` | `number` | `11` | Table header font size |
| `tableHeaderFontWeight` | `string` | `'600'` | Table header font weight |
| `tableHeaderBorderColor` | `string` | `'#4b5563'` | Table header border color |

### Cell Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `cellHeight` | `number` | `50` | Height of data cells |
| `cellMinWidth` | `number` | `80` | Minimum width for cells |
| `cellPadding` | `number` | `12` | Padding inside cells |
| `cellBackgroundColor` | `string` | `'#ffffff'` | Cell background color |
| `cellTextColor` | `string` | `'#374151'` | Cell text color |
| `cellTextSize` | `number` | `14` | Cell text font size |
| `cellBorderColor` | `string` | `'#e5e7eb'` | Cell border color |
| `alternateRowColor` | `string` | `undefined` | Background for every second row |

### Fixed Column Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `fixedColumnBackgroundColor` | `string` | `cellBackgroundColor` | Fixed column background color |
| `fixedColumnTextColor` | `string` | `'#111827'` | Fixed column text color |
| `fixedColumnTextSize` | `number` | `14` | Fixed column font size |
| `fixedColumnFontWeight` | `string` | `'600'` | Fixed column font weight |
| `fixedColumnBorderColor` | `string` | `'#e5e7eb'` | Fixed column border color |

### Return Value Colors

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `positiveReturnColor` | `string` | `'#16a34a'` | Color for positive return values |
| `negativeReturnColor` | `string` | `'#dc2626'` | Color for negative return values |
| `neutralReturnColor` | `string` | `'#4b5563'` | Color for zero/neutral return values |

### Theme Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `theme` | `'light' \| 'dark'` | `'light'` | Theme defaults for colors. Explicit color props take precedence. |
| `backgroundColor` | `string` | `'#f9fafb'` | Main container background color |

### Footer Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `showFooter` | `boolean` | `true` | Show/hide the footer |
| `footerText` | `string` | `'↕️ Scroll vertically • ↔️ Scroll horizontally'` | Footer text |
| `footerBackgroundColor` | `string` | `'#f3f4f6'` | Footer background color |
| `footerTextColor` | `string` | `'#6b7280'` | Footer text color |
| `footerTextSize` | `number` | `11` | Footer font size |
| `footerBorderColor` | `string` | `'#e5e7eb'` | Footer border color |

### Status Bar Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `statusBarStyle` | `'default' \| 'light-content' \| 'dark-content'` | `'light-content'` | Status bar style |
| `statusBarHeight` | `number \| null` | `null` | Custom status bar height (null = auto) |

### Auto-sizing Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `autoSizeColumns` | `boolean` | `true` | Apply `minColumnWidth` to columns with an omitted `width` |
| `minColumnWidth` | `number` | `80` | Minimum width for columns with an omitted `width` when auto-sizing is enabled |

### Scroll Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `showsHorizontalScrollIndicator` | `boolean` | `false` | Show horizontal scroll indicator |
| `showsVerticalScrollIndicator` | `boolean` | `true` | Show vertical scroll indicator |
| `scrollEventThrottle` | `number` | `16` | Scroll event throttle (ms) |
| `bounces` | `boolean` | `false` | Enable scroll bouncing |

### Custom Styles

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `containerStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom container styles |
| `headerStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom header styles |
| `tableHeaderStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom table header styles |
| `tableBodyStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom table body styles |
| `footerStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom footer styles |
| `cellStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom cell styles |
| `headerCellStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom header cell styles |
| `fixedColumnStyle` | `StyleProp<ViewStyle>` | `undefined` | Custom fixed column styles |

### Formatting Functions

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `formatValue` | `(value: any) => string` | `null` | Custom formatter for non-return values |
| `formatReturn` | `(value: number) => string` | `null` | Custom formatter for return values |

### Custom Render Functions

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `renderCell` | `(value, column, rowData) => ReactNode` | `null` | Custom cell renderer |
| `renderHeaderCell` | `(column, isSorted, sortDirection) => ReactNode` | `null` | Replaces the default header content and its built-in tap handler |
| `renderFixedCell` | `(value, column, rowData) => ReactNode` | `null` | Custom fixed column cell renderer |

### Sorting Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `enableSorting` | `boolean` | `true` | Enable/disable sorting functionality |
| `initialSortColumn` | `string \| null` | `null` | Column key to sort by initially |
| `initialSortDirection` | `'asc' \| 'desc'` | `'asc'` | Initial sort direction |
| `onSort` | `(columnKey, direction) => void` | `null` | Called when a user taps a sortable header |
| `customSortFunction` | `(a, b, columnKey, direction, column) => number` | `null` | Comparator that handles the selected direction and returns a negative number, zero, or a positive number |

### Sort Icon Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `sortAscIcon` | `ReactNode \| (props) => ReactNode` | `null` | Custom ascending sort icon (default: ▲) |
| `sortDescIcon` | `ReactNode \| (props) => ReactNode` | `null` | Custom descending sort icon (default: ▼) |
| `sortUnsortedIcon` | `ReactNode \| (props) => ReactNode` | `null` | Custom unsorted icon (default: ⇅) |
| `sortIconSize` | `number` | `12` | Size of sort icons |
| `sortIconColor` | `string \| null` | `null` | Color of sort icons (null = uses tableHeaderTextColor) |
| `sortIconPosition` | `'left' \| 'right'` | `'right'` | Position of sort icon relative to label |
| `showSortIcon` | `boolean` | `true` | Show/hide sort icons |

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
