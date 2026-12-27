'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import LoadingOverlay from '@/components/LoadingOverlay';
import BookingCalendar from '../availability/BookingCalendar';
import { BookingList } from './BookingList';

export default function SpaBookingsPage() {
  return <Suspense fallback={<LoadingOverlay />}><BookingView /></Suspense>;
}

function BookingView() {
  const params = useSearchParams();
  const focus = params.get('booking') || '';
  return focus || params.get('view') === 'list' ? <BookingList key={focus} focus={focus}/> : <BookingCalendar initialMonth/>;
}
