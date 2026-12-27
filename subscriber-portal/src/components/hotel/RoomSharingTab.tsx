'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  User, Users, Search, Plus, Trash2, Upload,
  CheckCircle2, AlertTriangle, FileText, Printer, ArrowRight, Utensils, Coffee, Key,
  ArrowLeft, Check, X, Shield, Clock, Car, Plane,
  Download, RefreshCw, AlertCircle
} from 'lucide-react';

export interface SharedGuest {
  id: string;
  guest_id?: string;
  salutation: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
  identity_type: string;
  identity_number: string;
  vip_tier?: string;
  address?: string;
  city?: string;
  country?: string;
  postal_code?: string;
  pictures: string[];

  // Extended Occupancy & Access Properties
  relationship?: string;
  rfid_keycard?: string;
  breakfast_included?: boolean;
  special_notes?: string;
  dietary_pref?: string;

  // Visa Information (Police Record C-Form)
  visa_serial_no?: string;
  visa_no?: string;
  visa_date?: string;
  visa_date_enabled?: boolean;
  arrived_from?: string;
  arrival_transportation?: string;
  date_of_arrival_in_country?: string;
  date_arr_country_enabled?: boolean;
  time_of_arrival_in_country?: string;
  purpose_of_visit?: string;
  going_to?: string;
  depart_transportation?: string;

  // Arrival Information
  arrival_mode?: string;
  arrival_no?: string;
  arrival_name?: string;
  arrival_station?: string;
  arrival_datetime?: string;
  arrival_pickup_datetime?: string;
  arrival_weekday?: string;

  // Departure Information
  departure_mode?: string;
  departure_name?: string;
  departure_no?: string;
  departure_station?: string;
  departure_datetime?: string;
  departure_dropoff_datetime?: string;
  departure_weekday?: string;

  // Stay Information
  stay_arrival_date?: string;
  stay_arrival_time?: string;
  stay_departure_date?: string;
  stay_departure_time?: string;
  nights?: number;
  adults?: number;
  children?: number;

  // Vehicle Information
  vehicle_company?: string;
  vehicle_model?: string;
  vehicle_color?: string;
  vehicle_year?: string;
  vehicle_lic_plate?: string;
  vehicle_state?: string;

  // Status & Folio
  status: 'checked_in' | 'reserved' | 'checked_out';
  generate_folio: boolean;
  folio_number?: string;
}

interface RoomSharingTabProps {
  roomNumber: string;
  roomTypeName: string;
  maxAdults?: number;
  maxChildren?: number;
  mainGuest: {
    id?: string | null;
    salutation: string;
    first_name: string;
    last_name: string;
    full_name: string;
    phone: string;
    email: string;
    identity_type: string;
    identity_number: string;
    address?: string;
    city?: string;
    country?: string;
    postal_code?: string;
  };
  stayDates: {
    check_in_date: string;
    check_in_time: string;
    check_out_date: string;
    check_out_time: string;
    nights: number;
  };
  guestDatabaseList: any[];
  sharedGuests: SharedGuest[];
  onUpdateSharedGuests: (guests: SharedGuest[]) => void;
  notify: (msg: string, isSuccess?: boolean | 'success' | 'warning' | 'info' | 'purple' | 'neutral', title?: string) => void;
  readOnly?: boolean;
  isReservationMode?: boolean;
}

const getWeekdayName = (dateStr?: string): string => {
  if (!dateStr) return '-';
  try {
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return '-';
    const idDays = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayIdx = dt.getDay();
    return `${idDays[dayIdx]} (${enDays[dayIdx]})`;
  } catch {
    return '-';
  }
};

