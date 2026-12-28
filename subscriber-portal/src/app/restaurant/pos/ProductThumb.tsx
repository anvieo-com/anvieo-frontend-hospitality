import React, { useState } from 'react';
import { Beef, Cake, Coffee, Cookie, Fish, LayoutGrid, Pizza, Salad, Sandwich, Soup, Utensils } from 'lucide-react';

const ICONS: [RegExp, typeof Utensils][] = [
  [/seafood|ikan|fish|salmon/i, Fish], [/soup|sup|soto/i, Soup], [/salad/i, Salad], [/pizza/i, Pizza],
  [/dessert|cake|kue|bakery|manis/i, Cake], [/coffee|kopi|tea|teh|beverage|minum|drink|bar/i, Coffee],
  [/burger|sandwich/i, Sandwich], [/starter|appetizer|snack|pembuka|camilan/i, Cookie], [/main|utama|grill|steak/i, Beef],
];

export function CategoryIcon({ name, size = 18 }: { name?: string; size?: number }) {
  if (name === undefined) return <LayoutGrid size={size} />;
  const Icon = ICONS.find(([pattern]) => pattern.test(name))?.[1] || Utensils;
  return <Icon size={size} />;
}

/** Foto menu, atau ikon kategorinya bila menu belum punya foto. */
export default function ProductThumb({ src, name, category, className, size }: {
  src?: string | null;
  name: string;
  category?: string;
  className?: string;
  size?: number;
}) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <span className="erp-pos-text-accent" style={{ display: 'flex' }}><CategoryIcon name={category || name} size={size} /></span>;
  return <img src={src} alt={name} className={className} onError={() => setBroken(true)} />;
}
