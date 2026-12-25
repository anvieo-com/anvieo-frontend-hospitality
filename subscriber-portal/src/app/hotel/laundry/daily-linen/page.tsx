'use client';

import React from 'react';
import DailyLinenListPage from '../daily-linen-list/page';

export default function DailyLinenPage() {
  // Renders Daily Linen List with the 95% intake form drawer opened automatically
  return <DailyLinenListPage defaultCreateOpen={true} />;
}
