'use client';

import React from 'react';
import HotelLaundryListPage from '../hotel-list/page';

export default function HotelLaundryPage() {
  // Renders the Hotel Laundry List with the 95% intake form drawer opened automatically
  return <HotelLaundryListPage defaultCreateOpen={true} />;
}