export default function RoomSharingTab({
  roomNumber,
  roomTypeName,
  maxAdults = 3,
  maxChildren = 2,
  mainGuest,
  stayDates,
  guestDatabaseList,
  sharedGuests,
  onUpdateSharedGuests,
  notify,
  readOnly = false,
  isReservationMode = false
}: RoomSharingTabProps) {
  // Selected Shared Guest in List for Editing
  const [selectedGuestIndex, setSelectedGuestIndex] = useState<number | null>(
    sharedGuests.length > 0 ? 0 : null
  );

  // Active Form State (Guest Info without Phone, Email, ID, Address in UI)
  const [formSalutation, setFormSalutation] = useState('Bpk.');
  const [formLastName, setFormLastName] = useState('');
  const [formFirstName, setFormFirstName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formIdType, setFormIdType] = useState('KTP');
  const [formIdNumber, setFormIdNumber] = useState('');
  const [formVipTier, setFormVipTier] = useState('REGULAR');
  const [formAddress, setFormAddress] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formCountry, setFormCountry] = useState('Indonesia');
  const [formPostalCode, setFormPostalCode] = useState('');
  const [formSelectedGuestDbId, setFormSelectedGuestDbId] = useState<string | null>(null);
  const [copyAddressChecked, setCopyAddressChecked] = useState(false);
  const [formPictures, setFormPictures] = useState<string[]>([]);

  // Visa Information Form State
  const [formVisaSerialNo, setFormVisaSerialNo] = useState('');
  const [formVisaNo, setFormVisaNo] = useState('');
  const [formVisaDate, setFormVisaDate] = useState(stayDates.check_in_date || '');
  const [formVisaDateEnabled, setFormVisaDateEnabled] = useState(false);
  const [formArrivedFrom, setFormArrivedFrom] = useState('');
  const [formArrivalTransport, setFormArrivalTransport] = useState('Flight');
  const [formDateArrCountry, setFormDateArrCountry] = useState(stayDates.check_in_date || '');
  const [formDateArrCountryEnabled, setFormDateArrCountryEnabled] = useState(false);
  const [formTimeArrCountry, setFormTimeArrCountry] = useState('12:00');
  const [formPurposeOfVisit, setFormPurposeOfVisit] = useState('Holiday');
  const [formGoingTo, setFormGoingTo] = useState('');
  const [formDepartTransport, setFormDepartTransport] = useState('Flight');

  // Arrival Information Form State
  const [formArrivalMode, setFormArrivalMode] = useState('Flight');
  const [formArrivalNo, setFormArrivalNo] = useState('');
  const [formArrivalName, setFormArrivalName] = useState('');
  const [formArrivalStation, setFormArrivalStation] = useState('');
  const [formArrivalDate, setFormArrivalDate] = useState(stayDates.check_in_date || '');
  const [formArrivalTime, setFormArrivalTime] = useState(stayDates.check_in_time || '14:00');
  const [formArrivalPickupDate, setFormArrivalPickupDate] = useState(stayDates.check_in_date || '');
  const [formArrivalPickupTime, setFormArrivalPickupTime] = useState('12:00');

  // Departure Information Form State
  const [formDepartureMode, setFormDepartureMode] = useState('Flight');
  const [formDepartureName, setFormDepartureName] = useState('');
  const [formDepartureNo, setFormDepartureNo] = useState('');
  const [formDepartureStation, setFormDepartureStation] = useState('');
  const [formDepartureDate, setFormDepartureDate] = useState(stayDates.check_out_date || '');
  const [formDepartureTime, setFormDepartureTime] = useState(stayDates.check_out_time || '12:00');
  const [formDepartureDropoffDate, setFormDepartureDropoffDate] = useState(stayDates.check_out_date || '');
  const [formDepartureDropoffTime, setFormDepartureDropoffTime] = useState('10:00');

  // Stay Information Form State
  const [formStayArrivalDate, setFormStayArrivalDate] = useState(stayDates.check_in_date || '');
  const [formStayArrivalTime, setFormStayArrivalTime] = useState(stayDates.check_in_time || '14:00');
  const [formStayDepartureDate, setFormStayDepartureDate] = useState(stayDates.check_out_date || '');
  const [formStayDepartureTime, setFormStayDepartureTime] = useState(stayDates.check_out_time || '12:00');
  const [formNights, setFormNights] = useState(stayDates.nights || 1);
  const [formAdults, setFormAdults] = useState(1);
  const [formChildren, setFormChildren] = useState(0);

  // Vehicle Information Form State
  const [formVehicleCompany, setFormVehicleCompany] = useState('--N/A--');
  const [formVehicleModel, setFormVehicleModel] = useState('--N/A--');
  const [formVehicleColor, setFormVehicleColor] = useState('');
  const [formVehicleYear, setFormVehicleYear] = useState('2024');
  const [formVehicleLicPlate, setFormVehicleLicPlate] = useState('');
  const [formVehicleState, setFormVehicleState] = useState('');

  // Extended Occupancy & Preferences Form State
  const [formRelationship, setFormRelationship] = useState('Keluarga');
  const [formRfidKeycard, setFormRfidKeycard] = useState('');
  const [formBreakfastIncluded, setFormBreakfastIncluded] = useState(true);
  const [formSpecialNotes, setFormSpecialNotes] = useState('');
  const [formDietaryPref, setFormDietaryPref] = useState('None');

  // Status & Folio
  const [formStatus, setFormStatus] = useState<'checked_in' | 'reserved' | 'checked_out'>('reserved');
  const [formGenerateFolio, setFormGenerateFolio] = useState(false);
  const [formFolioNumber, setFormFolioNumber] = useState('');

  // Modal Dialogs State
  const [isGuestDbSearchOpen, setIsGuestDbSearchOpen] = useState(false);
  const [guestDbFilter, setGuestDbFilter] = useState('');
  const [isPaxCheckInWizardOpen, setIsPaxCheckInWizardOpen] = useState(false);
  const [paxWizardStep, setPaxWizardStep] = useState(1);
  const [isVisaFormModalOpen, setIsVisaFormModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  // Hidden File Input for Picture Upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load selected guest into form
  const loadGuestIntoForm = (guest: SharedGuest) => {
    setFormSalutation(guest.salutation || 'Bpk.');
    setFormLastName(guest.last_name || '');
    setFormFirstName(guest.first_name || '');
    setFormPhone(guest.phone || '');
    setFormEmail(guest.email || '');
    setFormIdType(guest.identity_type || 'KTP');
    setFormIdNumber(guest.identity_number || '');
    setFormVipTier(guest.vip_tier || 'REGULAR');
    setFormAddress(guest.address || '');
    setFormCity(guest.city || '');
    setFormCountry(guest.country || 'Indonesia');
    setFormPostalCode(guest.postal_code || '');
    setFormSelectedGuestDbId(guest.guest_id || null);
    setFormPictures(guest.pictures || []);
    setFormRelationship(guest.relationship || 'Keluarga');
    setFormRfidKeycard(guest.rfid_keycard || '');
    setFormBreakfastIncluded(guest.breakfast_included ?? true);
    setFormSpecialNotes(guest.special_notes || '');
    setFormDietaryPref(guest.dietary_pref || 'None');

    // Visa
    setFormVisaSerialNo(guest.visa_serial_no || '');
    setFormVisaNo(guest.visa_no || '');
    setFormVisaDate(guest.visa_date || stayDates.check_in_date || '');
    setFormVisaDateEnabled(Boolean(guest.visa_date_enabled));
    setFormArrivedFrom(guest.arrived_from || '');
    setFormArrivalTransport(guest.arrival_transportation || 'Flight');
    setFormDateArrCountry(guest.date_of_arrival_in_country || stayDates.check_in_date || '');
    setFormDateArrCountryEnabled(Boolean(guest.date_arr_country_enabled));
    setFormTimeArrCountry(guest.time_of_arrival_in_country || '12:00');
    setFormPurposeOfVisit(guest.purpose_of_visit || 'Holiday');
    setFormGoingTo(guest.going_to || '');
    setFormDepartTransport(guest.depart_transportation || 'Flight');

    // Arrival
    setFormArrivalMode(guest.arrival_mode || 'Flight');
    setFormArrivalNo(guest.arrival_no || '');
    setFormArrivalName(guest.arrival_name || '');
    setFormArrivalStation(guest.arrival_station || '');
    if (guest.arrival_datetime) {
      const [d, t] = guest.arrival_datetime.split('T');
      setFormArrivalDate(d || stayDates.check_in_date);
      setFormArrivalTime(t || '14:00');
    }
    if (guest.arrival_pickup_datetime) {
      const [d, t] = guest.arrival_pickup_datetime.split('T');
      setFormArrivalPickupDate(d || stayDates.check_in_date);
      setFormArrivalPickupTime(t || '12:00');
    }

    // Departure
    setFormDepartureMode(guest.departure_mode || 'Flight');
    setFormDepartureName(guest.departure_name || '');
    setFormDepartureNo(guest.departure_no || '');
    setFormDepartureStation(guest.departure_station || '');
    if (guest.departure_datetime) {
      const [d, t] = guest.departure_datetime.split('T');
      setFormDepartureDate(d || stayDates.check_out_date);
      setFormDepartureTime(t || '12:00');
    }
    if (guest.departure_dropoff_datetime) {
      const [d, t] = guest.departure_dropoff_datetime.split('T');
      setFormDepartureDropoffDate(d || stayDates.check_out_date);
      setFormDepartureDropoffTime(t || '10:00');
    }

    // Stay
    setFormStayArrivalDate(guest.stay_arrival_date || stayDates.check_in_date);
    setFormStayArrivalTime(guest.stay_arrival_time || stayDates.check_in_time);
    setFormStayDepartureDate(guest.stay_departure_date || stayDates.check_out_date);
    setFormStayDepartureTime(guest.stay_departure_time || stayDates.check_out_time);
    setFormNights(guest.nights || stayDates.nights || 1);
    setFormAdults(guest.adults || 1);
    setFormChildren(guest.children || 0);

    // Vehicle
    setFormVehicleCompany(guest.vehicle_company || '--N/A--');
    setFormVehicleModel(guest.vehicle_model || '--N/A--');
    setFormVehicleColor(guest.vehicle_color || '');
    setFormVehicleYear(guest.vehicle_year || '2024');
    setFormVehicleLicPlate(guest.vehicle_lic_plate || '');
    setFormVehicleState(guest.vehicle_state || '');

    // Status
    setFormStatus(guest.status || 'reserved');
    setFormGenerateFolio(Boolean(guest.generate_folio));
    setFormFolioNumber(guest.folio_number || '');
    setCopyAddressChecked(false);
  };

  // Reset form to add new guest
  const resetForm = () => {
    setSelectedGuestIndex(null);
    setFormSalutation('Bpk.');
    setFormLastName('');
    setFormFirstName('');
    setFormPhone('');
    setFormEmail('');
    setFormIdType('KTP');
    setFormIdNumber('');
    setFormVipTier('REGULAR');
    setFormAddress('');
    setFormCity('');
    setFormCountry('Indonesia');
    setFormPostalCode('');
    setFormSelectedGuestDbId(null);
    setCopyAddressChecked(false);
    setFormPictures([]);
    setFormRelationship('Keluarga');
    setFormRfidKeycard('');
    setFormBreakfastIncluded(true);
    setFormSpecialNotes('');
    setFormDietaryPref('None');

    setFormVisaSerialNo('');
    setFormVisaNo('');
    setFormVisaDate(stayDates.check_in_date || '');
    setFormVisaDateEnabled(false);
    setFormArrivedFrom('');
    setFormArrivalTransport('Flight');
    setFormDateArrCountry(stayDates.check_in_date || '');
    setFormDateArrCountryEnabled(false);
    setFormTimeArrCountry('12:00');
    setFormPurposeOfVisit('Holiday');
    setFormGoingTo('');
    setFormDepartTransport('Flight');

    setFormArrivalMode('Flight');
    setFormArrivalNo('');
    setFormArrivalName('');
    setFormArrivalStation('');
    setFormArrivalDate(stayDates.check_in_date || '');
    setFormArrivalTime(stayDates.check_in_time || '14:00');
    setFormArrivalPickupDate(stayDates.check_in_date || '');
    setFormArrivalPickupTime('12:00');

    setFormDepartureMode('Flight');
    setFormDepartureName('');
    setFormDepartureNo('');
    setFormDepartureStation('');
    setFormDepartureDate(stayDates.check_out_date || '');
    setFormDepartureTime(stayDates.check_out_time || '12:00');
    setFormDepartureDropoffDate(stayDates.check_out_date || '');
    setFormDepartureDropoffTime('10:00');

    setFormStayArrivalDate(stayDates.check_in_date || '');
    setFormStayArrivalTime(stayDates.check_in_time || '14:00');
    setFormStayDepartureDate(stayDates.check_out_date || '');
    setFormStayDepartureTime(stayDates.check_out_time || '12:00');
    setFormNights(stayDates.nights || 1);
    setFormAdults(1);
    setFormChildren(0);

    setFormVehicleCompany('--N/A--');
    setFormVehicleModel('--N/A--');
    setFormVehicleColor('');
    setFormVehicleYear('2024');
    setFormVehicleLicPlate('');
    setFormVehicleState('');

    setFormStatus('reserved');
    setFormGenerateFolio(false);
    setFormFolioNumber('');
  };

  // Sync when selected guest index changes or initial mount
  useEffect(() => {
    if (selectedGuestIndex !== null && sharedGuests[selectedGuestIndex]) {
      loadGuestIntoForm(sharedGuests[selectedGuestIndex]);
    }
  }, [selectedGuestIndex, sharedGuests.length]);

  // Handle Copy Address checkbox
  const handleCopyAddressToggle = (checked: boolean) => {
    setCopyAddressChecked(checked);
    if (checked) {
      setFormAddress(mainGuest.address || '');
      setFormCity(mainGuest.city || '');
      setFormCountry(mainGuest.country || 'Indonesia');
      setFormPostalCode(mainGuest.postal_code || '');
      if (mainGuest.phone && mainGuest.phone !== '-') setFormPhone(mainGuest.phone);
      if (mainGuest.email && mainGuest.email !== '-') setFormEmail(mainGuest.email);
      notify(`Alamat tamu utama (${mainGuest.full_name || 'Main Guest'}) disalin ke Tamu Sharing`, 'info');
    }
  };

  // DUPLICATE VALIDATION: Shared Guest CANNOT be the same as Main Guest
  const duplicateValidation = useMemo(() => {
    const curFn = formFirstName.trim().toLowerCase();
    const curLn = formLastName.trim().toLowerCase();
    const curPhone = formPhone.trim();
    const curId = formIdNumber.trim();
    const curDbId = formSelectedGuestDbId;

    if (!curFn && !curLn) return null;

    const mainFn = (mainGuest.first_name || '').trim().toLowerCase();
    const mainLn = (mainGuest.last_name || '').trim().toLowerCase();
    const mainFullName = (mainGuest.full_name || '').trim().toLowerCase();
    const mainPhone = (mainGuest.phone || '').trim();
    const mainIdNo = (mainGuest.identity_number || '').trim();
    const mainDbId = mainGuest.id;

    // Check database ID match
    if (curDbId && mainDbId && curDbId === mainDbId) {
      return 'Tamu ini terdaftar sebagai Tamu Utama di tab General Information. Tamu sharing harus orang yang berbeda!';
    }

    // Check ID Card Number match (if populated)
    if (curId && mainIdNo && curId !== '-' && curId === mainIdNo) {
      return `Nomor Identitas (${curId}) sama persis dengan Tamu Utama (${mainGuest.full_name}). Data tamu sharing tidak boleh sama dengan tamu utama!`;
    }

    // Check Phone number match (if populated)
    if (curPhone && mainPhone && curPhone !== '-' && curPhone.length > 5 && curPhone === mainPhone) {
      return `Nomor Telepon (${curPhone}) sama persis dengan Tamu Utama. Tamu sharing harus orang yang berbeda!`;
    }

    // Check Exact Name Match
    const combinedCurrent = `${curFn} ${curLn}`.trim();
    const combinedMain = `${mainFn} ${mainLn}`.trim();
    if (
      (combinedCurrent && combinedMain && combinedCurrent === combinedMain) ||
      (combinedCurrent && mainFullName && combinedCurrent === mainFullName)
    ) {
      return `Nama tamu sharing "${formFirstName} ${formLastName}" sama persis dengan Tamu Utama (${mainGuest.full_name}). Tamu sharing harus orang yang berbeda!`;
    }

    return null;
  }, [formFirstName, formLastName, formPhone, formIdNumber, formSelectedGuestDbId, mainGuest]);

  // Picture Upload handler (Unlimited)
  const handlePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newPictures: string[] = [];
    let processed = 0;

    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) {
        notify(`File ${file.name} bukan format gambar yang valid.`, false);
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          newPictures.push(event.target.result as string);
        }
        processed++;
        if (processed === files.length) {
          setFormPictures(prev => [...prev, ...newPictures]);
          notify(`${newPictures.length} gambar berhasil ditambahkan!`, 'success');
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Picture Delete handler
  const handleDeletePicture = (index: number) => {
    setFormPictures(prev => prev.filter((_, i) => i !== index));
    notify('Gambar telah dihapus.', 'info');
  };

  // Build current form object
  const buildCurrentGuestObject = (statusOverride?: 'checked_in' | 'reserved' | 'checked_out'): SharedGuest => {
    const arrDt = `${formArrivalDate}T${formArrivalTime}`;
    const arrPickupDt = `${formArrivalPickupDate}T${formArrivalPickupTime}`;
    const depDt = `${formDepartureDate}T${formDepartureTime}`;
    const depDropoffDt = `${formDepartureDropoffDate}T${formDepartureDropoffTime}`;

    const existingId = (selectedGuestIndex !== null && sharedGuests[selectedGuestIndex])
      ? sharedGuests[selectedGuestIndex].id
      : `shg-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const currentStatus = statusOverride || formStatus || 'reserved';
    const genFolio = formGenerateFolio;
    const folioNo = formFolioNumber || (genFolio ? `FOL-SH-${roomNumber}-${Date.now().toString().slice(-4)}` : '');

    return {
      id: existingId,
      guest_id: formSelectedGuestDbId || undefined,
      salutation: formSalutation,
      first_name: formFirstName.trim(),
      last_name: formLastName.trim(),
      phone: formPhone.trim() || '-',
      email: formEmail.trim() || '-',
      identity_type: formIdType,
      identity_number: formIdNumber.trim() || '-',
      vip_tier: formVipTier,
      address: formAddress.trim(),
      city: formCity.trim(),
      country: formCountry.trim(),
      postal_code: formPostalCode.trim(),
      pictures: formPictures,
      relationship: formRelationship,
      rfid_keycard: formRfidKeycard.trim(),
      breakfast_included: formBreakfastIncluded,
      special_notes: formSpecialNotes.trim(),
      dietary_pref: formDietaryPref,

      visa_serial_no: formVisaSerialNo,
      visa_no: formVisaNo,
      visa_date: formVisaDate,
      visa_date_enabled: formVisaDateEnabled,
      arrived_from: formArrivedFrom,
      arrival_transportation: formArrivalTransport,
      date_of_arrival_in_country: formDateArrCountry,
      date_arr_country_enabled: formDateArrCountryEnabled,
      time_of_arrival_in_country: formTimeArrCountry,
      purpose_of_visit: formPurposeOfVisit,
      going_to: formGoingTo,
      depart_transportation: formDepartTransport,

      arrival_mode: formArrivalMode,
      arrival_no: formArrivalNo,
      arrival_name: formArrivalName,
      arrival_station: formArrivalStation,
      arrival_datetime: arrDt,
      arrival_pickup_datetime: arrPickupDt,
      arrival_weekday: getWeekdayName(formArrivalDate),

      departure_mode: formDepartureMode,
      departure_name: formDepartureName,
      departure_no: formDepartureNo,
      departure_station: formDepartureStation,
      departure_datetime: depDt,
      departure_dropoff_datetime: depDropoffDt,
      departure_weekday: getWeekdayName(formDepartureDate),

      stay_arrival_date: formStayArrivalDate,
      stay_arrival_time: formStayArrivalTime,
      stay_departure_date: formStayDepartureDate,
      stay_departure_time: formStayDepartureTime,
      nights: formNights,
      adults: formAdults,
      children: formChildren,

      vehicle_company: formVehicleCompany,
      vehicle_model: formVehicleModel,
      vehicle_color: formVehicleColor,
      vehicle_year: formVehicleYear,
      vehicle_lic_plate: formVehicleLicPlate,
      vehicle_state: formVehicleState,

      status: currentStatus,
      generate_folio: genFolio,
      folio_number: folioNo
    };
  };

  // Action: SAVE (Add New Shared Guest)
  const handleSaveGuest = () => {
    if (duplicateValidation) {
      notify(duplicateValidation, false, 'Validasi Duplikasi Tamu');
      return;
    }
    if (!formFirstName.trim() && !formLastName.trim()) {
      notify('Nama tamu sharing (First Name / Last Name) wajib diisi!', false);
      return;
    }

    const newGuest = buildCurrentGuestObject();
    const updated = [...sharedGuests, newGuest];
    onUpdateSharedGuests(updated);
    setSelectedGuestIndex(updated.length - 1);
    notify(`Tamu sharing ${newGuest.salutation} ${newGuest.first_name} ${newGuest.last_name} berhasil disimpan!`, 'success');
  };

  // Action: UPDATE
  const handleUpdateGuest = () => {
    if (selectedGuestIndex === null || !sharedGuests[selectedGuestIndex]) {
      handleSaveGuest();
      return;
    }
    if (duplicateValidation) {
      notify(duplicateValidation, false, 'Validasi Duplikasi Tamu');
      return;
    }
    if (!formFirstName.trim() && !formLastName.trim()) {
      notify('Nama tamu sharing (First Name / Last Name) wajib diisi!', false);
      return;
    }

    const updatedGuest = buildCurrentGuestObject();
    const updated = [...sharedGuests];
    updated[selectedGuestIndex] = updatedGuest;
    onUpdateSharedGuests(updated);
    notify(`Data tamu sharing ${updatedGuest.first_name} ${updatedGuest.last_name} berhasil diperbarui!`, 'success');
  };

  // Action: DELETE (with reason)
  const handleDeleteGuestConfirm = () => {
    if (selectedGuestIndex === null || !sharedGuests[selectedGuestIndex]) return;
    if (!deleteReason.trim()) {
      notify('Alasan penghapusan tamu sharing wajib diisi!', false);
      return;
    }

    const deletedGuest = sharedGuests[selectedGuestIndex];
    const updated = sharedGuests.filter((_, idx) => idx !== selectedGuestIndex);
    onUpdateSharedGuests(updated);
    setSelectedGuestIndex(updated.length > 0 ? 0 : null);
    setIsDeleteModalOpen(false);
    setDeleteReason('');
    notify(`Tamu sharing ${deletedGuest.first_name} ${deletedGuest.last_name} telah dihapus. (Alasan: ${deleteReason})`, 'info');
  };

  // Action: PAX CHECK IN WIZARD FINISH
  const handlePaxCheckInFinish = () => {
    if (duplicateValidation) {
      notify(duplicateValidation, false, 'Validasi Duplikasi Tamu');
      return;
    }
    if (!formFirstName.trim() && !formLastName.trim()) {
      notify('Nama tamu sharing wajib diisi sebelum Check-In!', false);
      return;
    }

    const folioNum = formGenerateFolio
      ? (formFolioNumber || `FOL-SH-${roomNumber}-${Date.now().toString().slice(-4)}`)
      : '';
    setFormFolioNumber(folioNum);
    setFormStatus('checked_in');

    const updatedGuest = buildCurrentGuestObject('checked_in');
    updatedGuest.generate_folio = formGenerateFolio;
    updatedGuest.folio_number = folioNum;

    if (selectedGuestIndex !== null && sharedGuests[selectedGuestIndex]) {
      const updated = [...sharedGuests];
      updated[selectedGuestIndex] = updatedGuest;
      onUpdateSharedGuests(updated);
    } else {
      const updated = [...sharedGuests, updatedGuest];
      onUpdateSharedGuests(updated);
      setSelectedGuestIndex(updated.length - 1);
    }

    setIsPaxCheckInWizardOpen(false);
    setPaxWizardStep(1);
    notify(
      `Pax Check-In Berhasil! Tamu ${updatedGuest.salutation} ${updatedGuest.first_name} ${updatedGuest.last_name} telah Check-In di Kamar ${roomNumber}.${folioNum ? ` Folio: ${folioNum}` : ''}`,
      'success',
      'Pax Check-In Berhasil'
    );
  };

  // Action: PAX CHECK OUT
  const handlePaxCheckOut = () => {
    if (selectedGuestIndex === null || !sharedGuests[selectedGuestIndex]) {
      notify('Pilih tamu sharing dari daftar terlebih dahulu untuk melakukan Pax Check-Out.', false);
      return;
    }
    const curGuest = sharedGuests[selectedGuestIndex];
    if (curGuest.status === 'checked_out') {
      notify(`Tamu ${curGuest.first_name} ${curGuest.last_name} sudah berstatus Checked Out.`, 'info');
      return;
    }

    const updatedGuest: SharedGuest = { ...curGuest, status: 'checked_out' };
    const updated = [...sharedGuests];
    updated[selectedGuestIndex] = updatedGuest;
    onUpdateSharedGuests(updated);
    setFormStatus('checked_out');
    notify(`Pax Check-Out Berhasil! Tamu ${curGuest.first_name} ${curGuest.last_name} telah di-Check Out dari Kamar ${roomNumber}.`, 'success');
  };

  // Print Registration Form for Shared Guest
  const handlePrintRegForm = () => {
    const g = buildCurrentGuestObject();
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      notify('Pop-up terblokir oleh browser. Harap izinkan pop-up untuk mencetak formulir.', false);
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Shared Guest Registration Form - ${g.first_name} ${g.last_name}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; padding: 25px; color: #111; line-height: 1.4; }
          .header { border-bottom: 2px solid #222; padding-bottom: 12px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: flex-end; }
          .title { font-size: 18px; font-weight: bold; text-transform: uppercase; }
          .sub { font-size: 12px; color: #555; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 15px; font-size: 12px; }
          .section { border: 1px solid #ccc; border-radius: 6px; padding: 10px; margin-bottom: 12px; font-size: 12px; }
          .sec-title { font-weight: bold; font-size: 13px; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin-bottom: 8px; color: #2563eb; }
          .row { display: flex; margin-bottom: 4px; }
          .label { width: 140px; font-weight: 600; color: #444; }
          .val { flex: 1; }
          .sig-box { margin-top: 25px; display: flex; justify-content: space-between; text-align: center; font-size: 12px; }
          .sig-line { width: 180px; border-top: 1px solid #333; margin-top: 50px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="title">Shared Guest Registration Card</div>
            <div class="sub">Hotel Hospitality Management System &bull; Room Sharing Record</div>
          </div>
          <div style="text-align: right; font-size: 12px;">
            <strong>Room: ${roomNumber} (${roomTypeName})</strong><br>
            <span>Date: ${new Date().toLocaleDateString('id-ID')}</span>
          </div>
        </div>

        <div class="section">
          <div class="sec-title">Main Guest & Room Sharing Summary</div>
          <div class="row"><div class="label">Main Guest Name:</div><div class="val"><strong>${mainGuest.full_name || 'Main Guest'}</strong></div></div>
          <div class="row"><div class="label">Main Contact:</div><div class="val">${mainGuest.phone || '-'} &bull; ${mainGuest.email || '-'}</div></div>
          <div class="row"><div class="label">Room Number:</div><div class="val"><strong>${roomNumber}</strong> (${roomTypeName})</div></div>
        </div>

        <div class="section">
          <div class="sec-title">Shared Guest Personal Information</div>
          <div class="grid">
            <div>
              <div class="row"><div class="label">Full Name:</div><div class="val"><strong>${g.salutation} ${g.first_name} ${g.last_name}</strong></div></div>
              <div class="row"><div class="label">Folio Number:</div><div class="val"><strong>${g.folio_number || '(Shared with Main Folio)'}</strong></div></div>
            </div>
            <div>
              <div class="row"><div class="label">Pax Status:</div><div class="val"><span style="text-transform: uppercase; font-weight: bold;">${g.status}</span></div></div>
            </div>
          </div>
        </div>

        <div class="section">
          <div class="sec-title">Stay & Transport Information</div>
          <div class="grid">
            <div>
              <div class="row"><div class="label">Arrival Date/Time:</div><div class="val">${g.stay_arrival_date} ${g.stay_arrival_time}</div></div>
              <div class="row"><div class="label">Departure Date/Time:</div><div class="val">${g.stay_departure_date} ${g.stay_departure_time}</div></div>
              <div class="row"><div class="label">Total Duration:</div><div class="val">${g.nights} night(s) &bull; Adults: ${g.adults}, Children: ${g.children}</div></div>
            </div>
            <div>
              <div class="row"><div class="label">Arrival Transport:</div><div class="val">${g.arrival_mode || '-'} ${g.arrival_no || ''} (${g.arrival_name || '-'})</div></div>
              <div class="row"><div class="label">Departure Transport:</div><div class="val">${g.departure_mode || '-'} ${g.departure_no || ''}</div></div>
              <div class="row"><div class="label">Vehicle Plate:</div><div class="val">${g.vehicle_lic_plate || '-'} (${g.vehicle_company || ''} ${g.vehicle_model || ''})</div></div>
            </div>
          </div>
        </div>

        <div class="sig-box">
          <div>
            <div>Guest Signature</div>
            <div class="sig-line">(${g.first_name} ${g.last_name})</div>
          </div>
          <div>
            <div>Front Desk Receptionist</div>
            <div class="sig-line">(Duty Officer)</div>
          </div>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
  };

  // Filtered guest database list for lookup
  const filteredGuestDb = useMemo(() => {
    if (!guestDbFilter.trim()) return guestDatabaseList.slice(0, 50);
    const q = guestDbFilter.toLowerCase().trim();
    return guestDatabaseList.filter(g =>
      (g.first_name && g.first_name.toLowerCase().includes(q)) ||
      (g.last_name && g.last_name.toLowerCase().includes(q)) ||
      (g.full_name && g.full_name.toLowerCase().includes(q)) ||
      (g.phone && g.phone.includes(q)) ||
      (g.identity_number && g.identity_number.includes(q))
    ).slice(0, 50);
  }, [guestDatabaseList, guestDbFilter]);

  // Select guest from database modal
  const handleSelectGuestFromDb = (guest: any) => {
    if (
      (mainGuest.id && guest.id === mainGuest.id) ||
      (mainGuest.identity_number && guest.identity_number && mainGuest.identity_number !== '-' && guest.identity_number === mainGuest.identity_number)
    ) {
      notify('Tamu ini sudah menjadi Tamu Utama di tab General Information. Tamu sharing harus orang yang berbeda!', false, 'Peringatan Duplikasi');
      return;
    }

    setFormSelectedGuestDbId(guest.id);
    setFormSalutation(guest.salutation || 'Bpk.');
    setFormFirstName(guest.first_name || '');
    setFormLastName(guest.last_name || '');
    setFormPhone(guest.phone && guest.phone !== '-' ? guest.phone : '');
    setFormEmail(guest.email && guest.email !== '-' ? guest.email : '');
    setFormIdType(guest.identity_type || guest.identity_type_code || 'KTP');
    setFormIdNumber(guest.identity_number && guest.identity_number !== '-' ? guest.identity_number : '');
    setFormVipTier(guest.vip_tier || 'REGULAR');
    if (guest.address) setFormAddress(guest.address);
    if (guest.city) setFormCity(guest.city);
    if (guest.country) setFormCountry(guest.country);

    setIsGuestDbSearchOpen(false);
    notify(`Data tamu ${guest.first_name} ${guest.last_name} berhasil dimuat dari database!`, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: '100%', gap: 5, position: 'relative' }}>
      {/* ─────────────────────────────────────────────────────────────
          COMPACT 3-COLUMN MAIN LAYOUT (ZERO OVERFLOW / NO SCROLL)
          ───────────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.02fr 1.05fr 0.93fr', gap: 5, alignItems: 'stretch', flex: 1, minHeight: 0 }}>
        
        {/* ══════════════════════════════════════════════════════════════
            KOLOM 1: GUEST INFORMATION & VISA INFORMATION
            ══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, height: '100%' }}>
          
          {/* 1.1 GUEST INFORMATION CARD (COMPACT - NO PHONE, EMAIL, ID, ADDRESS) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            {/* Header: Title + Copy Address Checkbox */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
                <User size={12} color="var(--brand)" />
                <span>Guest Information</span>
                {formSelectedGuestDbId && (
                  <span className="chip chip-success" style={{ fontSize: 8.5, padding: '0 4px', lineHeight: '13px' }}>
                    DB Linked
                  </span>
                )}
              </div>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  fontSize: 9.5,
                  fontWeight: 600,
                  color: 'var(--brand)',
                  cursor: 'pointer'
                }}
                title="Centang untuk menyalin alamat dan profil dari Tamu Utama (General Information)"
              >
                <input
                  type="checkbox"
                  checked={copyAddressChecked}
                  onChange={e => handleCopyAddressToggle(e.target.checked)}
                  style={{ cursor: 'pointer', width: 11, height: 11 }}
                />
                <span>Copy Address</span>
              </label>
            </div>

            {/* DUPLICATE WARNING ALERT */}
            {duplicateValidation && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid #ef4444',
                  borderRadius: 3,
                  padding: '2px 5px',
                  fontSize: 9,
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <AlertTriangle size={11} style={{ flexShrink: 0 }} />
                <span>{duplicateValidation}</span>
              </div>
            )}

            {/* Row 1: Salutation + First Name */}
            <div style={{ display: 'grid', gridTemplateColumns: '62px 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Salutation</label>
                <select
                  className="erp-select"
                  value={formSalutation}
                  onChange={e => setFormSalutation(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                >
                  <option value="Bpk.">Bpk.</option>
                  <option value="Ibu">Ibu</option>
                  <option value="Sdr.">Sdr.</option>
                  <option value="Sdri.">Sdri.</option>
                  <option value="Mr.">Mr.</option>
                  <option value="Mrs.">Mrs.</option>
                  <option value="Ms.">Ms.</option>
                  <option value="Dr.">Dr.</option>
                  <option value="Prof.">Prof.</option>
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>First Name *</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Nama Depan..."
                  value={formFirstName}
                  onChange={e => setFormFirstName(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 5px' }}
                  required
                />
              </div>
            </div>

            {/* Row 2: Last Name + Search DB + Add New */}
            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Last Name *</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Nama Belakang..."
                  value={formLastName}
                  onChange={e => setFormLastName(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 5px', flex: 1, minWidth: 0 }}
                  required
                />
                <button
                  type="button"
                  className="erp-btn"
                  style={{
                    height: 21,
                    width: 21,
                    minWidth: 21,
                    padding: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 3,
                    background: 'var(--surface-hover)',
                    color: 'var(--brand)',
                    border: '1px solid var(--border)',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                  onClick={() => {
                    setGuestDbFilter(formLastName || formFirstName || '');
                    setIsGuestDbSearchOpen(true);
                  }}
                  title="Cari Tamu dari Master Database Tamu Hotel"
                >
                  <Search size={11} />
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  style={{
                    height: 21,
                    width: 21,
                    minWidth: 21,
                    padding: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 3,
                    background: 'var(--brand)',
                    color: '#fff',
                    border: 'none',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                  onClick={resetForm}
                  title="Form Tamu Sharing Baru (+)"
                >
                  <Plus size={11} />
                </button>
              </div>
            </div>

            {/* Row 3: Relationship & RFID Keycard */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Relationship</label>
                <select
                  className="erp-select"
                  value={formRelationship}
                  onChange={e => setFormRelationship(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                >
                  <option value="Keluarga">Keluarga (Family)</option>
                  <option value="Suami / Istri">Suami / Istri (Spouse)</option>
                  <option value="Anak">Anak (Child)</option>
                  <option value="Rekan Kerja">Rekan Kerja (Colleague)</option>
                  <option value="Teman">Teman (Friend)</option>
                  <option value="Driver / Crew">Driver / Crew</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Kartu RFID Akses</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Scan/No. RFID..."
                  value={formRfidKeycard}
                  onChange={e => setFormRfidKeycard(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>

            {/* Row 4: Breakfast & Separate Folio Options */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1px 2px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9.5, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formBreakfastIncluded}
                  onChange={e => setFormBreakfastIncluded(e.target.checked)}
                  style={{ cursor: 'pointer', width: 11, height: 11 }}
                />
                <span style={{ fontWeight: 600 }}>Termasuk Sarapan</span>
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9.5, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={formGenerateFolio}
                  onChange={e => setFormGenerateFolio(e.target.checked)}
                  style={{ cursor: 'pointer', width: 11, height: 11 }}
                />
                <span style={{ fontWeight: 600 }}>Pisah Tagihan (Folio)</span>
              </label>
            </div>

            {/* Row 5: Photo Section (Ultra-compact inline row) */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: 2, marginTop: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
                <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-sub)', whiteSpace: 'nowrap' }}>
                  Photos ({formPictures.length}):
                </span>
                {formPictures.length > 0 && (
                  <div style={{ display: 'flex', gap: 3, alignItems: 'center', overflowX: 'auto' }}>
                    {formPictures.map((picUrl, idx) => (
                      <div
                        key={idx}
                        style={{
                          position: 'relative',
                          width: 20,
                          height: 20,
                          borderRadius: 3,
                          overflow: 'hidden',
                          border: '1px solid var(--border)',
                          flexShrink: 0,
                          cursor: 'pointer'
                        }}
                        onClick={() => setLightboxImageUrl(picUrl)}
                      >
                        <img src={picUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button
                          type="button"
                          style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            background: 'rgba(220, 38, 38, 0.9)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 1,
                            width: 9,
                            height: 9,
                            padding: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePicture(idx);
                          }}
                          title="Hapus foto"
                        >
                          <X size={7} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePictureUpload}
                />
                <button
                  type="button"
                  className="erp-btn"
                  style={{
                    height: 18,
                    padding: '0 5px',
                    fontSize: 8.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    background: 'var(--surface-hover)'
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload foto tamu sharing"
                >
                  <Upload size={9} color="var(--brand)" />
                  <span>+ Add</span>
                </button>
              </div>
            </div>
          </div>

          {/* 1.2 VISA INFORMATION CARD (COMPACT 3-ROW GRID) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
                <Shield size={12} color="var(--brand)" />
                <span>Visa Information (C-Form)</span>
              </div>
              <button
                type="button"
                className="erp-btn"
                style={{
                  height: 18,
                  padding: '0 5px',
                  fontSize: 8.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  background: 'rgba(37, 99, 235, 0.08)',
                  color: 'var(--brand)',
                  borderColor: 'rgba(37, 99, 235, 0.25)'
                }}
                onClick={() => setIsVisaFormModalOpen(true)}
              >
                <FileText size={9} />
                <span>C-Form</span>
              </button>
            </div>

            {/* Row 1: Serial No & Visa No */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Serial No</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Ser-001..."
                  value={formVisaSerialNo}
                  onChange={e => setFormVisaSerialNo(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Visa No</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="VSA-..."
                  value={formVisaNo}
                  onChange={e => setFormVisaNo(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>

            {/* Row 2: Visa Date & Arrived From */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 3 }}>
              <div className="erp-field">
                <label style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 9, marginBottom: 1, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formVisaDateEnabled}
                    onChange={e => setFormVisaDateEnabled(e.target.checked)}
                    style={{ width: 10, height: 10 }}
                  />
                  <span>Visa Date</span>
                </label>
                <input
                  type="date"
                  className="erp-input"
                  disabled={!formVisaDateEnabled}
                  value={formVisaDate}
                  onChange={e => setFormVisaDate(e.target.value)}
                  style={{
                    height: 21,
                    fontSize: 9.5,
                    padding: '1px 3px',
                    background: !formVisaDateEnabled ? 'var(--surface-hover)' : undefined,
                    opacity: !formVisaDateEnabled ? 0.6 : 1
                  }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Arrived From</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Asal kota/negara..."
                  value={formArrivedFrom}
                  onChange={e => setFormArrivedFrom(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>

            {/* Row 3: Date Arr. Country & Time Arr. */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 75px', gap: 3 }}>
              <div className="erp-field">
                <label style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 9, marginBottom: 1, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formDateArrCountryEnabled}
                    onChange={e => setFormDateArrCountryEnabled(e.target.checked)}
                    style={{ width: 10, height: 10 }}
                  />
                  <span>Date Arr. Country</span>
                </label>
                <input
                  type="date"
                  className="erp-input"
                  disabled={!formDateArrCountryEnabled}
                  value={formDateArrCountry}
                  onChange={e => setFormDateArrCountry(e.target.value)}
                  style={{
                    height: 21,
                    fontSize: 9.5,
                    padding: '1px 3px',
                    background: !formDateArrCountryEnabled ? 'var(--surface-hover)' : undefined,
                    opacity: !formDateArrCountryEnabled ? 0.6 : 1
                  }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Time Arr.</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formTimeArrCountry}
                  onChange={e => setFormTimeArrCountry(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
            </div>

            {/* Row 4: Arr. Transport & Purpose of Visit */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Arr. Transport</label>
                <select
                  className="erp-select"
                  value={formArrivalTransport}
                  onChange={e => setFormArrivalTransport(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  <option value="Flight">Flight</option>
                  <option value="Train">Train</option>
                  <option value="Bus">Bus</option>
                  <option value="Car">Car</option>
                  <option value="Ship">Ship</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Purpose of Visit</label>
                <select
                  className="erp-select"
                  value={formPurposeOfVisit}
                  onChange={e => setFormPurposeOfVisit(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  <option value="Holiday">Holiday</option>
                  <option value="Business">Business</option>
                  <option value="Conference">Conference</option>
                  <option value="Family">Family</option>
                  <option value="Transit">Transit</option>
                  <option value="Official">Official</option>
                </select>
              </div>
            </div>

            {/* Row 5: Going To & Depart. Transport */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Going To</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Tujuan berikutnya..."
                  value={formGoingTo}
                  onChange={e => setFormGoingTo(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Depart. Transport</label>
                <select
                  className="erp-select"
                  value={formDepartTransport}
                  onChange={e => setFormDepartTransport(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  <option value="Flight">Flight</option>
                  <option value="Train">Train</option>
                  <option value="Bus">Bus</option>
                  <option value="Car">Car</option>
                  <option value="Ship">Ship</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            KOLOM 2: ARRIVAL INFORMATION & DEPARTURE INFORMATION
            ══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, height: '100%' }}>
          
          {/* 2.1 ARRIVAL INFORMATION CARD (COMPACT 2-ROW GRID) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
                <Plane size={12} color="var(--brand)" />
                <span>Arrival Information</span>
              </div>
              <span className="chip" style={{ fontSize: 8.5, padding: '0 4px', lineHeight: '13px', fontWeight: 600 }}>
                {getWeekdayName(formArrivalDate)}
              </span>
            </div>

            {/* Row 1: Mode, No., Carrier Name */}
            <div style={{ display: 'grid', gridTemplateColumns: '85px 68px 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Mode</label>
                <select
                  className="erp-select"
                  value={formArrivalMode}
                  onChange={e => setFormArrivalMode(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  <option value="Flight">Flight</option>
                  <option value="Train">Train</option>
                  <option value="Bus">Bus</option>
                  <option value="Car">Car</option>
                  <option value="Cruise">Cruise</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>No.</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="GA-123"
                  value={formArrivalNo}
                  onChange={e => setFormArrivalNo(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Carrier Name</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Garuda..."
                  value={formArrivalName}
                  onChange={e => setFormArrivalName(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>

            {/* Row 2: Station / Airport (disimpan di bawah mode) */}
            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Station / Airport</label>
              <input
                type="text"
                className="erp-input"
                placeholder="Stasiun / Bandara (contoh: CGK, Gambir, dll.)"
                value={formArrivalStation}
                onChange={e => setFormArrivalStation(e.target.value)}
                style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
              />
            </div>

            {/* Row 3: Arrival Date & Time | Pick Up Date & Time */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 58px 1fr 58px', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Arrival Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={formArrivalDate}
                  onChange={e => setFormArrivalDate(e.target.value)}
                  style={{ height: 21, fontSize: 9.5, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Time</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formArrivalTime}
                  onChange={e => setFormArrivalTime(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Pick Up Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={formArrivalPickupDate}
                  onChange={e => setFormArrivalPickupDate(e.target.value)}
                  style={{ height: 21, fontSize: 9.5, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Pick Time</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formArrivalPickupTime}
                  onChange={e => setFormArrivalPickupTime(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
            </div>
          </div>

          {/* 2.2 DEPARTURE INFORMATION CARD (COMPACT 3-ROW GRID) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
                <Plane size={12} style={{ transform: 'rotate(45deg)' }} color="#f59e0b" />
                <span>Departure Information</span>
              </div>
              <span className="chip" style={{ fontSize: 8.5, padding: '0 4px', lineHeight: '13px', fontWeight: 600 }}>
                {getWeekdayName(formDepartureDate)}
              </span>
            </div>

            {/* Row 1: Mode, No., Carrier Name */}
            <div style={{ display: 'grid', gridTemplateColumns: '85px 68px 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Mode</label>
                <select
                  className="erp-select"
                  value={formDepartureMode}
                  onChange={e => setFormDepartureMode(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  <option value="Flight">Flight</option>
                  <option value="Train">Train</option>
                  <option value="Bus">Bus</option>
                  <option value="Car">Car</option>
                  <option value="Cruise">Cruise</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>No.</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="GA-124"
                  value={formDepartureNo}
                  onChange={e => setFormDepartureNo(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Carrier Name</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Garuda..."
                  value={formDepartureName}
                  onChange={e => setFormDepartureName(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>

            {/* Row 2: Station / Airport (disimpan di bawah mode) */}
            <div className="erp-field">
              <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Station / Airport</label>
              <input
                type="text"
                className="erp-input"
                placeholder="Stasiun / Bandara (contoh: CGK, Gambir, dll.)"
                value={formDepartureStation}
                onChange={e => setFormDepartureStation(e.target.value)}
                style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
              />
            </div>

            {/* Row 3: Departure Date & Time | Drop Off Date & Time */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 58px 1fr 58px', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Departure Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={formDepartureDate}
                  onChange={e => setFormDepartureDate(e.target.value)}
                  style={{ height: 21, fontSize: 9.5, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Time</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formDepartureTime}
                  onChange={e => setFormDepartureTime(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Drop Off Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={formDepartureDropoffDate}
                  onChange={e => setFormDepartureDropoffDate(e.target.value)}
                  style={{ height: 21, fontSize: 9.5, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Drop Time</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formDepartureDropoffTime}
                  onChange={e => setFormDepartureDropoffTime(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
            </div>
          </div>

          {/* 2.3 SPECIAL REQUESTS & PREFERENCES CARD */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <Utensils size={12} color="var(--brand)" />
              <span>Diet &amp; Special Notes</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* Baris 1: Preferensi Diet / Alergi */}
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Preferensi Diet / Alergi</label>
                <select
                  className="erp-select"
                  value={formDietaryPref}
                  onChange={e => setFormDietaryPref(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px', width: '100%' }}
                >
                  <option value="None">Tidak Ada Pantangan (Reguler)</option>
                  <option value="Halal Only">Wajib 100% Halal</option>
                  <option value="Vegetarian">Vegetarian (Tanpa Daging)</option>
                  <option value="Vegan">Vegan (Tanpa Hewani)</option>
                  <option value="Gluten Free">Bebas Gluten / Celiac</option>
                  <option value="Nut Allergy">Alergi Kacang-kacangan</option>
                  <option value="Seafood Allergy">Alergi Seafood / Udang</option>
                  <option value="Diabetic">Ramah Diabetes</option>
                </select>
              </div>

              {/* Baris 2: Catatan Khusus di bawah Preferensi Diet */}
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Catatan Khusus / Memo</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Catatan permintaan kamar / alergi tamu..."
                  value={formSpecialNotes}
                  onChange={e => setFormSpecialNotes(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px', width: '100%' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            KOLOM 3: SHARED GUESTS LIST, STAY INFO, & VEHICLE INFO
            ══════════════════════════════════════════════════════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, height: '100%' }}>
          
          {/* 3.1 SHARED GUEST INFORMATION LIST (COMPACT TABLE - FIT HEIGHT) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minHeight: 110 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700 }}>
                <Users size={12} color="var(--brand)" />
                <span>Shared Guests</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span className="chip" style={{ fontSize: 8.5, padding: '0 4px', fontWeight: 700, lineHeight: '13px' }}>
                  {sharedGuests.length} Tamu
                </span>
              </div>
            </div>

            {/* Compact Table (Fit height) */}
            <div style={{ flex: 1, minHeight: 75, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10, textAlign: 'left', flex: sharedGuests.length === 0 ? 1 : 'none' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '2px 4px', fontWeight: 700 }}>Last Name</th>
                    <th style={{ padding: '2px 4px', fontWeight: 700 }}>First Name</th>
                    <th style={{ padding: '2px 4px', fontWeight: 700 }}>Relasi</th>
                    <th style={{ padding: '2px 4px', fontWeight: 700 }}>Status</th>
                    <th style={{ padding: '2px 4px', fontWeight: 700 }}>Folio</th>
                    <th style={{ padding: '2px 4px', fontWeight: 700, textAlign: 'center', width: 20 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {sharedGuests.length > 0 ? (
                    sharedGuests.map((sg, idx) => {
                      const isSelected = selectedGuestIndex === idx;
                      return (
                        <tr
                          key={sg.id || idx}
                          onClick={() => {
                            setSelectedGuestIndex(idx);
                            loadGuestIntoForm(sg);
                          }}
                          style={{
                            cursor: 'pointer',
                            background: isSelected ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                            borderBottom: '1px solid var(--border)',
                            fontWeight: isSelected ? 700 : 400
                          }}
                        >
                          <td style={{ padding: '2px 4px', color: isSelected ? 'var(--brand)' : 'inherit' }}>
                            {sg.last_name || '-'}
                          </td>
                          <td style={{ padding: '2px 4px' }}>{sg.first_name || '-'}</td>
                          <td style={{ padding: '2px 4px', fontSize: 9, color: 'var(--text-sub)' }}>
                            {sg.relationship || 'Keluarga'}
                          </td>
                          <td style={{ padding: '2px 4px' }}>
                            {sg.status === 'checked_in' ? (
                              <span className="chip chip-success" style={{ fontSize: 8, padding: '0 3px', lineHeight: '11px' }}>In</span>
                            ) : sg.status === 'checked_out' ? (
                              <span className="chip" style={{ fontSize: 8, padding: '0 3px', opacity: 0.6, lineHeight: '11px' }}>Out</span>
                            ) : (
                              <span className="chip chip-info" style={{ fontSize: 8, padding: '0 3px', lineHeight: '11px' }}>Rsv</span>
                            )}
                          </td>
                          <td style={{ padding: '2px 4px', fontSize: 9, color: 'var(--text-sub)' }}>
                            {sg.folio_number ? sg.folio_number.slice(-6) : '-'}
                          </td>
                          <td style={{ padding: '2px 3px', textAlign: 'center' }}>
                            <button
                              type="button"
                              style={{
                                background: 'none',
                                border: 'none',
                                color: '#ef4444',
                                cursor: 'pointer',
                                padding: 0,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedGuestIndex(idx);
                                setIsDeleteModalOpen(true);
                              }}
                              title="Hapus tamu sharing ini"
                            >
                              <Trash2 size={10} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr style={{ height: '100%' }}>
                      <td colSpan={6} style={{ padding: '10px 4px', textAlign: 'center', color: 'var(--text-sub)', fontStyle: 'italic', fontSize: 9.5, verticalAlign: 'middle' }}>
                        Belum ada tamu sharing.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3.2 STAY INFORMATION CARD (COMPACT 2-ROW GRID) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <Clock size={12} color="var(--brand)" />
              <span>Stay Information</span>
            </div>

            {/* Row 1: Check In (Date & Time) | Check Out (Date & Time) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 58px 1fr 58px', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Arrival Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={formStayArrivalDate}
                  onChange={e => setFormStayArrivalDate(e.target.value)}
                  style={{ height: 21, fontSize: 9.5, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Arr Time</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formStayArrivalTime}
                  onChange={e => setFormStayArrivalTime(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Departure Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={formStayDepartureDate}
                  onChange={e => setFormStayDepartureDate(e.target.value)}
                  style={{ height: 21, fontSize: 9.5, padding: '1px 3px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Dep Time</label>
                <input
                  type="time"
                  className="erp-input"
                  value={formStayDepartureTime}
                  onChange={e => setFormStayDepartureTime(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 3px' }}
                />
              </div>
            </div>

            {/* Row 2: Duration: Nights, Adults, Children */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Nights</label>
                <input
                  type="number"
                  min={1}
                  className="erp-input"
                  value={formNights}
                  onChange={e => setFormNights(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Adults</label>
                <input
                  type="number"
                  min={1}
                  className="erp-input"
                  value={formAdults}
                  onChange={e => setFormAdults(Math.max(1, parseInt(e.target.value) || 1))}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Children</label>
                <input
                  type="number"
                  min={0}
                  className="erp-input"
                  value={formChildren}
                  onChange={e => setFormChildren(Math.max(0, parseInt(e.target.value) || 0))}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>
          </div>

          {/* 3.3 VEHICLE INFORMATION CARD (COMPACT 2-ROW GRID) */}
          <div className="erp-card" style={{ padding: '5px 7px', display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, borderBottom: '1px solid var(--border)', paddingBottom: 2 }}>
              <Car size={12} color="var(--brand)" />
              <span>Vehicle Information</span>
            </div>

            {/* Row 1: Company, Model, Color */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Company (Make)</label>
                <select
                  className="erp-select"
                  value={formVehicleCompany}
                  onChange={e => setFormVehicleCompany(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  <option value="--N/A--">--N/A--</option>
                  <option value="Toyota">Toyota</option>
                  <option value="Honda">Honda</option>
                  <option value="Daihatsu">Daihatsu</option>
                  <option value="Mitsubishi">Mitsubishi</option>
                  <option value="Suzuki">Suzuki</option>
                  <option value="Hyundai">Hyundai</option>
                  <option value="Wuling">Wuling</option>
                  <option value="Mercedes-Benz">Mercedes-Benz</option>
                  <option value="BMW">BMW</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Model</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Avanza, dll."
                  value={formVehicleModel === '--N/A--' ? '' : formVehicleModel}
                  onChange={e => setFormVehicleModel(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Color</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="Hitam..."
                  value={formVehicleColor}
                  onChange={e => setFormVehicleColor(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>

            {/* Row 2: Lic. Plate, Year, State / Prov */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 62px 1fr', gap: 3 }}>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Lic. Plate</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="B 1234 XYZ"
                  value={formVehicleLicPlate}
                  onChange={e => setFormVehicleLicPlate(e.target.value.toUpperCase())}
                  style={{ height: 21, fontSize: 10, fontWeight: 700, padding: '1px 4px' }}
                />
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>Year</label>
                <select
                  className="erp-select"
                  value={formVehicleYear}
                  onChange={e => setFormVehicleYear(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 2px' }}
                >
                  {['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019'].map(yr => (
                    <option key={yr} value={yr}>{yr}</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label" style={{ fontSize: 9, marginBottom: 1 }}>State / Prov.</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="DKI Jakarta"
                  value={formVehicleState}
                  onChange={e => setFormVehicleState(e.target.value)}
                  style={{ height: 21, fontSize: 10, padding: '1px 4px' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          BOTTOM ACTION TOOLBAR - STICKY AT BOTTOM
          ───────────────────────────────────────────────────────────── */}
      <div
        style={{
          position: 'sticky',
          bottom: 0,
          zIndex: 35,
          padding: '6px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 6,
          boxShadow: 'none',
          marginTop: 'auto',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}
      >
        {/* Left Side: Pax Check In & Pax Check Out */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="erp-btn"
            style={{
              background: isReservationMode ? 'var(--surface-hover)' : '#10b981',
              color: isReservationMode ? 'var(--text-muted)' : '#ffffff',
              border: isReservationMode ? '1px solid var(--border)' : 'none',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 12px',
              fontSize: 11,
              height: 25,
              borderRadius: 4,
              cursor: isReservationMode ? 'not-allowed' : 'pointer',
              opacity: isReservationMode ? 0.6 : 1
            }}
            onClick={() => {
              if (isReservationMode) return;
              if (duplicateValidation) {
                notify(duplicateValidation, false, 'Peringatan Duplikasi Tamu');
                return;
              }
              if (!formFirstName.trim() && !formLastName.trim()) {
                notify('Isi nama tamu sharing terlebih dahulu sebelum menjalankan Pax Check In!', false);
                return;
              }
              setPaxWizardStep(1);
              setIsPaxCheckInWizardOpen(true);
            }}
            disabled={readOnly || isReservationMode || Boolean(duplicateValidation)}
            title={isReservationMode ? "Pax Check In tidak aktif dalam Reservation Wizard (akan aktif setelah Check In resmi)" : "Buka Pax Check In Wizard untuk mendaftarkan tamu sharing ke kamar"}
          >
            <ArrowRight size={13} />
            <span>Pax Check In</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{
              background: isReservationMode ? 'var(--surface-hover)' : 'rgba(239, 68, 68, 0.1)',
              color: isReservationMode ? 'var(--text-muted)' : '#ef4444',
              borderColor: isReservationMode ? 'var(--border)' : 'rgba(239, 68, 68, 0.3)',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 10px',
              fontSize: 11,
              height: 25,
              borderRadius: 4,
              cursor: isReservationMode ? 'not-allowed' : 'pointer',
              opacity: isReservationMode ? 0.6 : 1
            }}
            onClick={() => {
              if (isReservationMode) return;
              handlePaxCheckOut();
            }}
            disabled={readOnly || isReservationMode || selectedGuestIndex === null || sharedGuests[selectedGuestIndex]?.status !== 'checked_in'}
            title={isReservationMode ? "Pax Check Out tidak aktif dalam Reservation Wizard (akan aktif setelah Check In resmi)" : "Check-Out tamu sharing yang terpilih"}
          >
            <ArrowLeft size={13} />
            <span>Pax Check Out</span>
          </button>
        </div>

        {/* Right Side: Print Reg Form, Visa Form, New, Save, Update, Delete */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <button
            type="button"
            className="erp-btn"
            style={{ fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', height: 25 }}
            onClick={handlePrintRegForm}
            title="Cetak Formulir Registrasi Tamu Sharing"
          >
            <Printer size={11} />
            <span>Print Reg. Form</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{ fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', height: 25 }}
            onClick={() => setIsVisaFormModalOpen(true)}
            title="Lihat / Cetak Formulir C Kepolisian"
          >
            <FileText size={11} color="var(--brand)" />
            <span>Visa Form</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{ fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', height: 25 }}
            onClick={resetForm}
            title="Kosongkan form untuk menambah tamu sharing baru"
          >
            <Plus size={11} />
            <span>New</span>
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            style={{ fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 10px', height: 25 }}
            onClick={handleSaveGuest}
            disabled={readOnly || Boolean(duplicateValidation)}
            title="Simpan sebagai tamu sharing baru di kamar ini"
          >
            <Check size={12} />
            <span>Save</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{
              fontSize: 10.5,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              height: 25,
              background: 'var(--surface-hover)',
              color: 'var(--brand)',
              fontWeight: 600
            }}
            onClick={handleUpdateGuest}
            disabled={readOnly || selectedGuestIndex === null || Boolean(duplicateValidation)}
            title="Update data tamu sharing yang sedang dipilih"
          >
            <RefreshCw size={11} />
            <span>Update</span>
          </button>

          <button
            type="button"
            className="erp-btn"
            style={{
              fontSize: 10.5,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              height: 25,
              background: 'rgba(239, 68, 68, 0.08)',
              color: '#dc2626',
              borderColor: 'rgba(239, 68, 68, 0.25)'
            }}
            onClick={() => {
              if (selectedGuestIndex === null || !sharedGuests[selectedGuestIndex]) {
                notify('Pilih tamu sharing dari tabel untuk dihapus.', false);
                return;
              }
              setDeleteReason('');
              setIsDeleteModalOpen(true);
            }}
            disabled={readOnly || selectedGuestIndex === null}
            title="Hapus data tamu sharing"
          >
            <Trash2 size={11} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: GUEST DATABASE SEARCH (DIRECT SEARCH)
          ───────────────────────────────────────────────────────────── */}
      {isGuestDbSearchOpen && (
        <div className="erp-overlay" style={{ zIndex: 115000 }} onClick={() => setIsGuestDbSearchOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 620, width: '92%', borderRadius: 10 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700 }}>
                <Search size={15} color="var(--brand)" />
                <span>Cari Tamu dari Master Database Tamu</span>
              </div>
              <button
                type="button"
                className="erp-btn"
                style={{ padding: 4, border: 'none', background: 'transparent' }}
                onClick={() => setIsGuestDbSearchOpen(false)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search size={13} style={{ position: 'absolute', left: 8, top: 8, color: 'var(--text-sub)' }} />
                  <input
                    type="text"
                    className="erp-input"
                    placeholder="Ketik inisial Last Name, First Name, NIK, atau No. HP..."
                    value={guestDbFilter}
                    onChange={e => setGuestDbFilter(e.target.value)}
                    style={{ paddingLeft: 26, height: 28, fontSize: 11.5 }}
                    autoFocus
                  />
                </div>
                {guestDbFilter && (
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => setGuestDbFilter('')}
                    style={{ fontSize: 10.5, height: 28 }}
                  >
                    Clear
                  </button>
                )}
              </div>

              <div style={{ maxHeight: 280, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 5 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11, textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '5px 7px' }}>Nama Lengkap</th>
                      <th style={{ padding: '5px 7px' }}>No. HP / WA</th>
                      <th style={{ padding: '5px 7px' }}>Identitas</th>
                      <th style={{ padding: '5px 7px', textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGuestDb.length > 0 ? (
                      filteredGuestDb.map((g: any) => {
                        const isMain = (mainGuest.id && g.id === mainGuest.id) ||
                          (mainGuest.identity_number && g.identity_number && mainGuest.identity_number !== '-' && g.identity_number === mainGuest.identity_number);
                        return (
                          <tr
                            key={g.id}
                            onDoubleClick={() => !isMain && handleSelectGuestFromDb(g)}
                            style={{
                              borderBottom: '1px solid var(--border)',
                              cursor: isMain ? 'not-allowed' : 'pointer',
                              background: isMain ? 'rgba(239, 68, 68, 0.05)' : undefined,
                              opacity: isMain ? 0.6 : 1
                            }}
                            className="erp-table-row"
                          >
                            <td style={{ padding: '5px 7px' }}>
                              <div style={{ fontWeight: 600 }}>
                                {g.salutation} {g.first_name} {g.last_name}
                              </div>
                              {isMain && (
                                <span style={{ fontSize: 9.5, color: '#dc2626', fontWeight: 600 }}>
                                  (Tamu Utama)
                                </span>
                              )}
                            </td>
                            <td style={{ padding: '5px 7px' }}>{g.phone || '-'}</td>
                            <td style={{ padding: '5px 7px' }}>{g.identity_type || 'KTP'}: {g.identity_number || '-'}</td>
                            <td style={{ padding: '5px 7px', textAlign: 'center' }}>
                              <button
                                type="button"
                                className="erp-btn erp-btn-primary"
                                style={{ height: 22, fontSize: 10, padding: '0 7px' }}
                                disabled={isMain}
                                onClick={() => handleSelectGuestFromDb(g)}
                              >
                                {isMain ? 'Tamu Utama' : 'Pilih'}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} style={{ padding: 16, textAlign: 'center', color: 'var(--text-sub)' }}>
                          Tidak ada profil tamu yang cocok.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-sub)', fontStyle: 'italic' }}>
                * Tips: Double-click pada baris tamu untuk langsung memilih dan mengisi data tamu sharing secara instan.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: PAX CHECK IN WIZARD
          ───────────────────────────────────────────────────────────── */}
      {isPaxCheckInWizardOpen && (
        <div className="erp-overlay" style={{ zIndex: 116000 }} onClick={() => setIsPaxCheckInWizardOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 500, width: '92%', borderRadius: 10, padding: 0, overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Wizard Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#fff',
                padding: '12px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ArrowRight size={16} />
                  <span>Pax Check In Wizard</span>
                </div>
                <div style={{ fontSize: 10.5, opacity: 0.9, marginTop: 1 }}>
                  Kamar: <strong>{roomNumber}</strong> &bull; Tipe: <strong>{roomTypeName}</strong> &bull; Step {paxWizardStep} of 2
                </div>
              </div>
              <button
                type="button"
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 4 }}
                onClick={() => setIsPaxCheckInWizardOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Wizard Body */}
            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {paxWizardStep === 1 ? (
                <>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                    Pilih periode tanggal kedatangan dan kepulangan tamu sharing ini. Anda juga dapat memilih apakah tamu ini memiliki folio terpisah (Generate Folio).
                  </div>

                  <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Arrival Date *</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={formStayArrivalDate}
                          onChange={e => setFormStayArrivalDate(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Arrival Time</label>
                        <input
                          type="time"
                          className="erp-input"
                          value={formStayArrivalTime}
                          onChange={e => setFormStayArrivalTime(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Departure Date *</label>
                        <input
                          type="date"
                          className="erp-input"
                          value={formStayDepartureDate}
                          onChange={e => setFormStayDepartureDate(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Departure Time</label>
                        <input
                          type="time"
                          className="erp-input"
                          value={formStayDepartureTime}
                          onChange={e => setFormStayDepartureTime(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                        />
                      </div>
                    </div>

                    {/* Generate Folio Option */}
                    <div
                      style={{
                        padding: '8px 10px',
                        background: 'rgba(37, 99, 235, 0.06)',
                        border: '1px solid rgba(37, 99, 235, 0.2)',
                        borderRadius: 5,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 700, fontSize: 11, color: 'var(--brand)' }}>
                        <input
                          type="checkbox"
                          checked={formGenerateFolio}
                          onChange={e => {
                            setFormGenerateFolio(e.target.checked);
                            if (e.target.checked && !formFolioNumber) {
                              setFormFolioNumber(`FOL-SH-${roomNumber}-${Date.now().toString().slice(-4)}`);
                            }
                          }}
                        />
                        <span>Generate Folio Terpisah (Separate Folio)</span>
                      </label>
                      <div style={{ fontSize: 10, color: 'var(--text-sub)', paddingLeft: 18 }}>
                        Sistem akan menerbitkan folio tagihan khusus terpisah untuk tamu sharing ini.
                      </div>
                      {formGenerateFolio && (
                        <div style={{ paddingLeft: 18, marginTop: 2 }}>
                          <span className="chip chip-info" style={{ fontSize: 9.5 }}>
                            Folio: <strong>{formFolioNumber || `FOL-SH-${roomNumber}-AUTO`}</strong>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>
                    Verifikasi nama tamu sharing sebelum menyelesaikan proses Check-In:
                  </div>

                  <div className="erp-card" style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr 1.2fr', gap: 6 }}>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Salutation</label>
                        <select
                          className="erp-select"
                          value={formSalutation}
                          onChange={e => setFormSalutation(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                        >
                          <option value="Bpk.">Bpk.</option>
                          <option value="Ibu">Ibu</option>
                          <option value="Mr.">Mr.</option>
                          <option value="Mrs.">Mrs.</option>
                          <option value="Ms.">Ms.</option>
                        </select>
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>First Name *</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={formFirstName}
                          onChange={e => setFormFirstName(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                          required
                        />
                      </div>
                      <div className="erp-field">
                        <label className="erp-label" style={{ fontSize: 10 }}>Last Name *</label>
                        <input
                          type="text"
                          className="erp-input"
                          value={formLastName}
                          onChange={e => setFormLastName(e.target.value)}
                          style={{ height: 24, fontSize: 11 }}
                          required
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Wizard Footer */}
            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <button
                type="button"
                className="erp-btn"
                style={{ fontSize: 11 }}
                onClick={() => {
                  if (paxWizardStep === 1) {
                    setIsPaxCheckInWizardOpen(false);
                  } else {
                    setPaxWizardStep(1);
                  }
                }}
              >
                {paxWizardStep === 1 ? 'Batal' : 'Kembali'}
              </button>

              {paxWizardStep === 1 ? (
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={() => setPaxWizardStep(2)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11 }}
                >
                  <span>Next &bull; Personal Details</span>
                  <ArrowRight size={13} />
                </button>
              ) : (
                <button
                  type="button"
                  className="erp-btn"
                  style={{ background: '#10b981', color: '#fff', border: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11 }}
                  onClick={handlePaxCheckInFinish}
                >
                  <CheckCircle2 size={14} />
                  <span>Finish &amp; Check In</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: VISA FORM / POLICE RECORD C-FORM PREVIEW & PRINT
          ───────────────────────────────────────────────────────────── */}
      {isVisaFormModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 117000 }} onClick={() => setIsVisaFormModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 640, width: '92%', borderRadius: 10 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
                <Shield size={15} color="var(--brand)" />
                <span>Formulir C Kepolisian (Police Record / Visa Form)</span>
              </div>
              <button
                type="button"
                className="erp-btn"
                style={{ padding: 4, border: 'none', background: 'transparent' }}
                onClick={() => setIsVisaFormModalOpen(false)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ padding: '12px 16px', maxHeight: 420, overflowY: 'auto' }}>
              <div
                data-paper
                data-keep-color
                style={{
                  border: '2px solid #333',
                  padding: 14,
                  borderRadius: 5,
                  background: '#fff',
                  color: '#111',
                  fontFamily: 'monospace, sans-serif'
                }}
              >
                <div style={{ textAlign: 'center', borderBottom: '1px solid #333', paddingBottom: 8, marginBottom: 10 }}>
                  <div style={{ fontSize: 13, fontWeight: 'bold' }}>KEPOLISIAN NEGARA REPUBLIK INDONESIA</div>
                  <div style={{ fontSize: 11.5, fontWeight: 'bold' }}>SURAT PEMBERITAHUAN MENGINAP / FORMULIR C</div>
                  <div style={{ fontSize: 9.5, color: '#555' }}>(LAPORAN DATA TAMU &amp; VISA RECORD ORANG ASING / DOMESTIK)</div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 10.5, marginBottom: 8 }}>
                  <div><strong>Serial No:</strong> {formVisaSerialNo || '-'}</div>
                  <div><strong>Visa No:</strong> {formVisaNo || '-'}</div>
                  <div><strong>Visa Date:</strong> {formVisaDateEnabled ? formVisaDate : '-'}</div>
                  <div><strong>Kamar / Room:</strong> {roomNumber} ({roomTypeName})</div>
                </div>

                <div style={{ borderTop: '1px dashed #666', paddingTop: 6, marginBottom: 6, fontSize: 10.5 }}>
                  <div><strong>Nama Tamu Sharing:</strong> {formSalutation} {formFirstName} {formLastName}</div>
                  <div><strong>Nomor Identitas:</strong> {formIdNumber || '-'}</div>
                  <div><strong>Alamat Asal:</strong> {formAddress || '-'}, {formCity || '-'}, {formCountry || '-'}</div>
                </div>

                <div style={{ borderTop: '1px dashed #666', paddingTop: 6, marginBottom: 6, fontSize: 10.5 }}>
                  <div><strong>Tiba Dari (Arrived From):</strong> {formArrivedFrom || '-'} via {formArrivalTransport}</div>
                  <div><strong>Tgl Masuk RI:</strong> {formDateArrCountryEnabled ? `${formDateArrCountry} ${formTimeArrCountry}` : '-'}</div>
                  <div><strong>Tujuan Kunjungan:</strong> {formPurposeOfVisit}</div>
                  <div><strong>Tujuan Berikutnya:</strong> {formGoingTo || '-'} via {formDepartTransport}</div>
                </div>

                <div style={{ borderTop: '1px dashed #666', paddingTop: 6, fontSize: 10.5, display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <div>Tgl Tiba: {formStayArrivalDate} {formStayArrivalTime}</div>
                    <div>Tgl Berangkat: {formStayDepartureDate} {formStayDepartureTime}</div>
                  </div>
                  <div style={{ textAlign: 'center', width: 130 }}>
                    <div style={{ marginTop: 20, borderTop: '1px solid #111' }}>Tanda Tangan Tamu</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 14px' }}>
              <button
                type="button"
                className="erp-btn"
                style={{ fontSize: 11 }}
                onClick={() => {
                  const dataObj = buildCurrentGuestObject();
                  const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `C-Form-${formLastName || 'guest'}-${Date.now()}.json`;
                  a.click();
                  notify('Data Visa Form berhasil diekspor (JSON)', 'success');
                }}
              >
                <Download size={12} />
                <span>Export Data</span>
              </button>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="erp-btn"
                  style={{ fontSize: 11 }}
                  onClick={() => setIsVisaFormModalOpen(false)}
                >
                  Tutup
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  style={{ fontSize: 11 }}
                  onClick={() => {
                    handlePrintRegForm();
                    setIsVisaFormModalOpen(false);
                  }}
                >
                  <Printer size={12} />
                  <span>Cetak Form C</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 4: DELETE CONFIRMATION WITH MANDATORY REASON
          ───────────────────────────────────────────────────────────── */}
      {isDeleteModalOpen && (
        <div className="erp-overlay" style={{ zIndex: 118000 }} onClick={() => setIsDeleteModalOpen(false)}>
          <div
            className="erp-modal"
            style={{ maxWidth: 400, width: '92%', borderRadius: 10 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-modal-header" style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#dc2626' }}>
              <AlertCircle size={16} />
              <span style={{ fontWeight: 700, fontSize: 13 }}>Konfirmasi Hapus Tamu Sharing</span>
            </div>

            <div className="erp-modal-body" style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-main)', lineHeight: 1.3 }}>
                Hapus data tamu sharing{' '}
                <strong>{formSalutation} {formFirstName} {formLastName}</strong> dari Kamar {roomNumber}?
              </div>

              <div className="erp-field" style={{ width: '100%' }}>
                <label className="erp-label" style={{ fontWeight: 600, color: '#dc2626', fontSize: 10 }}>
                  Alasan Penghapusan (Wajib Diisi) *
                </label>
                <textarea
                  className="erp-input"
                  rows={2}
                  placeholder="Tuliskan alasan mengapa tamu sharing ini dihapus..."
                  value={deleteReason}
                  onChange={e => setDeleteReason(e.target.value)}
                  style={{ width: '100%', height: 'auto', padding: '4px 6px', fontSize: 11 }}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, padding: '8px 14px' }}>
              <button
                type="button"
                className="erp-btn"
                style={{ fontSize: 11 }}
                onClick={() => setIsDeleteModalOpen(false)}
              >
                Batal
              </button>
              <button
                type="button"
                className="erp-btn"
                style={{ background: '#dc2626', color: '#fff', border: 'none', fontWeight: 700, fontSize: 11 }}
                disabled={!deleteReason.trim()}
                onClick={handleDeleteGuestConfirm}
              >
                Ya, Hapus Tamu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          LIGHTBOX IMAGE PREVIEW MODAL
          ───────────────────────────────────────────────────────────── */}
      {lightboxImageUrl && (
        <div
          className="erp-overlay"
          style={{ zIndex: 120000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setLightboxImageUrl(null)}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <img
              src={lightboxImageUrl}
              alt="Preview"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: 8, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
            />
            <button
              type="button"
              style={{
                position: 'absolute',
                top: -10,
                right: -10,
                background: '#fff',
                color: '#111',
                border: 'none',
                borderRadius: '50%',
                width: 24,
                height: 24,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
              }}
              onClick={() => setLightboxImageUrl(null)}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
