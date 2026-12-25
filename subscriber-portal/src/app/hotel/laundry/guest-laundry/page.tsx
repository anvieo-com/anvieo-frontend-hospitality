'use client';

import React from 'react';
import GuestLaundryListPage from '../guest-list/page';

export default function GuestLaundryPage() {
  // Renders the Guest Laundry List with the 95% intake form drawer opened automatically
  return <GuestLaundryListPage defaultCreateOpen={true} />;
}
