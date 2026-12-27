'use client';

import React from 'react';
import Select from 'react-select';

/**
 * react-select yang mengikuti tema portal. Warna bawaannya ditulis lewat variabel --rs-* di
 * globals.css: nilainya di mode terang sama persis dengan bawaan react-select.
 */
const NAMES = [
  'primary', 'primary75', 'primary50', 'primary25', 'danger', 'dangerLight', 'neutral0', 'neutral5', 'neutral10',
  'neutral20', 'neutral30', 'neutral40', 'neutral50', 'neutral60', 'neutral70', 'neutral80', 'neutral90',
] as const;
const colors = Object.fromEntries(NAMES.map((name) => [name, `var(--rs-${name})`]));

const ThemedSelect = ((props: React.ComponentProps<typeof Select>) => (
  <Select {...props} theme={(theme) => ({ ...theme, colors: { ...theme.colors, ...colors } })} />
)) as unknown as typeof Select;

export default ThemedSelect;
