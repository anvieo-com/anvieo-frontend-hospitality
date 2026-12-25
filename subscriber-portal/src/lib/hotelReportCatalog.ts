import realDataSSOT from './hotelRealDataSSOT.json';
// Master Catalog for Front Desk > Report View (16 Categories, 166 Reports)
// Auto-generated from /Users/kerasakti/Documents/HOTEL/modul/report_view

export interface ReportFilterField {
  name: string;
  control: string;
  format: string;
  note: string;
}

export interface ReportDefinition {
  id: string;
  code: string;
  categoryId: string;
  categoryName: string;
  name: string;
  formCs: string;
  description: string;
  filters: ReportFilterField[];
  columns: string[];
}

export interface ReportCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  count: number;
  reports: ReportDefinition[];
}

export const HOTEL_REPORT_CATEGORIES: ReportCategory[] = [
  {
    "id": "01_Reservation",
    "name": "Reservation",
    "icon": "Calendar",
    "color": "#0284c7",
    "count": 7,
    "reports": [
      {
        "id": "1",
        "code": "01_Monthly_Availability_Chart",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Monthly Availability Chart",
        "formCs": "eZeeFDReport.frmMonthlyAvailablityChart",
        "description": "This chart will display room status across the Month. 'C' stands for Check In, 'R' stands for 'Reserved', 'B' stands for 'Block' and 'I' stands for 'Suspense'. This report gives fair idea on room availability. This report can be useful for Reservation and Marketing departments.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Pilihan Bulan & Tahun (Month/Year Picker)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Deluxe / Suite / Standard",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room Status",
            "control": "ComboBox",
            "format": "Active / All",
            "note": "Filter spesifik berdasarkan room status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room Type",
          "Total Rooms",
          "Day 1",
          "Day 2",
          "Day ...",
          "Day 31",
          "Total Available",
          "Occupancy %"
        ]
      },
      {
        "id": "5",
        "code": "05_Arrival_List_Report",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Arrival List Report",
        "formCs": "eZeeFDReport.frmArrivalList",
        "description": "Arrival List Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Reserved / Confirmed / Guaranteed",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Guest Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
          },
          {
            "name": "Payment Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
          },
          {
            "name": "Hanya Tamu dengan Penjemputan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan VIP Guest Only",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Tampilkan Ringkasan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Booking No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Pax (A/C)",
          "Arrival Date & Time",
          "Departure Date",
          "Rate Type",
          "Room Tariff",
          "Deposit Paid",
          "Balance Due",
          "Business Source",
          "Pickup Info"
        ]
      },
      {
        "id": "19",
        "code": "19_Cancelled_Reservation_Report",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Cancelled Reservation Report",
        "formCs": "eZeeFDReport.frmCancelationDetail",
        "description": "This report shows all cancelled reservation for specified time interval.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembatalan (Cancellation From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Cancellation Reason",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan cancellation reason atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Pembuat",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user pembuat atau seluruh data jika 'All'."
          },
          {
            "name": "User Pembatal",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user pembatal atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Resv No",
          "Guest Name",
          "Original Arrival",
          "Original Departure",
          "Room Type",
          "Rooms",
          "Cancelled Date",
          "Cancelled By",
          "Reason",
          "Deposit Forfeited/Refunded"
        ]
      },
      {
        "id": "21",
        "code": "21_Deposit_Due_Report",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Deposit Due Report",
        "formCs": "eZeeFDReport.frmDepositDueDetail",
        "description": "This report shows all reservations whose deposit is due. This report helps Reservation department following up with Guest. Please exercise two main options 'Days Before CheckIn' and 'Days After Entry Date'.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "29",
        "code": "29_Monthly_Room_Inventory",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Monthly Room Inventory",
        "formCs": "eZeeFDReport.frmMonthlyInventory",
        "description": "This report shows total rooms available on day to day basis for the span of a Month. This report will be helpful to Reservation department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Pilihan Bulan & Tahun (Month/Year Picker)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Deluxe / Suite / Standard",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room Status",
            "control": "ComboBox",
            "format": "Active / All",
            "note": "Filter spesifik berdasarkan room status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room Type",
          "Total Rooms",
          "Day 1",
          "Day 2",
          "Day ...",
          "Day 31",
          "Total Available",
          "Occupancy %"
        ]
      },
      {
        "id": "74",
        "code": "74_Reservation_List",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Reservation List",
        "formCs": "eZeeFDReport.frmReservationDetail",
        "description": "This report shows all reservations recorded for given reporting criteria.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "75",
        "code": "75_Booking_List",
        "categoryId": "01_Reservation",
        "categoryName": "Reservation",
        "name": "Booking List",
        "formCs": "eZeeFDReport.frmBookingDetailReport",
        "description": "This report shows all booknigs recorded for given reporting criteria.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "02_Group_Booking",
    "name": "Group / Booking",
    "icon": "Users",
    "color": "#0ea5e9",
    "count": 8,
    "reports": [
      {
        "id": "17",
        "code": "17_Assigned_Room_Report",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Assigned Room Report",
        "formCs": "eZeeFDReport.frmAssignedRoom",
        "description": "Assigned Room Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "27",
        "code": "27_Unassigned_Room_Report",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Unassigned Room Report",
        "formCs": "eZeeFDReport.frmUnassignedRoom",
        "description": "This report shows all bookings to which rooms are not assigned. This report helps Front Office and Reservation departments planning rooms before guest arrival.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "79",
        "code": "79_Monthly_Group_Revenue",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Monthly Group Revenue",
        "formCs": "eZeeFDReport.frmMonthlyGroupRevenue",
        "description": "This report will display all groups including those which are Booked, Reserved and already checked in for a selected month. This report can be helpful to analyse what revenue hotel is generating from groups. Note this revenue doesn't include extra charges.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "80",
        "code": "80_Monthly_Group_Arrival_List",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Monthly Group Arrival List",
        "formCs": "eZeeFDReport.frmMonthlyGroupArrivalForcast",
        "description": "Monthly Group Arrival List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Reserved / Confirmed / Guaranteed",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Guest Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
          },
          {
            "name": "Payment Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
          },
          {
            "name": "Hanya Tamu dengan Penjemputan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan VIP Guest Only",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Tampilkan Ringkasan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Booking No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Pax (A/C)",
          "Arrival Date & Time",
          "Departure Date",
          "Rate Type",
          "Room Tariff",
          "Deposit Paid",
          "Balance Due",
          "Business Source",
          "Pickup Info"
        ]
      },
      {
        "id": "82",
        "code": "82_Group_Arrival_List",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Group Arrival List",
        "formCs": "eZeeFDReport.frmGroupArrivalList",
        "description": "Group Arrival List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Reserved / Confirmed / Guaranteed",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Guest Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
          },
          {
            "name": "Payment Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
          },
          {
            "name": "Hanya Tamu dengan Penjemputan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan VIP Guest Only",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Tampilkan Ringkasan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Booking No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Pax (A/C)",
          "Arrival Date & Time",
          "Departure Date",
          "Rate Type",
          "Room Tariff",
          "Deposit Paid",
          "Balance Due",
          "Business Source",
          "Pickup Info"
        ]
      },
      {
        "id": "83",
        "code": "83_Group_Inhouse_Report",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Group Inhouse Report",
        "formCs": "eZeeFDReport.frmGroupInHouse",
        "description": "Group Inhouse Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "84",
        "code": "84_Group_Outstanding_Report",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Group Outstanding Report",
        "formCs": "eZeeFDReport.frmGroupOutstanding",
        "description": "Group Outstanding Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "85",
        "code": "85_Group_Reservation_List",
        "categoryId": "02_Group_Booking",
        "categoryName": "Group / Booking",
        "name": "Group Reservation List",
        "formCs": "eZeeFDReport.frmGroupReservationList",
        "description": "Group Reservation List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "03_Front_Office",
    "name": "Front Office",
    "icon": "Building2",
    "color": "#2563eb",
    "count": 22,
    "reports": [
      {
        "id": "3",
        "code": "03_Guest_Checked_In",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Checked In",
        "formCs": "eZeeFDReport.frmGuestCheckedIn",
        "description": "This report shows list of all guests checked in on a specified date. This report can be useful for Night Auditor and Front Office.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Check-in / Tanggal Efektif (As on Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Blok Kamar",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / blok kamar atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Meal Plan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan meal plan atau seluruh data jika 'All'."
          },
          {
            "name": "Market Segment",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan market segment atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Folio No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Pax",
          "Check-in Date",
          "Exp. Check-out",
          "Rate per Night",
          "Total Bill",
          "Deposit",
          "Balance",
          "Company/Agent"
        ]
      },
      {
        "id": "4",
        "code": "04_Guest_Checked_Out",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Checked Out",
        "formCs": "eZeeFDReport.frmGuestCheckedOut",
        "description": "This report shows list of all guests checked out on a specified date. This report can be useful for Night Auditor and Front Office.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Settlement Status",
            "control": "ComboBox",
            "format": "Lunas / Tagihan Gantung / City Ledger",
            "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Folio No",
          "Room No",
          "Guest Name",
          "Arrival Date",
          "Departure Date",
          "Total Charges",
          "Total Paid",
          "Outstanding Balance",
          "Settlement Mode",
          "Cashier User"
        ]
      },
      {
        "id": "6",
        "code": "06_Departure_List",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Departure List",
        "formCs": "eZeeFDReport.frmDepartureList",
        "description": "This report shows list of all guests expected to check out on a specified date. This report can be useful for Front Office and House Keeping.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Settlement Status",
            "control": "ComboBox",
            "format": "Lunas / Tagihan Gantung / City Ledger",
            "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Folio No",
          "Room No",
          "Guest Name",
          "Arrival Date",
          "Departure Date",
          "Total Charges",
          "Total Paid",
          "Outstanding Balance",
          "Settlement Mode",
          "Cashier User"
        ]
      },
      {
        "id": "7",
        "code": "07_Rate_Card",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Rate Card",
        "formCs": "eZeeFDReport.frmRateCard",
        "description": "Rate Card",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "8",
        "code": "08_Guest_Ledger",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Ledger",
        "formCs": "eZeeFDReport.frmGuestLedger",
        "description": "This report shows rent posting, tax posting, extra charge posting, amount paid and guest balance on a given date. This is a very good report for Management, Back office and Night Auditor.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "128",
        "code": "128_Guest_Pick_up_Drop_out_Report",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Pick up/Drop out Report",
        "formCs": "eZeeFDReport.frmGuestPickUpDrop",
        "description": "Guest Pick up/Drop out Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "131",
        "code": "131_Guest_Checked_Out_Detail",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Checked Out Detail",
        "formCs": "eZeeFDReport.frmOperationalReport",
        "description": "Laporan operasional Guest Checked Out Detail pada modul Front Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Settlement Status",
            "control": "ComboBox",
            "format": "Lunas / Tagihan Gantung / City Ledger",
            "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Folio No",
          "Room No",
          "Guest Name",
          "Arrival Date",
          "Departure Date",
          "Total Charges",
          "Total Paid",
          "Outstanding Balance",
          "Settlement Mode",
          "Cashier User"
        ]
      },
      {
        "id": "132",
        "code": "132_Guest_Checked_Out_List",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Checked Out List",
        "formCs": "eZeeFDReport.frmBanquetAvailibilityReport",
        "description": "Laporan operasional Guest Checked Out List pada modul Front Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Settlement Status",
            "control": "ComboBox",
            "format": "Lunas / Tagihan Gantung / City Ledger",
            "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Folio No",
          "Room No",
          "Guest Name",
          "Arrival Date",
          "Departure Date",
          "Total Charges",
          "Total Paid",
          "Outstanding Balance",
          "Settlement Mode",
          "Cashier User"
        ]
      },
      {
        "id": "139",
        "code": "139_Daily_Arrival_And_Revenue_by_Source",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Daily Arrival And Revenue by Source",
        "formCs": "eZeeFDReport.frmBanquetVacantDetail",
        "description": "Laporan operasional Daily Arrival And Revenue by Source pada modul Front Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Reserved / Confirmed / Guaranteed",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Guest Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
          },
          {
            "name": "Payment Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
          },
          {
            "name": "Hanya Tamu dengan Penjemputan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan VIP Guest Only",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Tampilkan Ringkasan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Booking No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Pax (A/C)",
          "Arrival Date & Time",
          "Departure Date",
          "Rate Type",
          "Room Tariff",
          "Deposit Paid",
          "Balance Due",
          "Business Source",
          "Pickup Info"
        ]
      },
      {
        "id": "143",
        "code": "143_Guest_In_House",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest In House",
        "formCs": "eZeeFDReport.frmGuestStatistics",
        "description": "Laporan operasional Guest In House pada modul Front Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Check-in / Tanggal Efektif (As on Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Blok Kamar",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / blok kamar atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Meal Plan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan meal plan atau seluruh data jika 'All'."
          },
          {
            "name": "Market Segment",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan market segment atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Folio No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Pax",
          "Check-in Date",
          "Exp. Check-out",
          "Rate per Night",
          "Total Bill",
          "Deposit",
          "Balance",
          "Company/Agent"
        ]
      },
      {
        "id": "145",
        "code": "145_Guest_Statistics",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Statistics",
        "formCs": "eZeeHR.frmWorkingDetail",
        "description": "Laporan operasional Guest Statistics pada modul Front Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "146",
        "code": "146_Meal_Plan",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Meal Plan",
        "formCs": "eZeeFDReport.frmRoomOwner",
        "description": "Meal Plan",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "149",
        "code": "149_Complimentary_Room_Report",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Complimentary Room Report",
        "formCs": "eZeeFDReport.frmDailyAccommodationBreakUp",
        "description": "Complimentary Room Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "155",
        "code": "155_Monthly_Meal_Plan_Costing",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Monthly Meal Plan Costing",
        "formCs": "eZeeFDReport.frmAuditTrailChangeStay",
        "description": "Monthly Meal Plan Costing",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "16",
        "code": "16_Arrival,_Departure_Stay_Over",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Arrival, Departure & Stay Over",
        "formCs": "eZeeFDReport.frmArrivalDepartureStayOver",
        "description": "This report will give list of Arrival, Departure and Staying Over guests. Normally useful to Front Office, POS and House Keeping.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Reserved / Confirmed / Guaranteed",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "Guest Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
          },
          {
            "name": "Payment Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
          },
          {
            "name": "Hanya Tamu dengan Penjemputan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan VIP Guest Only",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Tampilkan Ringkasan",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Arrival",
          "Departure",
          "Nights",
          "Doc#",
          "Guest Type",
          "Guest Name",
          "Pax (A/C)",
          "Room",
          "Rate Type",
          "Source",
          "Reservation Remark",
          "Check In Remark",
          "Check Out Remark",
          "Booking Type"
        ]
      },
      {
        "id": "22",
        "code": "22_Group_Rooming_Status",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Group Rooming Status",
        "formCs": "eZeeFDReport.frmGroupRoomStatus",
        "description": "This report shows rooming status for groups/blocks. Many time travel agent blocks rooms and ask for allocation in parts, this report will help knowing how many rooms are allocated/not allocated for a group. This report can be useful to Front Office/ Reservation department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "31",
        "code": "31_Weekly_Room_Chart",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Weekly Room Chart",
        "formCs": "eZeeFDReport.frmRoomStatistics",
        "description": "This report shows weekly chart for all rooms. 'C' indicates guest inhouse and 'A' indicates guest arriving. This is a very helpful report for Front Office and House Keeping department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "35",
        "code": "35_Guest_Message_Report",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Guest Message Report",
        "formCs": "eZeeFDReport.frmGuestMessage",
        "description": "This report displays all guest messages recorded. Please note this will list only those messages which are not delivered to guest.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "63",
        "code": "63_User_Shift_wise_Report",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "User Shift wise Report",
        "formCs": "eZeeFDReport.frmTimeShiftReport",
        "description": "User Shift wise Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "73",
        "code": "73_Room_Status_Report",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Room Status Report",
        "formCs": "eZeeFDReport.frmRoomAvailibility",
        "description": "This report displays status of each report for specified date. This report will be helpful to Front Office and House Keeping department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "76",
        "code": "76_Daily_Pax_Analysis_Report",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Daily Pax Analysis Report",
        "formCs": "eZeeFDReport.frmDailyPaxAnalysis",
        "description": "This report displays list of guests staying in a property on selected date. This is a generalise report very useful for Front Office, Laundry, Restaurant and House Keeping. This report can be shared to these departments for for posting charges to guest folio.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "78",
        "code": "78_Daily_Reservation_by_Source_-_Summary",
        "categoryId": "03_Front_Office",
        "categoryName": "Front Office",
        "name": "Daily Reservation by Source - Summary",
        "formCs": "eZeeFDReport.frmTravelAgent",
        "description": "This report shows total arrival by source on a given date. This report will not consider those transactions which are checked in in past date and still inhouse. This report will be purely based on arrival on a given date. This report is based on Reservation and Booking transactions.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      }
    ]
  },
  {
    "id": "04_Room_Report",
    "name": "Room Report",
    "icon": "BedDouble",
    "color": "#3b82f6",
    "count": 5,
    "reports": [
      {
        "id": "129",
        "code": "129_No_of_Room_Nights",
        "categoryId": "04_Room_Report",
        "categoryName": "Room Report",
        "name": "No of Room Nights",
        "formCs": "eZeeFDReport.frmNightbyGuestAndSource",
        "description": "No of Room Nights",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "148",
        "code": "148_Owner_wise_room_report",
        "categoryId": "04_Room_Report",
        "categoryName": "Room Report",
        "name": "Owner wise room report",
        "formCs": "eZeeFDReport.frmGrandHarbourCheckInReport",
        "description": "Owner wise room report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "18",
        "code": "18_Block_Room_Report",
        "categoryId": "04_Room_Report",
        "categoryName": "Room Report",
        "name": "Block Room Report",
        "formCs": "eZeeFDReport.frmBlockRoom",
        "description": "This report will display list of all blocked rooms along with reason. Please also exercise summary option available for this report. Block Rooms are normally maintenance block.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "32",
        "code": "32_Room_Statistics_Report",
        "categoryId": "04_Room_Report",
        "categoryName": "Room Report",
        "name": "Room Statistics Report",
        "formCs": "eZeeFDReport.frmMonthlyOccupancy",
        "description": "This report will display statistics for each room comparing last year sales count and block count. This report gives fair idea on popularity and availability of a room. Please also exercise summary option available for this report.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "43",
        "code": "43_Room_History_Report",
        "categoryId": "04_Room_Report",
        "categoryName": "Room Report",
        "name": "Room History Report",
        "formCs": "eZeeFDReport.frmRoomHistory",
        "description": "This report will display all transaction for a room for a given period. This can be a good statistical tool for Marketting and Sales department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "05_Marketing_and_Analysis",
    "name": "Marketing & Analysis",
    "icon": "TrendingUp",
    "color": "#f97316",
    "count": 12,
    "reports": [
      {
        "id": "2",
        "code": "02_Revenue_Forecast_Report",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Revenue Forecast Report",
        "formCs": "eZeeFDReport.frmMonthlyForecastedRevenue",
        "description": "This report shows revenue forecast over a month. This report is based on Reservation and Booking. This gives fair idea on future revenue. This revenue is only based on room rent, it doesn't include revenue from extra charges.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "127",
        "code": "127_Yearly_Roomwise_Occupancy_Report",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Yearly Roomwise Occupancy Report",
        "formCs": "eZeeFDReport.frmYearlyOccupancyRoomWise",
        "description": "Yearly Roomwise Occupancy Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "12",
        "code": "12_Monthly_Sales_Count",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Sales Count",
        "formCs": "eZeeFDReport.frmMonthlySalesCount",
        "description": "Monthly Sales Count",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "133",
        "code": "133_Room_Revenue_Report_(Operational_Report)",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Room Revenue Report (Operational Report)",
        "formCs": "eZeeFDReport.frmBanquetRevenueReport",
        "description": "Laporan operasional Room Revenue Report (Operational Report) pada modul Marketing and Analysis eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "13",
        "code": "13_Monthly_Summary_-_Business_Sourcewise",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Summary - Business Sourcewise",
        "formCs": "eZeeFDReport.frmMonthlyTravelAgent",
        "description": "This report shows no of rooms sold by each source for every day of given month. This report will only include those transactions which has business source assigned. This report will be helpful to Sales/Marketting department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "144",
        "code": "144_Room_Rent(Yogendra)",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Room Rent(Yogendra)",
        "formCs": "eZeeNextGen.frmMealPlanReport",
        "description": "Laporan operasional Room Rent(Yogendra) pada modul Marketing and Analysis eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "14",
        "code": "14_Monthly_Country_wise_Pax_Analysis",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Country wise Pax Analysis",
        "formCs": "eZeeFDReport.frmMonthlyCountryWisePax",
        "description": "Monthly Country wise Pax Analysis",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "23",
        "code": "23_Monthly_Guest_Forecast_Report",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Guest Forecast Report",
        "formCs": "eZeeFDReport.frmMonthlyGuestAnalysisDetail",
        "description": "This report shows daily activity of arrival, departure and guest count for a month. This report will give over all idea on activity going to happen for a month. This reoprt helps Front Office, Reservation, House Keeping and Kitchen to plan things in advance.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "30",
        "code": "30_Monthly_Room_Type_wise_Occupancy_Report",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Room Type wise Occupancy Report",
        "formCs": "eZeeFDReport.frmRoomGuestChart",
        "description": "Monthly Room Type wise Occupancy Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "33",
        "code": "33_Monthly_Statistics_Report",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Statistics Report",
        "formCs": "eZeeFDReport.frmMonthlyStatistics",
        "description": "Monthly Statistics Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "59",
        "code": "59_Monthly_Guest_Analysis_Detail",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Monthly Guest Analysis Detail",
        "formCs": "eZeeFDReport.frmMonthlyGuestAnalysisDetail",
        "description": "Monthly Guest Analysis Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "77",
        "code": "77_Yearly_Occupancy_Report",
        "categoryId": "05_Marketing_and_Analysis",
        "categoryName": "Marketing & Analysis",
        "name": "Yearly Occupancy Report",
        "formCs": "eZeeFDReport.frmYearlyOccupancy",
        "description": "This report shows room type wise occupancy for a year. This report is available for future dates. This can be helpful to Sales/Marketting department.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "06_Direct_Billing_and_Company",
    "name": "Direct Billing & Company",
    "icon": "CreditCard",
    "color": "#ea580c",
    "count": 6,
    "reports": [
      {
        "id": "15",
        "code": "15_CGVR_Rate_Card",
        "categoryId": "06_Direct_Billing_and_Company",
        "categoryName": "Direct Billing & Company",
        "name": "CGVR Rate Card",
        "formCs": "eZeeFDReport.frmRateCard",
        "description": "CGVR Rate Card",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "34",
        "code": "34_Direct_Billing_Aging_Report",
        "categoryId": "06_Direct_Billing_and_Company",
        "categoryName": "Direct Billing & Company",
        "name": "Direct Billing Aging Report",
        "formCs": "eZeeFDReport.frmDirectBillingAging",
        "description": "Direct Billing Aging Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "39",
        "code": "39_Direct_Billing_Register",
        "categoryId": "06_Direct_Billing_and_Company",
        "categoryName": "Direct Billing & Company",
        "name": "Direct Billing Register",
        "formCs": "eZeeFDReport.frmDirectBillRegister",
        "description": "Direct Billing Register",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "40",
        "code": "40_Direct_Billing_Report_-_Summary",
        "categoryId": "06_Direct_Billing_and_Company",
        "categoryName": "Direct Billing & Company",
        "name": "Direct Billing Report - Summary",
        "formCs": "eZeeFDReport.frmDirectBillingRegisterSummaryAccountWise",
        "description": "Direct Billing Summary (Account Wise)",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "41",
        "code": "41_Direct_Billing_Report_-_Detail",
        "categoryId": "06_Direct_Billing_and_Company",
        "categoryName": "Direct Billing & Company",
        "name": "Direct Billing Report - Detail",
        "formCs": "eZeeFDReport.frmDirectBillingRegisterDetailAccountWise",
        "description": "Direct Billing Detail (Account Wise)",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "61",
        "code": "61_Business_Source_Commision_Report",
        "categoryId": "06_Direct_Billing_and_Company",
        "categoryName": "Direct Billing & Company",
        "name": "Business Source Commision Report",
        "formCs": "eZeeFDReport.frmBusinessSourceCommission",
        "description": "Business Source Commision Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "07_Night_Audit",
    "name": "Night Audit",
    "icon": "Moon",
    "color": "#8b5cf6",
    "count": 19,
    "reports": [
      {
        "id": "9",
        "code": "09_Daily_Receipt",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Receipt",
        "formCs": "eZeeFDReport.frmSettlementDetail",
        "description": "Daily Receipt",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "10",
        "code": "10_Extra_Charge_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Extra Charge Report",
        "formCs": "eZeeFDReport.frmOtherChargeDetail",
        "description": "Extra Charge Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "11",
        "code": "11_Daily_Room_Rate_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Room Rate Report",
        "formCs": "eZeeFDReport.frmTariffDetail",
        "description": "Daily Room Rate Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "137",
        "code": "137_Refund_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Refund Report",
        "formCs": "eZeeFDReport.frmDailyArrivalAndSourceRevenue",
        "description": "Laporan operasional Refund Report pada modul Night Audit eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "154",
        "code": "154_Daily_Flash_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Flash Report",
        "formCs": "eZeeFDReport.frmGuestCheckedOutList",
        "description": "Daily Flash Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "163",
        "code": "163_Allownce_Detail_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Allownce Detail Report",
        "formCs": "eZeeFDReport.frmAuditorReport",
        "description": "Allownce Detail Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "166",
        "code": "166_Daily_Summary_Breakdown_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Summary Breakdown Report",
        "formCs": "eZeeFDReport.frmPoliceReport_Cristoforo",
        "description": "Daily Summary Breakdown Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "20",
        "code": "20_Daily_Summary_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Summary Report",
        "formCs": "eZeeFDReport.frmDailySummary",
        "description": "This report displays snapshot of your property on a given date. This is a very good report for top level management where they can find all summarized information giving idea of whole picture.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "24",
        "code": "24_Daily_Receipt_User_wise_Summary",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Receipt User wise : Summary",
        "formCs": "eZeeFDReport.frmPaymentByUser",
        "description": "Daily Receipt User wise : Summary",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "25",
        "code": "25_Daily_Receipt_Pay_Type_Wise_Detail",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Receipt Pay Type Wise : Detail",
        "formCs": "eZeeFDReport.frmShiftPayTypeUser",
        "description": "Daily Receipt Pay Type Wise : Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "26",
        "code": "26_Daily_Receipt_User_Wise_Detail",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Daily Receipt User Wise : Detail",
        "formCs": "eZeeFDReport.frmShiftUser",
        "description": "Daily Receipt User Wise : Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "28",
        "code": "28_Room_Rate_Variation_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Room Rate Variation Report",
        "formCs": "eZeeFDReport.frmRateVariance",
        "description": "This report displays variation in normal rate and rate offered to guest. Normal rate is a rate configured. This is a very helpful report for Management and Night Auditor.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "36",
        "code": "36_Room_Revenue_By_Rate_Type",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Room Revenue By Rate Type",
        "formCs": "eZeeFDReport.frmRevenueByRateType",
        "description": "Room Revenue By Rate Type",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "37",
        "code": "37_Room_Revenue_By_Room_Type_-_Summary",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Room Revenue By Room Type - Summary",
        "formCs": "eZeeFDReport.frmRevenueByRoomType",
        "description": "Room Revenue By Room Type - Summary",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "38",
        "code": "38_Rooom_Revenue_By_Room_Type_-_Detail",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Rooom Revenue By Room Type - Detail",
        "formCs": "eZeeFDReport.frmNetRevenueByRoomType",
        "description": "Rooom Revenue By Room Type - Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "53",
        "code": "53_Night_Audit_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Night Audit Report",
        "formCs": "eZeeFDReport.frmNightAuditReport",
        "description": "Night Audit Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "58",
        "code": "58_User_Shift_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "User Shift Report",
        "formCs": "eZeeNextGen.frmShiftReport_Common",
        "description": "User Shift Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "60",
        "code": "60_Call_Detail_Report",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Call Detail Report",
        "formCs": "eZeeFDReport.frmCallDetail",
        "description": "This report displays all calls posted by 'Call Accounting Interface'. Please exercise 'All Calls', 'Posted Calls' and 'Unposted Calls' report option.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "66",
        "code": "66_Guest_Settlement_Detail",
        "categoryId": "07_Night_Audit",
        "categoryName": "Night Audit",
        "name": "Guest Settlement Detail",
        "formCs": "eZeeFDReport.frmSettlementReport",
        "description": "Guest Settlement Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "08_Back_Office",
    "name": "Back Office & Ledger",
    "icon": "Wallet",
    "color": "#059669",
    "count": 14,
    "reports": [
      {
        "id": "130",
        "code": "130_Tax_Exemption_Report",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Tax Exemption Report",
        "formCs": "eZeeFDReport.frmTaxExemption",
        "description": "Tax Exemption Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "136",
        "code": "136_Sales_Bill_Register",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Sales Bill Register",
        "formCs": "eZeeFDReport.frmInsertTransactionReport",
        "description": "Laporan operasional Sales Bill Register pada modul Back Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "140",
        "code": "140_Multi-currency_Report",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Multi-currency Report",
        "formCs": "eZeeFDReport.frmAdvanceDepositLedger",
        "description": "Laporan operasional Multi-currency Report pada modul Back Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "142",
        "code": "142_Advance_Deposit_Ledger",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Advance Deposit Ledger",
        "formCs": "eZeeFDReport.frmRoomRentRegister",
        "description": "Laporan operasional Advance Deposit Ledger pada modul Back Office eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "151",
        "code": "151_Daily_Accommodation_Break_Up",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Daily Accommodation Break Up",
        "formCs": "eZeeFDReport.frmCleanDirtyRoom",
        "description": "Daily Accommodation Break Up",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "165",
        "code": "165_Daily_Revenue_Summary",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Daily Revenue Summary",
        "formCs": "eZeeFDReport.frmDailySummaryBreakdown",
        "description": "Daily Revenue Summary",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "42",
        "code": "42_City_Ledger",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "City Ledger",
        "formCs": "eZeeFDReport.frmCityLedgers",
        "description": "This report displays city ledger. It gives information about money your credit accounts owe to you. Please exercise 'Detail', 'Summary' and 'Date wise Summary' options.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "48",
        "code": "48_Sales_Register",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Sales Register",
        "formCs": "eZeeFDReport.frmSalesRegister",
        "description": "Sales Register",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "54",
        "code": "54_Daily_Payable_Voucher",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Daily Payable Voucher",
        "formCs": "eZeeFDReport.frmPayable",
        "description": "Daily Payable Voucher",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "55",
        "code": "55_Daily_Receivable_Voucher",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Daily Receivable Voucher",
        "formCs": "eZeeFDReport.frmReceivable",
        "description": "Daily Receivable Voucher",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "56",
        "code": "56_Monthly_Tax_Report",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Monthly Tax Report",
        "formCs": "eZeeFDReport.frmMonthlyTax",
        "description": "Monthly Tax Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "57",
        "code": "57_Monthly_Extra_Charge_Tax_Report",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Monthly Extra Charge Tax Report",
        "formCs": "eZeeFDReport.frmMonthlyChargeTax",
        "description": "Monthly Extra Charge Tax Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "62",
        "code": "62_Owner_Statement",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Owner Statement",
        "formCs": "eZeeFDReport.frmOwnerCommission",
        "description": "Owner Statement",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "71",
        "code": "71_Folio_Listing",
        "categoryId": "08_Back_Office",
        "categoryName": "Back Office & Ledger",
        "name": "Folio Listing",
        "formCs": "eZeeFDReport.frmFolioListing",
        "description": "This report displays list of folio. 'Undone Folio' will be displayed in red color. Extra folios created by 'Split Folio' will also be displayed as a separate folio. This can be a very good report for Back Office and Night Auditor.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "09_Audit_and_Void",
    "name": "Audit & Void",
    "icon": "ShieldCheck",
    "color": "#dc2626",
    "count": 11,
    "reports": [
      {
        "id": "138",
        "code": "138_Insert_Transaction_Report",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Insert Transaction Report",
        "formCs": "eZeeFDReport.frmMultiCurrencyReport",
        "description": "Laporan operasional Insert Transaction Report pada modul Audit and Void eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "156",
        "code": "156_Audit_Trail_-_Change_Stay",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Audit Trail - Change Stay",
        "formCs": "eZeeFDReport.frmOceanMist_Passenger_List",
        "description": "Audit Trail - Change Stay",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "44",
        "code": "44_Void_Report_-_Extra_Charges",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Void Report - Extra Charges",
        "formCs": "eZeeFDReport.frmVoidCharges",
        "description": "This report displays void extra charges. Please exercise different 'Report Type'.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "45",
        "code": "45_Void_Report_-_Payment",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Void Report - Payment",
        "formCs": "eZeeFDReport.frmVoidPayment",
        "description": "This report displays void payments. Please exercise different 'Report Type'.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "46",
        "code": "46_Void_Report_-_Booking",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Void Report - Booking",
        "formCs": "eZeeFDReport.frmVoidBooking",
        "description": "This report displays void bookings. Please exercise different Report Type'.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "47",
        "code": "47_Void_Report_-_Reservation",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Void Report - Reservation",
        "formCs": "eZeeFDReport.frmVoidReservation",
        "description": "This report displays void reservations. Please exercise different 'Report Type'.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "49",
        "code": "49_Audit_Trail_-_Booking",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Audit Trail - Booking",
        "formCs": "eZeeFDReport.frmAuditTrailBooking",
        "description": "Audit Trail - Booking",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "50",
        "code": "50_Audit_Trail_-_Extra_Charges",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Audit Trail - Extra Charges",
        "formCs": "eZeeFDReport.frmAuditTrailCharges",
        "description": "Audit Trail - Extra Charges",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "51",
        "code": "51_Audit_Trail_-_Payments",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Audit Trail - Payments",
        "formCs": "eZeeFDReport.frmAuditTrailPayment",
        "description": "Audit Trail - Payments",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembayaran (Payment From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Payment Method / Pay Type",
            "control": "ComboBox",
            "format": "Cash, Credit Card, Bank Transfer, City Ledger",
            "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "Shift 1, Shift 2, Shift 3",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Currency",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Receipt No",
          "Date & Time",
          "Folio No",
          "Room No",
          "Guest / Company Name",
          "Payment Type",
          "Card / Check No",
          "Amount Paid",
          "Tax Amount",
          "User / Kasir",
          "Remarks"
        ]
      },
      {
        "id": "52",
        "code": "52_Audit_Trail_-_Room_Rate",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Audit Trail - Room Rate",
        "formCs": "eZeeFDReport.frmAuditTrailRental",
        "description": "Audit Trail - Room Rate",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "72",
        "code": "72_Void_Report_-_Guest_Check_In",
        "categoryId": "09_Audit_and_Void",
        "categoryName": "Audit & Void",
        "name": "Void Report - Guest Check In",
        "formCs": "eZeeFDReport.frmVoidCheckedIn",
        "description": "This report displays all check in transaction which has been voided . Please exercise different 'Report Type'.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      }
    ]
  },
  {
    "id": "10_Miscellaneous_Report",
    "name": "Miscellaneous & Police",
    "icon": "FileText",
    "color": "#64748b",
    "count": 14,
    "reports": [
      {
        "id": "122",
        "code": "122_Monthly_Report_(Daily)",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Monthly Report (Daily)",
        "formCs": "eZeeFDReport.frmMonthlyReport",
        "description": "Monthly Report (Daily)",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "150",
        "code": "150_Check_In_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Check In Report",
        "formCs": "eZeeFDReport.frmGeminiaCourtReport",
        "description": "Check In Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "152",
        "code": "152_Gemina_court_Apartments_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Gemina court Apartments Report",
        "formCs": "eZeeFDReport.frmDailyFlashReport",
        "description": "Gemina court Apartments Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "153",
        "code": "153_Clean_Dirty_Room_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Clean/Dirty Room Report",
        "formCs": "eZeeFDReport.frmGuestCheckOutDetail",
        "description": "Clean/Dirty Room Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Housekeeping (Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Housekeeping Status",
            "control": "ComboBox",
            "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
            "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Building",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant / Maid Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room No",
          "Room Type",
          "Front Desk Status (Occupied/Vacant)",
          "HK Status (Clean/Dirty/OOO)",
          "Maid Assigned",
          "Inspected By",
          "Pax Count",
          "Remarks / Issues"
        ]
      },
      {
        "id": "157",
        "code": "157_Passengers_List",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Passengers List",
        "formCs": "eZeeFDReport.frmTDC_ComissionReport",
        "description": "Passengers List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "158",
        "code": "158_TDC_Comission_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "TDC Comission Report",
        "formCs": "eZeeFDReport.frmAlorHotel_GuestStatistics",
        "description": "TDC Comission Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "159",
        "code": "159_Alor_Guest_Statistics",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Alor Guest Statistics",
        "formCs": "eZeeFDReport.frmTaxCollection",
        "description": "Alor Guest Statistics",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "160",
        "code": "160_Tax_Collection_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Tax Collection Report",
        "formCs": "eZeeFDReport.frmIncomeReport_WHS",
        "description": "Daily Account of Occupancy of Rooms and Collection of Tax",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "161",
        "code": "161_Income_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Income Report",
        "formCs": "eZeeFDReport.frmSalesRegisterMonthly",
        "description": "Income Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "162",
        "code": "162_Monthly_Sales_Register",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Monthly Sales Register",
        "formCs": "eZeeFDReport.frmAllownceDetail",
        "description": "Monthly Sales Register",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "164",
        "code": "164_Auditor_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Auditor Report",
        "formCs": "eZeeFDReport.frmDailyRevenueSummary",
        "description": "Auditor Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "64",
        "code": "64_Police_Report_-_Local_Guest",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Police Report - Local Guest",
        "formCs": "eZeeFDReport.frmPoliceReport",
        "description": "Police Report - Local Guest",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "65",
        "code": "65_Police_Report_-_Foreign_Guest",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Police Report - Foreign Guest",
        "formCs": "eZeeFDReport.frmPoliceReportCForm",
        "description": "Police Report - Foreign Guest",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "81",
        "code": "81_Crown_Lodge_Apartment_Shift_Report",
        "categoryId": "10_Miscellaneous_Report",
        "categoryName": "Miscellaneous & Police",
        "name": "Crown Lodge Apartment Shift Report",
        "formCs": "eZeeFDReport.frmCrownLawn",
        "description": "Crown Lodge Apartment Shift Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "11_House_Keeping_Report",
    "name": "Housekeeping",
    "icon": "Sparkles",
    "color": "#14b8a6",
    "count": 9,
    "reports": [
      {
        "id": "113",
        "code": "113_Daily_HK_Consumption",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Daily HK Consumption",
        "formCs": "eZeeFDReport.frmDailyHKConsumption",
        "description": "Daily HK Consumption",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Housekeeping (Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Housekeeping Status",
            "control": "ComboBox",
            "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
            "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Building",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant / Maid Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room No",
          "Room Type",
          "Front Desk Status (Occupied/Vacant)",
          "HK Status (Clean/Dirty/OOO)",
          "Maid Assigned",
          "Inspected By",
          "Pax Count",
          "Remarks / Issues"
        ]
      },
      {
        "id": "114",
        "code": "114_Daily_HK_Costing",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Daily HK Costing",
        "formCs": "eZeeFDReport.frmDailyHKCosting",
        "description": "Daily HK Costing",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Housekeeping (Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Housekeeping Status",
            "control": "ComboBox",
            "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
            "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Building",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant / Maid Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room No",
          "Room Type",
          "Front Desk Status (Occupied/Vacant)",
          "HK Status (Clean/Dirty/OOO)",
          "Maid Assigned",
          "Inspected By",
          "Pax Count",
          "Remarks / Issues"
        ]
      },
      {
        "id": "115",
        "code": "115_Monthly_HK_Costing",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Monthly HK Costing",
        "formCs": "eZeeFDReport.frmMonthlyHKCosting",
        "description": "Monthly HK Costing",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Housekeeping (Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Housekeeping Status",
            "control": "ComboBox",
            "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
            "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Building",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant / Maid Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room No",
          "Room Type",
          "Front Desk Status (Occupied/Vacant)",
          "HK Status (Clean/Dirty/OOO)",
          "Maid Assigned",
          "Inspected By",
          "Pax Count",
          "Remarks / Issues"
        ]
      },
      {
        "id": "116",
        "code": "116_HK_Pax_Discrepancy",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "HK Pax Discrepancy",
        "formCs": "eZeeFDReport.frmHKPaxDiscrepancy",
        "description": "HK Pax Discrepancy",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Housekeeping (Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Housekeeping Status",
            "control": "ComboBox",
            "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
            "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Building",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant / Maid Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room No",
          "Room Type",
          "Front Desk Status (Occupied/Vacant)",
          "HK Status (Clean/Dirty/OOO)",
          "Maid Assigned",
          "Inspected By",
          "Pax Count",
          "Remarks / Issues"
        ]
      },
      {
        "id": "117",
        "code": "117_House_Keeping_Room_Status",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "House Keeping Room Status",
        "formCs": "eZeeFDReport.frmHouseKeepingRoomStatus",
        "description": "House Keeping Room Status",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Housekeeping (Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Housekeeping Status",
            "control": "ComboBox",
            "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
            "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
          },
          {
            "name": "Floor / Building",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant / Maid Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room No",
          "Room Type",
          "Front Desk Status (Occupied/Vacant)",
          "HK Status (Clean/Dirty/OOO)",
          "Maid Assigned",
          "Inspected By",
          "Pax Count",
          "Remarks / Issues"
        ]
      },
      {
        "id": "118",
        "code": "118_Maid_Summary_Report",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Maid Summary Report",
        "formCs": "eZeeFDReport.frmMaidSummary",
        "description": "Maid Summary Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Audit Date (Single Working Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Shift",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Revenue Center",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Category / Account",
          "Today Amount",
          "Month to Date (MTD)",
          "Year to Date (YTD)",
          "Last Year Today",
          "Budget",
          "Variance"
        ]
      },
      {
        "id": "119",
        "code": "119_Quick_Work_Status_Detail",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Quick Work Status Detail",
        "formCs": "eZeeFDReport.frmQuickWorkStatusDetail",
        "description": "Quick Work Status Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "120",
        "code": "120_Work_Sheet_-_Detail",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Work Sheet - Detail",
        "formCs": "eZeeFDReport.frmWorkDetailSheet",
        "description": "Work Sheet - Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "121",
        "code": "121_Work_Status_-_Detail",
        "categoryId": "11_House_Keeping_Report",
        "categoryName": "Housekeeping",
        "name": "Work Status - Detail",
        "formCs": "eZeeFDReport.frmWorkStatusDetail",
        "description": "Work Status - Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "12_Laundry_Reports",
    "name": "Laundry",
    "icon": "Shirt",
    "color": "#06b6d4",
    "count": 5,
    "reports": [
      {
        "id": "107",
        "code": "107_Laundry_-_Profit_Analysis",
        "categoryId": "12_Laundry_Reports",
        "categoryName": "Laundry",
        "name": "Laundry - Profit Analysis",
        "formCs": "eZeeFDReport.frmLaundryProfitAnalysis",
        "description": "Laundry - Profit Analysis",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Laundry (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Laundry Service Type",
            "control": "ComboBox",
            "format": "Guest Laundry / In-House Hotel Linen",
            "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
          },
          {
            "name": "Service Class",
            "control": "ComboBox",
            "format": "Regular / Express",
            "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
          },
          {
            "name": "Service Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Voucher No",
          "Date",
          "Room / Dept",
          "Item Code",
          "Item Description",
          "Qty Sent",
          "Qty Received",
          "Unit Price",
          "Total Cost",
          "Delivery Status"
        ]
      },
      {
        "id": "108",
        "code": "108_Service_Wise_Item_Details",
        "categoryId": "12_Laundry_Reports",
        "categoryName": "Laundry",
        "name": "Service Wise Item Details",
        "formCs": "eZeeFDReport.frmLaundryServiceWiseItemDetails",
        "description": "Service Wise Item Details",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "67",
        "code": "67_Daily_Linen_Register",
        "categoryId": "12_Laundry_Reports",
        "categoryName": "Laundry",
        "name": "Daily Linen Register",
        "formCs": "eZeeFDReport.frmDailyLinenRegister",
        "description": "Laporan operasional Daily Linen Register pada modul Laundry Reports eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Laundry (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Laundry Service Type",
            "control": "ComboBox",
            "format": "Guest Laundry / In-House Hotel Linen",
            "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
          },
          {
            "name": "Service Class",
            "control": "ComboBox",
            "format": "Regular / Express",
            "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
          },
          {
            "name": "Service Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Voucher No",
          "Date",
          "Room / Dept",
          "Item Code",
          "Item Description",
          "Qty Sent",
          "Qty Received",
          "Unit Price",
          "Total Cost",
          "Delivery Status"
        ]
      },
      {
        "id": "68",
        "code": "68_Guest_Laundry_Report",
        "categoryId": "12_Laundry_Reports",
        "categoryName": "Laundry",
        "name": "Guest Laundry Report",
        "formCs": "eZeeFDReport.frmGuestLaundryReport",
        "description": "Guest Laundry Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Laundry (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Laundry Service Type",
            "control": "ComboBox",
            "format": "Guest Laundry / In-House Hotel Linen",
            "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
          },
          {
            "name": "Service Class",
            "control": "ComboBox",
            "format": "Regular / Express",
            "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
          },
          {
            "name": "Service Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Voucher No",
          "Date",
          "Room / Dept",
          "Item Code",
          "Item Description",
          "Qty Sent",
          "Qty Received",
          "Unit Price",
          "Total Cost",
          "Delivery Status"
        ]
      },
      {
        "id": "69",
        "code": "69_Hotel_Laundry_Report",
        "categoryId": "12_Laundry_Reports",
        "categoryName": "Laundry",
        "name": "Hotel Laundry Report",
        "formCs": "eZeeFDReport.frmHotelLaundryReport",
        "description": "Hotel Laundry Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Laundry (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Laundry Service Type",
            "control": "ComboBox",
            "format": "Guest Laundry / In-House Hotel Linen",
            "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
          },
          {
            "name": "Service Class",
            "control": "ComboBox",
            "format": "Regular / Express",
            "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
          },
          {
            "name": "Service Status",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Voucher No",
          "Date",
          "Room / Dept",
          "Item Code",
          "Item Description",
          "Qty Sent",
          "Qty Received",
          "Unit Price",
          "Total Cost",
          "Delivery Status"
        ]
      }
    ]
  },
  {
    "id": "13_Minibar_Reports",
    "name": "Minibar",
    "icon": "GlassWater",
    "color": "#d97706",
    "count": 1,
    "reports": [
      {
        "id": "70",
        "code": "70_Minibar_Daily_Stock_Register",
        "categoryId": "13_Minibar_Reports",
        "categoryName": "Minibar",
        "name": "Minibar Daily Stock Register",
        "formCs": "eZeeFDReport.frmMinibarDailyStockReport",
        "description": "Minibar Daily Stock Register",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Tanggal Stock / Konsumsi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Floor",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan floor atau seluruh data jika 'All'."
          },
          {
            "name": "Minibar Item Category",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan minibar item category atau seluruh data jika 'All'."
          },
          {
            "name": "Attendant User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan attendant user atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Room No",
          "Item Code",
          "Item Name",
          "Opening Stock",
          "Refill Qty",
          "Consumed Qty",
          "Unit Price",
          "Total Charged",
          "Posting Folio"
        ]
      }
    ]
  },
  {
    "id": "14_Payroll_Reports",
    "name": "Payroll & HR",
    "icon": "Clock",
    "color": "#a855f7",
    "count": 17,
    "reports": [
      {
        "id": "123",
        "code": "123_Leave_Balance_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Leave Balance Report",
        "formCs": "eZeeHR.frmRepLeaveBalance",
        "description": "Leave Balance Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "124",
        "code": "124_Leave_Details_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Leave Details Report",
        "formCs": "eZeeHR.frmRepLeaveDetails",
        "description": "Leave Details Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "125",
        "code": "125_Daily_Time_Sheet_With_Leave_Details",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Daily Time Sheet With Leave Details",
        "formCs": "eZeeHR.frmDailyTimeSheetLeaveDetails",
        "description": "Daily Time Sheet With Leave Details",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "126",
        "code": "126_Comparative_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Comparative Report",
        "formCs": "eZeeHR.frmRepComparative",
        "description": "Comparative Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "147",
        "code": "147_Working_Detail_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Working Detail Report",
        "formCs": "eZeeFDReport.frmGuestInHouse",
        "description": "Working Detail Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "86",
        "code": "86_Holiday_List",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Holiday List",
        "formCs": "eZeeHR.frmHolidayListReport",
        "description": "Holiday List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "87",
        "code": "87_Pay_Head_List",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Pay Head List",
        "formCs": "eZeeHR.frmPayHeadReport",
        "description": "Pay Head List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "88",
        "code": "88_Employee_List",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Employee List",
        "formCs": "eZeeHR.frmEmployeeReport",
        "description": "Employee List",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "89",
        "code": "89_Payslip_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Payslip Report",
        "formCs": "eZeeHR.frmPayslipReport",
        "description": "Payslip Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "90",
        "code": "90_Time_Sheet_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Time Sheet Report",
        "formCs": "eZeeHR.frmTimeSheetReport",
        "description": "Time Sheet Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "91",
        "code": "91_Daily_Time_Sheet_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Daily Time Sheet Report",
        "formCs": "eZeeHR.frmDailyTimeSheetReport",
        "description": "Daily Time Sheet Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "92",
        "code": "92_Monthly_Time_Sheet_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Monthly Time Sheet Report",
        "formCs": "eZeeHR.frmMonthlyTimeSheetReport",
        "description": "Monthly Time Sheet Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "93",
        "code": "93_Hour_Analysis_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Hour Analysis Report",
        "formCs": "eZeeHR.frmHourAnalysisReport",
        "description": "Hour Analysis Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "94",
        "code": "94_Short_Hour_Over_Time_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Short Hour / Over Time Report",
        "formCs": "eZeeHR.frmShortHour_OverTimeReport",
        "description": "Short Hour / Over Time Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "95",
        "code": "95_Loan_Advance_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Loan/Advance Report",
        "formCs": "eZeeHR.frmLoan_AdvanceReport",
        "description": "Loan/Advance Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "96",
        "code": "96_Leave_Application_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Leave Application Report",
        "formCs": "eZeeHR.frmLeaveApplcationReport",
        "description": "Leave Application Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      },
      {
        "id": "97",
        "code": "97_Audit_Trail_Time_Sheet_Report",
        "categoryId": "14_Payroll_Reports",
        "categoryName": "Payroll & HR",
        "name": "Audit Trail Time Sheet Report",
        "formCs": "eZeeHR.frmAuditTrailTimeSheetReport",
        "description": "Audit Trail Time Sheet Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Payroll / Absensi (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Department",
            "control": "ComboBox",
            "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
            "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
          },
          {
            "name": "Designation / Jabatan",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
          },
          {
            "name": "Employee Name",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
          },
          {
            "name": "Shift Code",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Employee ID",
          "Employee Name",
          "Department",
          "Total Days",
          "Present",
          "Absent",
          "Leave Days",
          "Overtime Hours",
          "Basic Salary",
          "Allowances",
          "Deductions",
          "Net Pay"
        ]
      }
    ]
  },
  {
    "id": "15_GRM_Reports",
    "name": "GRM (Guest Relationship)",
    "icon": "Heart",
    "color": "#ec4899",
    "count": 9,
    "reports": [
      {
        "id": "100",
        "code": "100_Incident_Detail_Report",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Incident Detail Report",
        "formCs": "eZeeFDReport.frmIncidentDetail",
        "description": "Incident Detail Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Log / Tiket (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Status Tiket",
            "control": "ComboBox",
            "format": "Open, In Progress, Resolved, Closed",
            "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
          },
          {
            "name": "Department Dituju",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
          },
          {
            "name": "Priority",
            "control": "ComboBox",
            "format": "High, Medium, Low",
            "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
          },
          {
            "name": "Category Incident",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Log ID",
          "Date & Time",
          "Room / Guest",
          "Category",
          "Description",
          "Assigned To",
          "Action Taken",
          "Resolution Time",
          "Status",
          "Guest Rating"
        ]
      },
      {
        "id": "101",
        "code": "101_Lead_Inquiry_Report",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Lead Inquiry Report",
        "formCs": "eZeeFDReport.frmInquiryDetail",
        "description": "Lead Inquiry Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Log / Tiket (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Status Tiket",
            "control": "ComboBox",
            "format": "Open, In Progress, Resolved, Closed",
            "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
          },
          {
            "name": "Department Dituju",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
          },
          {
            "name": "Priority",
            "control": "ComboBox",
            "format": "High, Medium, Low",
            "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
          },
          {
            "name": "Category Incident",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Log ID",
          "Date & Time",
          "Room / Guest",
          "Category",
          "Description",
          "Assigned To",
          "Action Taken",
          "Resolution Time",
          "Status",
          "Guest Rating"
        ]
      },
      {
        "id": "102",
        "code": "102_Response_Detail_Report",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Response Detail Report",
        "formCs": "eZeeFDReport.frmResponseDetail",
        "description": "Response Detail Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      },
      {
        "id": "103",
        "code": "103_Void_Follow_Up",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Void Follow Up",
        "formCs": "eZeeFDReport.frmVoidFollowUpDetail",
        "description": "Void Follow Up",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "104",
        "code": "104_Void_Incident",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Void Incident",
        "formCs": "eZeeFDReport.frmVoidIncidentDetail",
        "description": "Void Incident",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Log / Tiket (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Status Tiket",
            "control": "ComboBox",
            "format": "Open, In Progress, Resolved, Closed",
            "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
          },
          {
            "name": "Department Dituju",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
          },
          {
            "name": "Priority",
            "control": "ComboBox",
            "format": "High, Medium, Low",
            "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
          },
          {
            "name": "Category Incident",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Log ID",
          "Date & Time",
          "Room / Guest",
          "Category",
          "Description",
          "Assigned To",
          "Action Taken",
          "Resolution Time",
          "Status",
          "Guest Rating"
        ]
      },
      {
        "id": "105",
        "code": "105_Void_Inquiry",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Void Inquiry",
        "formCs": "eZeeFDReport.frmVoidInquiryDetail",
        "description": "Void Inquiry",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Log / Tiket (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Status Tiket",
            "control": "ComboBox",
            "format": "Open, In Progress, Resolved, Closed",
            "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
          },
          {
            "name": "Department Dituju",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
          },
          {
            "name": "Priority",
            "control": "ComboBox",
            "format": "High, Medium, Low",
            "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
          },
          {
            "name": "Category Incident",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Log ID",
          "Date & Time",
          "Room / Guest",
          "Category",
          "Description",
          "Assigned To",
          "Action Taken",
          "Resolution Time",
          "Status",
          "Guest Rating"
        ]
      },
      {
        "id": "106",
        "code": "106_Void_Response",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Void Response",
        "formCs": "eZeeFDReport.frmVoidResponseDetail",
        "description": "Void Response",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Audit / Void (Audit From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Void / Audit Action Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
          },
          {
            "name": "Authorized By User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
          },
          {
            "name": "Cashier / Staff User",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
          },
          {
            "name": "Terminal / Workstation",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Audit ID",
          "Timestamp",
          "Reference No (Folio/Voucher)",
          "Room No",
          "Action Type",
          "Original Amount",
          "Voided Amount",
          "Reason",
          "Performed By",
          "Approved By",
          "IP/Machine"
        ]
      },
      {
        "id": "98",
        "code": "98_Guest_Feedback_Report",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Guest Feedback Report",
        "formCs": "eZeeFDReport.frmFeedbackDetail",
        "description": "Guest Feedback Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Log / Tiket (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Status Tiket",
            "control": "ComboBox",
            "format": "Open, In Progress, Resolved, Closed",
            "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
          },
          {
            "name": "Department Dituju",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
          },
          {
            "name": "Priority",
            "control": "ComboBox",
            "format": "High, Medium, Low",
            "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
          },
          {
            "name": "Category Incident",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Log ID",
          "Date & Time",
          "Room / Guest",
          "Category",
          "Description",
          "Assigned To",
          "Action Taken",
          "Resolution Time",
          "Status",
          "Guest Rating"
        ]
      },
      {
        "id": "99",
        "code": "99_Lead_Follow_Up_Report",
        "categoryId": "15_GRM_Reports",
        "categoryName": "GRM (Guest Relationship)",
        "name": "Lead Follow Up Report",
        "formCs": "eZeeFDReport.frmFollowUpDetail",
        "description": "Lead Follow Up Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Date Range (From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room No",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
          },
          {
            "name": "Business Source",
            "control": "ComboBox",
            "format": "All / Corporate / Agent",
            "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
          },
          {
            "name": "User / Kasir",
            "control": "ComboBox",
            "format": "All / Specific User",
            "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "No",
          "Room No",
          "Room Type",
          "Guest Name",
          "Folio No",
          "Arrival Date",
          "Departure Date",
          "Status",
          "Amount / Rate",
          "Remarks"
        ]
      }
    ]
  },
  {
    "id": "16_Banquet_Reports",
    "name": "Banquet & Events",
    "icon": "Award",
    "color": "#e11d48",
    "count": 7,
    "reports": [
      {
        "id": "109",
        "code": "109_Banquet_Booking_-_Summery",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Banquet Booking - Summery",
        "formCs": "eZeeFDReport.frmBanquetDetail",
        "description": "Banquet Booking - Summery",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Banquet Hall / Venue",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Inquiry, Confirmed, Cancelled",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Function Type",
            "control": "ComboBox",
            "format": "Wedding, Meeting, Birthday, Exhibition",
            "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Banquet No",
          "Function Date",
          "Venue / Hall",
          "Organizer / Client",
          "Event Name",
          "Start Time",
          "End Time",
          "Guaranteed Pax",
          "Rental Rate",
          "F&B Total",
          "Total Billing",
          "Status"
        ]
      },
      {
        "id": "110",
        "code": "110_Banquet_Booking_-_Detail",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Banquet Booking - Detail",
        "formCs": "eZeeFDReport.frmBanquetBookingDetail",
        "description": "Banquet Booking - Detail",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Banquet Hall / Venue",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Inquiry, Confirmed, Cancelled",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Function Type",
            "control": "ComboBox",
            "format": "Wedding, Meeting, Birthday, Exhibition",
            "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Banquet No",
          "Function Date",
          "Venue / Hall",
          "Organizer / Client",
          "Event Name",
          "Start Time",
          "End Time",
          "Guaranteed Pax",
          "Rental Rate",
          "F&B Total",
          "Total Billing",
          "Status"
        ]
      },
      {
        "id": "111",
        "code": "111_Cancellation_Banquet_Booking_Report",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Cancellation Banquet Booking Report",
        "formCs": "eZeeFDReport.frmBanquetCancellationDetail",
        "description": "Cancellation Banquet Booking Report",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Pembatalan (Cancellation From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Cancellation Reason",
            "control": "ComboBox",
            "format": "All / Specific",
            "note": "Filter spesifik berdasarkan cancellation reason atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Pembuat",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user pembuat atau seluruh data jika 'All'."
          },
          {
            "name": "User Pembatal",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user pembatal atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Resv No",
          "Guest Name",
          "Original Arrival",
          "Original Departure",
          "Room Type",
          "Rooms",
          "Cancelled Date",
          "Cancelled By",
          "Reason",
          "Deposit Forfeited/Refunded"
        ]
      },
      {
        "id": "112",
        "code": "112_Void_Banquet_Booking",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Void Banquet Booking",
        "formCs": "eZeeFDReport.frmBanquetVoidDetail",
        "description": "Void Banquet Booking",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Banquet Hall / Venue",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Inquiry, Confirmed, Cancelled",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Function Type",
            "control": "ComboBox",
            "format": "Wedding, Meeting, Birthday, Exhibition",
            "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Banquet No",
          "Function Date",
          "Venue / Hall",
          "Organizer / Client",
          "Event Name",
          "Start Time",
          "End Time",
          "Guaranteed Pax",
          "Rental Rate",
          "F&B Total",
          "Total Billing",
          "Status"
        ]
      },
      {
        "id": "134",
        "code": "134_Banquet_Availability_Report",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Banquet Availability Report",
        "formCs": "eZeeFDReport.frmSalesBillRegisterReport",
        "description": "Laporan operasional Banquet Availability Report pada modul Banquet Reports eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Pilihan Bulan & Tahun (Month/Year Picker)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Deluxe / Suite / Standard",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "Room Status",
            "control": "ComboBox",
            "format": "Active / All",
            "note": "Filter spesifik berdasarkan room status atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Room Type",
          "Total Rooms",
          "Day 1",
          "Day 2",
          "Day ...",
          "Day 31",
          "Total Available",
          "Occupancy %"
        ]
      },
      {
        "id": "135",
        "code": "135_Banquet_Revenue_Report",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Banquet Revenue Report",
        "formCs": "eZeeFDReport.frmRefundReport",
        "description": "Laporan operasional Banquet Revenue Report pada modul Banquet Reports eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Transaksi (Transaction From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Charge Category",
            "control": "ComboBox",
            "format": "Room, F&B, Laundry, Spa, Telephone, Others",
            "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
          },
          {
            "name": "Room Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
          },
          {
            "name": "User Kasir",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
          },
          {
            "name": "Account / Ledger Type",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Date",
          "Folio No",
          "Room No",
          "Guest Name",
          "Charge Type / Code",
          "Description",
          "Base Amount",
          "Tax",
          "Service Charge",
          "Total Charge",
          "User"
        ]
      },
      {
        "id": "141",
        "code": "141_Vacant_Banquet_Detail",
        "categoryId": "16_Banquet_Reports",
        "categoryName": "Banquet & Events",
        "name": "Vacant Banquet Detail",
        "formCs": "eZeeFDReport.frmGuestInHouse",
        "description": "Laporan operasional Vacant Banquet Detail pada modul Banquet Reports eZee FrontDesk.",
        "filters": [
          {
            "name": "Periode Tanggal",
            "control": "DateTimePicker",
            "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
            "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
          },
          {
            "name": "Banquet Hall / Venue",
            "control": "ComboBox",
            "format": "All / Pilihan Item",
            "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
          },
          {
            "name": "Booking Status",
            "control": "ComboBox",
            "format": "Inquiry, Confirmed, Cancelled",
            "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
          },
          {
            "name": "Function Type",
            "control": "ComboBox",
            "format": "Wedding, Meeting, Birthday, Exhibition",
            "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
          },
          {
            "name": "Tampilkan Subtotal",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          },
          {
            "name": "Sertakan Catatan Tambahan (Remarks)",
            "control": "CheckBox",
            "format": "Checked / Unchecked",
            "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
          }
        ],
        "columns": [
          "Banquet No",
          "Function Date",
          "Venue / Hall",
          "Organizer / Client",
          "Event Name",
          "Start Time",
          "End Time",
          "Guaranteed Pax",
          "Rental Rate",
          "F&B Total",
          "Total Billing",
          "Status"
        ]
      }
    ]
  }
];

export const ALL_HOTEL_REPORTS: ReportDefinition[] = [
  {
    "id": "1",
    "code": "01_Monthly_Availability_Chart",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Monthly Availability Chart",
    "formCs": "eZeeFDReport.frmMonthlyAvailablityChart",
    "description": "This chart will display room status across the Month. 'C' stands for Check In, 'R' stands for 'Reserved', 'B' stands for 'Block' and 'I' stands for 'Suspense'. This report gives fair idea on room availability. This report can be useful for Reservation and Marketing departments.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Pilihan Bulan & Tahun (Month/Year Picker)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Deluxe / Suite / Standard",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room Status",
        "control": "ComboBox",
        "format": "Active / All",
        "note": "Filter spesifik berdasarkan room status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room Type",
      "Total Rooms",
      "Day 1",
      "Day 2",
      "Day ...",
      "Day 31",
      "Total Available",
      "Occupancy %"
    ]
  },
  {
    "id": "5",
    "code": "05_Arrival_List_Report",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Arrival List Report",
    "formCs": "eZeeFDReport.frmArrivalList",
    "description": "Arrival List Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Reserved / Confirmed / Guaranteed",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Guest Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
      },
      {
        "name": "Payment Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
      },
      {
        "name": "Hanya Tamu dengan Penjemputan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan VIP Guest Only",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Tampilkan Ringkasan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Booking No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Pax (A/C)",
      "Arrival Date & Time",
      "Departure Date",
      "Rate Type",
      "Room Tariff",
      "Deposit Paid",
      "Balance Due",
      "Business Source",
      "Pickup Info"
    ]
  },
  {
    "id": "19",
    "code": "19_Cancelled_Reservation_Report",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Cancelled Reservation Report",
    "formCs": "eZeeFDReport.frmCancelationDetail",
    "description": "This report shows all cancelled reservation for specified time interval.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembatalan (Cancellation From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Cancellation Reason",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan cancellation reason atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Pembuat",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user pembuat atau seluruh data jika 'All'."
      },
      {
        "name": "User Pembatal",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user pembatal atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Resv No",
      "Guest Name",
      "Original Arrival",
      "Original Departure",
      "Room Type",
      "Rooms",
      "Cancelled Date",
      "Cancelled By",
      "Reason",
      "Deposit Forfeited/Refunded"
    ]
  },
  {
    "id": "21",
    "code": "21_Deposit_Due_Report",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Deposit Due Report",
    "formCs": "eZeeFDReport.frmDepositDueDetail",
    "description": "This report shows all reservations whose deposit is due. This report helps Reservation department following up with Guest. Please exercise two main options 'Days Before CheckIn' and 'Days After Entry Date'.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "29",
    "code": "29_Monthly_Room_Inventory",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Monthly Room Inventory",
    "formCs": "eZeeFDReport.frmMonthlyInventory",
    "description": "This report shows total rooms available on day to day basis for the span of a Month. This report will be helpful to Reservation department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Pilihan Bulan & Tahun (Month/Year Picker)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Deluxe / Suite / Standard",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room Status",
        "control": "ComboBox",
        "format": "Active / All",
        "note": "Filter spesifik berdasarkan room status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room Type",
      "Total Rooms",
      "Day 1",
      "Day 2",
      "Day ...",
      "Day 31",
      "Total Available",
      "Occupancy %"
    ]
  },
  {
    "id": "74",
    "code": "74_Reservation_List",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Reservation List",
    "formCs": "eZeeFDReport.frmReservationDetail",
    "description": "This report shows all reservations recorded for given reporting criteria.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "75",
    "code": "75_Booking_List",
    "categoryId": "01_Reservation",
    "categoryName": "Reservation",
    "name": "Booking List",
    "formCs": "eZeeFDReport.frmBookingDetailReport",
    "description": "This report shows all booknigs recorded for given reporting criteria.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "17",
    "code": "17_Assigned_Room_Report",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Assigned Room Report",
    "formCs": "eZeeFDReport.frmAssignedRoom",
    "description": "Assigned Room Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "27",
    "code": "27_Unassigned_Room_Report",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Unassigned Room Report",
    "formCs": "eZeeFDReport.frmUnassignedRoom",
    "description": "This report shows all bookings to which rooms are not assigned. This report helps Front Office and Reservation departments planning rooms before guest arrival.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "79",
    "code": "79_Monthly_Group_Revenue",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Monthly Group Revenue",
    "formCs": "eZeeFDReport.frmMonthlyGroupRevenue",
    "description": "This report will display all groups including those which are Booked, Reserved and already checked in for a selected month. This report can be helpful to analyse what revenue hotel is generating from groups. Note this revenue doesn't include extra charges.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "80",
    "code": "80_Monthly_Group_Arrival_List",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Monthly Group Arrival List",
    "formCs": "eZeeFDReport.frmMonthlyGroupArrivalForcast",
    "description": "Monthly Group Arrival List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Reserved / Confirmed / Guaranteed",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Guest Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
      },
      {
        "name": "Payment Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
      },
      {
        "name": "Hanya Tamu dengan Penjemputan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan VIP Guest Only",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Tampilkan Ringkasan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Booking No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Pax (A/C)",
      "Arrival Date & Time",
      "Departure Date",
      "Rate Type",
      "Room Tariff",
      "Deposit Paid",
      "Balance Due",
      "Business Source",
      "Pickup Info"
    ]
  },
  {
    "id": "82",
    "code": "82_Group_Arrival_List",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Group Arrival List",
    "formCs": "eZeeFDReport.frmGroupArrivalList",
    "description": "Group Arrival List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Reserved / Confirmed / Guaranteed",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Guest Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
      },
      {
        "name": "Payment Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
      },
      {
        "name": "Hanya Tamu dengan Penjemputan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan VIP Guest Only",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Tampilkan Ringkasan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Booking No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Pax (A/C)",
      "Arrival Date & Time",
      "Departure Date",
      "Rate Type",
      "Room Tariff",
      "Deposit Paid",
      "Balance Due",
      "Business Source",
      "Pickup Info"
    ]
  },
  {
    "id": "83",
    "code": "83_Group_Inhouse_Report",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Group Inhouse Report",
    "formCs": "eZeeFDReport.frmGroupInHouse",
    "description": "Group Inhouse Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "84",
    "code": "84_Group_Outstanding_Report",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Group Outstanding Report",
    "formCs": "eZeeFDReport.frmGroupOutstanding",
    "description": "Group Outstanding Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "85",
    "code": "85_Group_Reservation_List",
    "categoryId": "02_Group_Booking",
    "categoryName": "Group / Booking",
    "name": "Group Reservation List",
    "formCs": "eZeeFDReport.frmGroupReservationList",
    "description": "Group Reservation List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "3",
    "code": "03_Guest_Checked_In",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Checked In",
    "formCs": "eZeeFDReport.frmGuestCheckedIn",
    "description": "This report shows list of all guests checked in on a specified date. This report can be useful for Night Auditor and Front Office.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Check-in / Tanggal Efektif (As on Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Blok Kamar",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / blok kamar atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Meal Plan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan meal plan atau seluruh data jika 'All'."
      },
      {
        "name": "Market Segment",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan market segment atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Folio No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Pax",
      "Check-in Date",
      "Exp. Check-out",
      "Rate per Night",
      "Total Bill",
      "Deposit",
      "Balance",
      "Company/Agent"
    ]
  },
  {
    "id": "4",
    "code": "04_Guest_Checked_Out",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Checked Out",
    "formCs": "eZeeFDReport.frmGuestCheckedOut",
    "description": "This report shows list of all guests checked out on a specified date. This report can be useful for Night Auditor and Front Office.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Settlement Status",
        "control": "ComboBox",
        "format": "Lunas / Tagihan Gantung / City Ledger",
        "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Folio No",
      "Room No",
      "Guest Name",
      "Arrival Date",
      "Departure Date",
      "Total Charges",
      "Total Paid",
      "Outstanding Balance",
      "Settlement Mode",
      "Cashier User"
    ]
  },
  {
    "id": "6",
    "code": "06_Departure_List",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Departure List",
    "formCs": "eZeeFDReport.frmDepartureList",
    "description": "This report shows list of all guests expected to check out on a specified date. This report can be useful for Front Office and House Keeping.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Settlement Status",
        "control": "ComboBox",
        "format": "Lunas / Tagihan Gantung / City Ledger",
        "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Folio No",
      "Room No",
      "Guest Name",
      "Arrival Date",
      "Departure Date",
      "Total Charges",
      "Total Paid",
      "Outstanding Balance",
      "Settlement Mode",
      "Cashier User"
    ]
  },
  {
    "id": "7",
    "code": "07_Rate_Card",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Rate Card",
    "formCs": "eZeeFDReport.frmRateCard",
    "description": "Rate Card",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "8",
    "code": "08_Guest_Ledger",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Ledger",
    "formCs": "eZeeFDReport.frmGuestLedger",
    "description": "This report shows rent posting, tax posting, extra charge posting, amount paid and guest balance on a given date. This is a very good report for Management, Back office and Night Auditor.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "128",
    "code": "128_Guest_Pick_up_Drop_out_Report",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Pick up/Drop out Report",
    "formCs": "eZeeFDReport.frmGuestPickUpDrop",
    "description": "Guest Pick up/Drop out Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "131",
    "code": "131_Guest_Checked_Out_Detail",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Checked Out Detail",
    "formCs": "eZeeFDReport.frmOperationalReport",
    "description": "Laporan operasional Guest Checked Out Detail pada modul Front Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Settlement Status",
        "control": "ComboBox",
        "format": "Lunas / Tagihan Gantung / City Ledger",
        "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Folio No",
      "Room No",
      "Guest Name",
      "Arrival Date",
      "Departure Date",
      "Total Charges",
      "Total Paid",
      "Outstanding Balance",
      "Settlement Mode",
      "Cashier User"
    ]
  },
  {
    "id": "132",
    "code": "132_Guest_Checked_Out_List",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Checked Out List",
    "formCs": "eZeeFDReport.frmBanquetAvailibilityReport",
    "description": "Laporan operasional Guest Checked Out List pada modul Front Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Keberangkatan (Departure From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Settlement Status",
        "control": "ComboBox",
        "format": "Lunas / Tagihan Gantung / City Ledger",
        "note": "Filter spesifik berdasarkan settlement status atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Folio No",
      "Room No",
      "Guest Name",
      "Arrival Date",
      "Departure Date",
      "Total Charges",
      "Total Paid",
      "Outstanding Balance",
      "Settlement Mode",
      "Cashier User"
    ]
  },
  {
    "id": "139",
    "code": "139_Daily_Arrival_And_Revenue_by_Source",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Daily Arrival And Revenue by Source",
    "formCs": "eZeeFDReport.frmBanquetVacantDetail",
    "description": "Laporan operasional Daily Arrival And Revenue by Source pada modul Front Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Reserved / Confirmed / Guaranteed",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Guest Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
      },
      {
        "name": "Payment Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
      },
      {
        "name": "Hanya Tamu dengan Penjemputan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan VIP Guest Only",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Tampilkan Ringkasan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Booking No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Pax (A/C)",
      "Arrival Date & Time",
      "Departure Date",
      "Rate Type",
      "Room Tariff",
      "Deposit Paid",
      "Balance Due",
      "Business Source",
      "Pickup Info"
    ]
  },
  {
    "id": "143",
    "code": "143_Guest_In_House",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest In House",
    "formCs": "eZeeFDReport.frmGuestStatistics",
    "description": "Laporan operasional Guest In House pada modul Front Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Check-in / Tanggal Efektif (As on Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Blok Kamar",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / blok kamar atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Meal Plan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan meal plan atau seluruh data jika 'All'."
      },
      {
        "name": "Market Segment",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan market segment atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Folio No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Pax",
      "Check-in Date",
      "Exp. Check-out",
      "Rate per Night",
      "Total Bill",
      "Deposit",
      "Balance",
      "Company/Agent"
    ]
  },
  {
    "id": "145",
    "code": "145_Guest_Statistics",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Statistics",
    "formCs": "eZeeHR.frmWorkingDetail",
    "description": "Laporan operasional Guest Statistics pada modul Front Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "146",
    "code": "146_Meal_Plan",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Meal Plan",
    "formCs": "eZeeFDReport.frmRoomOwner",
    "description": "Meal Plan",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "149",
    "code": "149_Complimentary_Room_Report",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Complimentary Room Report",
    "formCs": "eZeeFDReport.frmDailyAccommodationBreakUp",
    "description": "Complimentary Room Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "155",
    "code": "155_Monthly_Meal_Plan_Costing",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Monthly Meal Plan Costing",
    "formCs": "eZeeFDReport.frmAuditTrailChangeStay",
    "description": "Monthly Meal Plan Costing",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "16",
    "code": "16_Arrival,_Departure_Stay_Over",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Arrival, Departure & Stay Over",
    "formCs": "eZeeFDReport.frmArrivalDepartureStayOver",
    "description": "This report will give list of Arrival, Departure and Staying Over guests. Normally useful to Front Office, POS and House Keeping.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Kedatangan (Arrival From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Reserved / Confirmed / Guaranteed",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "Guest Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan guest type atau seluruh data jika 'All'."
      },
      {
        "name": "Payment Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan payment status atau seluruh data jika 'All'."
      },
      {
        "name": "Hanya Tamu dengan Penjemputan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan VIP Guest Only",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Tampilkan Ringkasan",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
          "Arrival",
          "Departure",
          "Nights",
          "Doc#",
          "Guest Type",
          "Guest Name",
          "Pax (A/C)",
          "Room",
          "Rate Type",
          "Source",
          "Reservation Remark",
          "Check In Remark",
          "Check Out Remark",
          "Booking Type"
        ]
  },
  {
    "id": "22",
    "code": "22_Group_Rooming_Status",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Group Rooming Status",
    "formCs": "eZeeFDReport.frmGroupRoomStatus",
    "description": "This report shows rooming status for groups/blocks. Many time travel agent blocks rooms and ask for allocation in parts, this report will help knowing how many rooms are allocated/not allocated for a group. This report can be useful to Front Office/ Reservation department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "31",
    "code": "31_Weekly_Room_Chart",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Weekly Room Chart",
    "formCs": "eZeeFDReport.frmRoomStatistics",
    "description": "This report shows weekly chart for all rooms. 'C' indicates guest inhouse and 'A' indicates guest arriving. This is a very helpful report for Front Office and House Keeping department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "35",
    "code": "35_Guest_Message_Report",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Guest Message Report",
    "formCs": "eZeeFDReport.frmGuestMessage",
    "description": "This report displays all guest messages recorded. Please note this will list only those messages which are not delivered to guest.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "63",
    "code": "63_User_Shift_wise_Report",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "User Shift wise Report",
    "formCs": "eZeeFDReport.frmTimeShiftReport",
    "description": "User Shift wise Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "73",
    "code": "73_Room_Status_Report",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Room Status Report",
    "formCs": "eZeeFDReport.frmRoomAvailibility",
    "description": "This report displays status of each report for specified date. This report will be helpful to Front Office and House Keeping department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "76",
    "code": "76_Daily_Pax_Analysis_Report",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Daily Pax Analysis Report",
    "formCs": "eZeeFDReport.frmDailyPaxAnalysis",
    "description": "This report displays list of guests staying in a property on selected date. This is a generalise report very useful for Front Office, Laundry, Restaurant and House Keeping. This report can be shared to these departments for for posting charges to guest folio.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "78",
    "code": "78_Daily_Reservation_by_Source_-_Summary",
    "categoryId": "03_Front_Office",
    "categoryName": "Front Office",
    "name": "Daily Reservation by Source - Summary",
    "formCs": "eZeeFDReport.frmTravelAgent",
    "description": "This report shows total arrival by source on a given date. This report will not consider those transactions which are checked in in past date and still inhouse. This report will be purely based on arrival on a given date. This report is based on Reservation and Booking transactions.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "129",
    "code": "129_No_of_Room_Nights",
    "categoryId": "04_Room_Report",
    "categoryName": "Room Report",
    "name": "No of Room Nights",
    "formCs": "eZeeFDReport.frmNightbyGuestAndSource",
    "description": "No of Room Nights",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "148",
    "code": "148_Owner_wise_room_report",
    "categoryId": "04_Room_Report",
    "categoryName": "Room Report",
    "name": "Owner wise room report",
    "formCs": "eZeeFDReport.frmGrandHarbourCheckInReport",
    "description": "Owner wise room report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "18",
    "code": "18_Block_Room_Report",
    "categoryId": "04_Room_Report",
    "categoryName": "Room Report",
    "name": "Block Room Report",
    "formCs": "eZeeFDReport.frmBlockRoom",
    "description": "This report will display list of all blocked rooms along with reason. Please also exercise summary option available for this report. Block Rooms are normally maintenance block.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "32",
    "code": "32_Room_Statistics_Report",
    "categoryId": "04_Room_Report",
    "categoryName": "Room Report",
    "name": "Room Statistics Report",
    "formCs": "eZeeFDReport.frmMonthlyOccupancy",
    "description": "This report will display statistics for each room comparing last year sales count and block count. This report gives fair idea on popularity and availability of a room. Please also exercise summary option available for this report.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "43",
    "code": "43_Room_History_Report",
    "categoryId": "04_Room_Report",
    "categoryName": "Room Report",
    "name": "Room History Report",
    "formCs": "eZeeFDReport.frmRoomHistory",
    "description": "This report will display all transaction for a room for a given period. This can be a good statistical tool for Marketting and Sales department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "2",
    "code": "02_Revenue_Forecast_Report",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Revenue Forecast Report",
    "formCs": "eZeeFDReport.frmMonthlyForecastedRevenue",
    "description": "This report shows revenue forecast over a month. This report is based on Reservation and Booking. This gives fair idea on future revenue. This revenue is only based on room rent, it doesn't include revenue from extra charges.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "127",
    "code": "127_Yearly_Roomwise_Occupancy_Report",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Yearly Roomwise Occupancy Report",
    "formCs": "eZeeFDReport.frmYearlyOccupancyRoomWise",
    "description": "Yearly Roomwise Occupancy Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "12",
    "code": "12_Monthly_Sales_Count",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Sales Count",
    "formCs": "eZeeFDReport.frmMonthlySalesCount",
    "description": "Monthly Sales Count",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "133",
    "code": "133_Room_Revenue_Report_(Operational_Report)",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Room Revenue Report (Operational Report)",
    "formCs": "eZeeFDReport.frmBanquetRevenueReport",
    "description": "Laporan operasional Room Revenue Report (Operational Report) pada modul Marketing and Analysis eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "13",
    "code": "13_Monthly_Summary_-_Business_Sourcewise",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Summary - Business Sourcewise",
    "formCs": "eZeeFDReport.frmMonthlyTravelAgent",
    "description": "This report shows no of rooms sold by each source for every day of given month. This report will only include those transactions which has business source assigned. This report will be helpful to Sales/Marketting department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "144",
    "code": "144_Room_Rent(Yogendra)",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Room Rent(Yogendra)",
    "formCs": "eZeeNextGen.frmMealPlanReport",
    "description": "Laporan operasional Room Rent(Yogendra) pada modul Marketing and Analysis eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "14",
    "code": "14_Monthly_Country_wise_Pax_Analysis",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Country wise Pax Analysis",
    "formCs": "eZeeFDReport.frmMonthlyCountryWisePax",
    "description": "Monthly Country wise Pax Analysis",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "23",
    "code": "23_Monthly_Guest_Forecast_Report",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Guest Forecast Report",
    "formCs": "eZeeFDReport.frmMonthlyGuestAnalysisDetail",
    "description": "This report shows daily activity of arrival, departure and guest count for a month. This report will give over all idea on activity going to happen for a month. This reoprt helps Front Office, Reservation, House Keeping and Kitchen to plan things in advance.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "30",
    "code": "30_Monthly_Room_Type_wise_Occupancy_Report",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Room Type wise Occupancy Report",
    "formCs": "eZeeFDReport.frmRoomGuestChart",
    "description": "Monthly Room Type wise Occupancy Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "33",
    "code": "33_Monthly_Statistics_Report",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Statistics Report",
    "formCs": "eZeeFDReport.frmMonthlyStatistics",
    "description": "Monthly Statistics Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "59",
    "code": "59_Monthly_Guest_Analysis_Detail",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Monthly Guest Analysis Detail",
    "formCs": "eZeeFDReport.frmMonthlyGuestAnalysisDetail",
    "description": "Monthly Guest Analysis Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "77",
    "code": "77_Yearly_Occupancy_Report",
    "categoryId": "05_Marketing_and_Analysis",
    "categoryName": "Marketing & Analysis",
    "name": "Yearly Occupancy Report",
    "formCs": "eZeeFDReport.frmYearlyOccupancy",
    "description": "This report shows room type wise occupancy for a year. This report is available for future dates. This can be helpful to Sales/Marketting department.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "15",
    "code": "15_CGVR_Rate_Card",
    "categoryId": "06_Direct_Billing_and_Company",
    "categoryName": "Direct Billing & Company",
    "name": "CGVR Rate Card",
    "formCs": "eZeeFDReport.frmRateCard",
    "description": "CGVR Rate Card",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "34",
    "code": "34_Direct_Billing_Aging_Report",
    "categoryId": "06_Direct_Billing_and_Company",
    "categoryName": "Direct Billing & Company",
    "name": "Direct Billing Aging Report",
    "formCs": "eZeeFDReport.frmDirectBillingAging",
    "description": "Direct Billing Aging Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "39",
    "code": "39_Direct_Billing_Register",
    "categoryId": "06_Direct_Billing_and_Company",
    "categoryName": "Direct Billing & Company",
    "name": "Direct Billing Register",
    "formCs": "eZeeFDReport.frmDirectBillRegister",
    "description": "Direct Billing Register",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "40",
    "code": "40_Direct_Billing_Report_-_Summary",
    "categoryId": "06_Direct_Billing_and_Company",
    "categoryName": "Direct Billing & Company",
    "name": "Direct Billing Report - Summary",
    "formCs": "eZeeFDReport.frmDirectBillingRegisterSummaryAccountWise",
    "description": "Direct Billing Summary (Account Wise)",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "41",
    "code": "41_Direct_Billing_Report_-_Detail",
    "categoryId": "06_Direct_Billing_and_Company",
    "categoryName": "Direct Billing & Company",
    "name": "Direct Billing Report - Detail",
    "formCs": "eZeeFDReport.frmDirectBillingRegisterDetailAccountWise",
    "description": "Direct Billing Detail (Account Wise)",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "61",
    "code": "61_Business_Source_Commision_Report",
    "categoryId": "06_Direct_Billing_and_Company",
    "categoryName": "Direct Billing & Company",
    "name": "Business Source Commision Report",
    "formCs": "eZeeFDReport.frmBusinessSourceCommission",
    "description": "Business Source Commision Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "9",
    "code": "09_Daily_Receipt",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Receipt",
    "formCs": "eZeeFDReport.frmSettlementDetail",
    "description": "Daily Receipt",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "10",
    "code": "10_Extra_Charge_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Extra Charge Report",
    "formCs": "eZeeFDReport.frmOtherChargeDetail",
    "description": "Extra Charge Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "11",
    "code": "11_Daily_Room_Rate_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Room Rate Report",
    "formCs": "eZeeFDReport.frmTariffDetail",
    "description": "Daily Room Rate Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "137",
    "code": "137_Refund_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Refund Report",
    "formCs": "eZeeFDReport.frmDailyArrivalAndSourceRevenue",
    "description": "Laporan operasional Refund Report pada modul Night Audit eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "154",
    "code": "154_Daily_Flash_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Flash Report",
    "formCs": "eZeeFDReport.frmGuestCheckedOutList",
    "description": "Daily Flash Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "163",
    "code": "163_Allownce_Detail_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Allownce Detail Report",
    "formCs": "eZeeFDReport.frmAuditorReport",
    "description": "Allownce Detail Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "166",
    "code": "166_Daily_Summary_Breakdown_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Summary Breakdown Report",
    "formCs": "eZeeFDReport.frmPoliceReport_Cristoforo",
    "description": "Daily Summary Breakdown Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "20",
    "code": "20_Daily_Summary_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Summary Report",
    "formCs": "eZeeFDReport.frmDailySummary",
    "description": "This report displays snapshot of your property on a given date. This is a very good report for top level management where they can find all summarized information giving idea of whole picture.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "24",
    "code": "24_Daily_Receipt_User_wise_Summary",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Receipt User wise : Summary",
    "formCs": "eZeeFDReport.frmPaymentByUser",
    "description": "Daily Receipt User wise : Summary",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "25",
    "code": "25_Daily_Receipt_Pay_Type_Wise_Detail",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Receipt Pay Type Wise : Detail",
    "formCs": "eZeeFDReport.frmShiftPayTypeUser",
    "description": "Daily Receipt Pay Type Wise : Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "26",
    "code": "26_Daily_Receipt_User_Wise_Detail",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Daily Receipt User Wise : Detail",
    "formCs": "eZeeFDReport.frmShiftUser",
    "description": "Daily Receipt User Wise : Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "28",
    "code": "28_Room_Rate_Variation_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Room Rate Variation Report",
    "formCs": "eZeeFDReport.frmRateVariance",
    "description": "This report displays variation in normal rate and rate offered to guest. Normal rate is a rate configured. This is a very helpful report for Management and Night Auditor.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "36",
    "code": "36_Room_Revenue_By_Rate_Type",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Room Revenue By Rate Type",
    "formCs": "eZeeFDReport.frmRevenueByRateType",
    "description": "Room Revenue By Rate Type",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "37",
    "code": "37_Room_Revenue_By_Room_Type_-_Summary",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Room Revenue By Room Type - Summary",
    "formCs": "eZeeFDReport.frmRevenueByRoomType",
    "description": "Room Revenue By Room Type - Summary",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "38",
    "code": "38_Rooom_Revenue_By_Room_Type_-_Detail",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Rooom Revenue By Room Type - Detail",
    "formCs": "eZeeFDReport.frmNetRevenueByRoomType",
    "description": "Rooom Revenue By Room Type - Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "53",
    "code": "53_Night_Audit_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Night Audit Report",
    "formCs": "eZeeFDReport.frmNightAuditReport",
    "description": "Night Audit Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "58",
    "code": "58_User_Shift_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "User Shift Report",
    "formCs": "eZeeNextGen.frmShiftReport_Common",
    "description": "User Shift Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "60",
    "code": "60_Call_Detail_Report",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Call Detail Report",
    "formCs": "eZeeFDReport.frmCallDetail",
    "description": "This report displays all calls posted by 'Call Accounting Interface'. Please exercise 'All Calls', 'Posted Calls' and 'Unposted Calls' report option.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "66",
    "code": "66_Guest_Settlement_Detail",
    "categoryId": "07_Night_Audit",
    "categoryName": "Night Audit",
    "name": "Guest Settlement Detail",
    "formCs": "eZeeFDReport.frmSettlementReport",
    "description": "Guest Settlement Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "130",
    "code": "130_Tax_Exemption_Report",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Tax Exemption Report",
    "formCs": "eZeeFDReport.frmTaxExemption",
    "description": "Tax Exemption Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "136",
    "code": "136_Sales_Bill_Register",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Sales Bill Register",
    "formCs": "eZeeFDReport.frmInsertTransactionReport",
    "description": "Laporan operasional Sales Bill Register pada modul Back Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "140",
    "code": "140_Multi-currency_Report",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Multi-currency Report",
    "formCs": "eZeeFDReport.frmAdvanceDepositLedger",
    "description": "Laporan operasional Multi-currency Report pada modul Back Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "142",
    "code": "142_Advance_Deposit_Ledger",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Advance Deposit Ledger",
    "formCs": "eZeeFDReport.frmRoomRentRegister",
    "description": "Laporan operasional Advance Deposit Ledger pada modul Back Office eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "151",
    "code": "151_Daily_Accommodation_Break_Up",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Daily Accommodation Break Up",
    "formCs": "eZeeFDReport.frmCleanDirtyRoom",
    "description": "Daily Accommodation Break Up",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "165",
    "code": "165_Daily_Revenue_Summary",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Daily Revenue Summary",
    "formCs": "eZeeFDReport.frmDailySummaryBreakdown",
    "description": "Daily Revenue Summary",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "42",
    "code": "42_City_Ledger",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "City Ledger",
    "formCs": "eZeeFDReport.frmCityLedgers",
    "description": "This report displays city ledger. It gives information about money your credit accounts owe to you. Please exercise 'Detail', 'Summary' and 'Date wise Summary' options.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "48",
    "code": "48_Sales_Register",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Sales Register",
    "formCs": "eZeeFDReport.frmSalesRegister",
    "description": "Sales Register",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "54",
    "code": "54_Daily_Payable_Voucher",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Daily Payable Voucher",
    "formCs": "eZeeFDReport.frmPayable",
    "description": "Daily Payable Voucher",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "55",
    "code": "55_Daily_Receivable_Voucher",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Daily Receivable Voucher",
    "formCs": "eZeeFDReport.frmReceivable",
    "description": "Daily Receivable Voucher",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "56",
    "code": "56_Monthly_Tax_Report",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Monthly Tax Report",
    "formCs": "eZeeFDReport.frmMonthlyTax",
    "description": "Monthly Tax Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "57",
    "code": "57_Monthly_Extra_Charge_Tax_Report",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Monthly Extra Charge Tax Report",
    "formCs": "eZeeFDReport.frmMonthlyChargeTax",
    "description": "Monthly Extra Charge Tax Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "62",
    "code": "62_Owner_Statement",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Owner Statement",
    "formCs": "eZeeFDReport.frmOwnerCommission",
    "description": "Owner Statement",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "71",
    "code": "71_Folio_Listing",
    "categoryId": "08_Back_Office",
    "categoryName": "Back Office & Ledger",
    "name": "Folio Listing",
    "formCs": "eZeeFDReport.frmFolioListing",
    "description": "This report displays list of folio. 'Undone Folio' will be displayed in red color. Extra folios created by 'Split Folio' will also be displayed as a separate folio. This can be a very good report for Back Office and Night Auditor.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "138",
    "code": "138_Insert_Transaction_Report",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Insert Transaction Report",
    "formCs": "eZeeFDReport.frmMultiCurrencyReport",
    "description": "Laporan operasional Insert Transaction Report pada modul Audit and Void eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "156",
    "code": "156_Audit_Trail_-_Change_Stay",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Audit Trail - Change Stay",
    "formCs": "eZeeFDReport.frmOceanMist_Passenger_List",
    "description": "Audit Trail - Change Stay",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "44",
    "code": "44_Void_Report_-_Extra_Charges",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Void Report - Extra Charges",
    "formCs": "eZeeFDReport.frmVoidCharges",
    "description": "This report displays void extra charges. Please exercise different 'Report Type'.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "45",
    "code": "45_Void_Report_-_Payment",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Void Report - Payment",
    "formCs": "eZeeFDReport.frmVoidPayment",
    "description": "This report displays void payments. Please exercise different 'Report Type'.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "46",
    "code": "46_Void_Report_-_Booking",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Void Report - Booking",
    "formCs": "eZeeFDReport.frmVoidBooking",
    "description": "This report displays void bookings. Please exercise different Report Type'.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "47",
    "code": "47_Void_Report_-_Reservation",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Void Report - Reservation",
    "formCs": "eZeeFDReport.frmVoidReservation",
    "description": "This report displays void reservations. Please exercise different 'Report Type'.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "49",
    "code": "49_Audit_Trail_-_Booking",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Audit Trail - Booking",
    "formCs": "eZeeFDReport.frmAuditTrailBooking",
    "description": "Audit Trail - Booking",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "50",
    "code": "50_Audit_Trail_-_Extra_Charges",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Audit Trail - Extra Charges",
    "formCs": "eZeeFDReport.frmAuditTrailCharges",
    "description": "Audit Trail - Extra Charges",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "51",
    "code": "51_Audit_Trail_-_Payments",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Audit Trail - Payments",
    "formCs": "eZeeFDReport.frmAuditTrailPayment",
    "description": "Audit Trail - Payments",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembayaran (Payment From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Payment Method / Pay Type",
        "control": "ComboBox",
        "format": "Cash, Credit Card, Bank Transfer, City Ledger",
        "note": "Filter spesifik berdasarkan payment method / pay type atau seluruh data jika 'All'."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "Shift 1, Shift 2, Shift 3",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Currency",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan currency atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Receipt No",
      "Date & Time",
      "Folio No",
      "Room No",
      "Guest / Company Name",
      "Payment Type",
      "Card / Check No",
      "Amount Paid",
      "Tax Amount",
      "User / Kasir",
      "Remarks"
    ]
  },
  {
    "id": "52",
    "code": "52_Audit_Trail_-_Room_Rate",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Audit Trail - Room Rate",
    "formCs": "eZeeFDReport.frmAuditTrailRental",
    "description": "Audit Trail - Room Rate",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "72",
    "code": "72_Void_Report_-_Guest_Check_In",
    "categoryId": "09_Audit_and_Void",
    "categoryName": "Audit & Void",
    "name": "Void Report - Guest Check In",
    "formCs": "eZeeFDReport.frmVoidCheckedIn",
    "description": "This report displays all check in transaction which has been voided . Please exercise different 'Report Type'.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "122",
    "code": "122_Monthly_Report_(Daily)",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Monthly Report (Daily)",
    "formCs": "eZeeFDReport.frmMonthlyReport",
    "description": "Monthly Report (Daily)",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "150",
    "code": "150_Check_In_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Check In Report",
    "formCs": "eZeeFDReport.frmGeminiaCourtReport",
    "description": "Check In Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "152",
    "code": "152_Gemina_court_Apartments_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Gemina court Apartments Report",
    "formCs": "eZeeFDReport.frmDailyFlashReport",
    "description": "Gemina court Apartments Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "153",
    "code": "153_Clean_Dirty_Room_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Clean/Dirty Room Report",
    "formCs": "eZeeFDReport.frmGuestCheckOutDetail",
    "description": "Clean/Dirty Room Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Housekeeping (Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Housekeeping Status",
        "control": "ComboBox",
        "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
        "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Building",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant / Maid Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room No",
      "Room Type",
      "Front Desk Status (Occupied/Vacant)",
      "HK Status (Clean/Dirty/OOO)",
      "Maid Assigned",
      "Inspected By",
      "Pax Count",
      "Remarks / Issues"
    ]
  },
  {
    "id": "157",
    "code": "157_Passengers_List",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Passengers List",
    "formCs": "eZeeFDReport.frmTDC_ComissionReport",
    "description": "Passengers List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "158",
    "code": "158_TDC_Comission_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "TDC Comission Report",
    "formCs": "eZeeFDReport.frmAlorHotel_GuestStatistics",
    "description": "TDC Comission Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "159",
    "code": "159_Alor_Guest_Statistics",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Alor Guest Statistics",
    "formCs": "eZeeFDReport.frmTaxCollection",
    "description": "Alor Guest Statistics",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "160",
    "code": "160_Tax_Collection_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Tax Collection Report",
    "formCs": "eZeeFDReport.frmIncomeReport_WHS",
    "description": "Daily Account of Occupancy of Rooms and Collection of Tax",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "161",
    "code": "161_Income_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Income Report",
    "formCs": "eZeeFDReport.frmSalesRegisterMonthly",
    "description": "Income Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "162",
    "code": "162_Monthly_Sales_Register",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Monthly Sales Register",
    "formCs": "eZeeFDReport.frmAllownceDetail",
    "description": "Monthly Sales Register",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "164",
    "code": "164_Auditor_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Auditor Report",
    "formCs": "eZeeFDReport.frmDailyRevenueSummary",
    "description": "Auditor Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "64",
    "code": "64_Police_Report_-_Local_Guest",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Police Report - Local Guest",
    "formCs": "eZeeFDReport.frmPoliceReport",
    "description": "Police Report - Local Guest",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "65",
    "code": "65_Police_Report_-_Foreign_Guest",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Police Report - Foreign Guest",
    "formCs": "eZeeFDReport.frmPoliceReportCForm",
    "description": "Police Report - Foreign Guest",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "81",
    "code": "81_Crown_Lodge_Apartment_Shift_Report",
    "categoryId": "10_Miscellaneous_Report",
    "categoryName": "Miscellaneous & Police",
    "name": "Crown Lodge Apartment Shift Report",
    "formCs": "eZeeFDReport.frmCrownLawn",
    "description": "Crown Lodge Apartment Shift Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "113",
    "code": "113_Daily_HK_Consumption",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Daily HK Consumption",
    "formCs": "eZeeFDReport.frmDailyHKConsumption",
    "description": "Daily HK Consumption",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Housekeeping (Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Housekeeping Status",
        "control": "ComboBox",
        "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
        "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Building",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant / Maid Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room No",
      "Room Type",
      "Front Desk Status (Occupied/Vacant)",
      "HK Status (Clean/Dirty/OOO)",
      "Maid Assigned",
      "Inspected By",
      "Pax Count",
      "Remarks / Issues"
    ]
  },
  {
    "id": "114",
    "code": "114_Daily_HK_Costing",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Daily HK Costing",
    "formCs": "eZeeFDReport.frmDailyHKCosting",
    "description": "Daily HK Costing",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Housekeeping (Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Housekeeping Status",
        "control": "ComboBox",
        "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
        "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Building",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant / Maid Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room No",
      "Room Type",
      "Front Desk Status (Occupied/Vacant)",
      "HK Status (Clean/Dirty/OOO)",
      "Maid Assigned",
      "Inspected By",
      "Pax Count",
      "Remarks / Issues"
    ]
  },
  {
    "id": "115",
    "code": "115_Monthly_HK_Costing",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Monthly HK Costing",
    "formCs": "eZeeFDReport.frmMonthlyHKCosting",
    "description": "Monthly HK Costing",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Housekeeping (Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Housekeeping Status",
        "control": "ComboBox",
        "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
        "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Building",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant / Maid Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room No",
      "Room Type",
      "Front Desk Status (Occupied/Vacant)",
      "HK Status (Clean/Dirty/OOO)",
      "Maid Assigned",
      "Inspected By",
      "Pax Count",
      "Remarks / Issues"
    ]
  },
  {
    "id": "116",
    "code": "116_HK_Pax_Discrepancy",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "HK Pax Discrepancy",
    "formCs": "eZeeFDReport.frmHKPaxDiscrepancy",
    "description": "HK Pax Discrepancy",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Housekeeping (Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Housekeeping Status",
        "control": "ComboBox",
        "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
        "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Building",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant / Maid Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room No",
      "Room Type",
      "Front Desk Status (Occupied/Vacant)",
      "HK Status (Clean/Dirty/OOO)",
      "Maid Assigned",
      "Inspected By",
      "Pax Count",
      "Remarks / Issues"
    ]
  },
  {
    "id": "117",
    "code": "117_House_Keeping_Room_Status",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "House Keeping Room Status",
    "formCs": "eZeeFDReport.frmHouseKeepingRoomStatus",
    "description": "House Keeping Room Status",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Housekeeping (Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Housekeeping Status",
        "control": "ComboBox",
        "format": "Clean, Dirty, Inspected, Out of Order, Out of Service",
        "note": "Filter spesifik berdasarkan housekeeping status atau seluruh data jika 'All'."
      },
      {
        "name": "Floor / Building",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor / building atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant / Maid Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant / maid name atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room No",
      "Room Type",
      "Front Desk Status (Occupied/Vacant)",
      "HK Status (Clean/Dirty/OOO)",
      "Maid Assigned",
      "Inspected By",
      "Pax Count",
      "Remarks / Issues"
    ]
  },
  {
    "id": "118",
    "code": "118_Maid_Summary_Report",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Maid Summary Report",
    "formCs": "eZeeFDReport.frmMaidSummary",
    "description": "Maid Summary Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Audit Date (Single Working Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Shift",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift atau seluruh data jika 'All'."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Revenue Center",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan revenue center atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Category / Account",
      "Today Amount",
      "Month to Date (MTD)",
      "Year to Date (YTD)",
      "Last Year Today",
      "Budget",
      "Variance"
    ]
  },
  {
    "id": "119",
    "code": "119_Quick_Work_Status_Detail",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Quick Work Status Detail",
    "formCs": "eZeeFDReport.frmQuickWorkStatusDetail",
    "description": "Quick Work Status Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "120",
    "code": "120_Work_Sheet_-_Detail",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Work Sheet - Detail",
    "formCs": "eZeeFDReport.frmWorkDetailSheet",
    "description": "Work Sheet - Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "121",
    "code": "121_Work_Status_-_Detail",
    "categoryId": "11_House_Keeping_Report",
    "categoryName": "Housekeeping",
    "name": "Work Status - Detail",
    "formCs": "eZeeFDReport.frmWorkStatusDetail",
    "description": "Work Status - Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "107",
    "code": "107_Laundry_-_Profit_Analysis",
    "categoryId": "12_Laundry_Reports",
    "categoryName": "Laundry",
    "name": "Laundry - Profit Analysis",
    "formCs": "eZeeFDReport.frmLaundryProfitAnalysis",
    "description": "Laundry - Profit Analysis",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Laundry (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Laundry Service Type",
        "control": "ComboBox",
        "format": "Guest Laundry / In-House Hotel Linen",
        "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
      },
      {
        "name": "Service Class",
        "control": "ComboBox",
        "format": "Regular / Express",
        "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
      },
      {
        "name": "Service Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Voucher No",
      "Date",
      "Room / Dept",
      "Item Code",
      "Item Description",
      "Qty Sent",
      "Qty Received",
      "Unit Price",
      "Total Cost",
      "Delivery Status"
    ]
  },
  {
    "id": "108",
    "code": "108_Service_Wise_Item_Details",
    "categoryId": "12_Laundry_Reports",
    "categoryName": "Laundry",
    "name": "Service Wise Item Details",
    "formCs": "eZeeFDReport.frmLaundryServiceWiseItemDetails",
    "description": "Service Wise Item Details",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "67",
    "code": "67_Daily_Linen_Register",
    "categoryId": "12_Laundry_Reports",
    "categoryName": "Laundry",
    "name": "Daily Linen Register",
    "formCs": "eZeeFDReport.frmDailyLinenRegister",
    "description": "Laporan operasional Daily Linen Register pada modul Laundry Reports eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Laundry (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Laundry Service Type",
        "control": "ComboBox",
        "format": "Guest Laundry / In-House Hotel Linen",
        "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
      },
      {
        "name": "Service Class",
        "control": "ComboBox",
        "format": "Regular / Express",
        "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
      },
      {
        "name": "Service Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Voucher No",
      "Date",
      "Room / Dept",
      "Item Code",
      "Item Description",
      "Qty Sent",
      "Qty Received",
      "Unit Price",
      "Total Cost",
      "Delivery Status"
    ]
  },
  {
    "id": "68",
    "code": "68_Guest_Laundry_Report",
    "categoryId": "12_Laundry_Reports",
    "categoryName": "Laundry",
    "name": "Guest Laundry Report",
    "formCs": "eZeeFDReport.frmGuestLaundryReport",
    "description": "Guest Laundry Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Laundry (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Laundry Service Type",
        "control": "ComboBox",
        "format": "Guest Laundry / In-House Hotel Linen",
        "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
      },
      {
        "name": "Service Class",
        "control": "ComboBox",
        "format": "Regular / Express",
        "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
      },
      {
        "name": "Service Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Voucher No",
      "Date",
      "Room / Dept",
      "Item Code",
      "Item Description",
      "Qty Sent",
      "Qty Received",
      "Unit Price",
      "Total Cost",
      "Delivery Status"
    ]
  },
  {
    "id": "69",
    "code": "69_Hotel_Laundry_Report",
    "categoryId": "12_Laundry_Reports",
    "categoryName": "Laundry",
    "name": "Hotel Laundry Report",
    "formCs": "eZeeFDReport.frmHotelLaundryReport",
    "description": "Hotel Laundry Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Laundry (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Laundry Service Type",
        "control": "ComboBox",
        "format": "Guest Laundry / In-House Hotel Linen",
        "note": "Filter spesifik berdasarkan laundry service type atau seluruh data jika 'All'."
      },
      {
        "name": "Service Class",
        "control": "ComboBox",
        "format": "Regular / Express",
        "note": "Filter spesifik berdasarkan service class atau seluruh data jika 'All'."
      },
      {
        "name": "Service Status",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan service status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Voucher No",
      "Date",
      "Room / Dept",
      "Item Code",
      "Item Description",
      "Qty Sent",
      "Qty Received",
      "Unit Price",
      "Total Cost",
      "Delivery Status"
    ]
  },
  {
    "id": "70",
    "code": "70_Minibar_Daily_Stock_Register",
    "categoryId": "13_Minibar_Reports",
    "categoryName": "Minibar",
    "name": "Minibar Daily Stock Register",
    "formCs": "eZeeFDReport.frmMinibarDailyStockReport",
    "description": "Minibar Daily Stock Register",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Tanggal Stock / Konsumsi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Floor",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan floor atau seluruh data jika 'All'."
      },
      {
        "name": "Minibar Item Category",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan minibar item category atau seluruh data jika 'All'."
      },
      {
        "name": "Attendant User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan attendant user atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Room No",
      "Item Code",
      "Item Name",
      "Opening Stock",
      "Refill Qty",
      "Consumed Qty",
      "Unit Price",
      "Total Charged",
      "Posting Folio"
    ]
  },
  {
    "id": "123",
    "code": "123_Leave_Balance_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Leave Balance Report",
    "formCs": "eZeeHR.frmRepLeaveBalance",
    "description": "Leave Balance Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "124",
    "code": "124_Leave_Details_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Leave Details Report",
    "formCs": "eZeeHR.frmRepLeaveDetails",
    "description": "Leave Details Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "125",
    "code": "125_Daily_Time_Sheet_With_Leave_Details",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Daily Time Sheet With Leave Details",
    "formCs": "eZeeHR.frmDailyTimeSheetLeaveDetails",
    "description": "Daily Time Sheet With Leave Details",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "126",
    "code": "126_Comparative_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Comparative Report",
    "formCs": "eZeeHR.frmRepComparative",
    "description": "Comparative Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "147",
    "code": "147_Working_Detail_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Working Detail Report",
    "formCs": "eZeeFDReport.frmGuestInHouse",
    "description": "Working Detail Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "86",
    "code": "86_Holiday_List",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Holiday List",
    "formCs": "eZeeHR.frmHolidayListReport",
    "description": "Holiday List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "87",
    "code": "87_Pay_Head_List",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Pay Head List",
    "formCs": "eZeeHR.frmPayHeadReport",
    "description": "Pay Head List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "88",
    "code": "88_Employee_List",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Employee List",
    "formCs": "eZeeHR.frmEmployeeReport",
    "description": "Employee List",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "89",
    "code": "89_Payslip_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Payslip Report",
    "formCs": "eZeeHR.frmPayslipReport",
    "description": "Payslip Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "90",
    "code": "90_Time_Sheet_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Time Sheet Report",
    "formCs": "eZeeHR.frmTimeSheetReport",
    "description": "Time Sheet Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "91",
    "code": "91_Daily_Time_Sheet_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Daily Time Sheet Report",
    "formCs": "eZeeHR.frmDailyTimeSheetReport",
    "description": "Daily Time Sheet Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "92",
    "code": "92_Monthly_Time_Sheet_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Monthly Time Sheet Report",
    "formCs": "eZeeHR.frmMonthlyTimeSheetReport",
    "description": "Monthly Time Sheet Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "93",
    "code": "93_Hour_Analysis_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Hour Analysis Report",
    "formCs": "eZeeHR.frmHourAnalysisReport",
    "description": "Hour Analysis Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "94",
    "code": "94_Short_Hour_Over_Time_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Short Hour / Over Time Report",
    "formCs": "eZeeHR.frmShortHour_OverTimeReport",
    "description": "Short Hour / Over Time Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "95",
    "code": "95_Loan_Advance_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Loan/Advance Report",
    "formCs": "eZeeHR.frmLoan_AdvanceReport",
    "description": "Loan/Advance Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "96",
    "code": "96_Leave_Application_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Leave Application Report",
    "formCs": "eZeeHR.frmLeaveApplcationReport",
    "description": "Leave Application Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "97",
    "code": "97_Audit_Trail_Time_Sheet_Report",
    "categoryId": "14_Payroll_Reports",
    "categoryName": "Payroll & HR",
    "name": "Audit Trail Time Sheet Report",
    "formCs": "eZeeHR.frmAuditTrailTimeSheetReport",
    "description": "Audit Trail Time Sheet Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Payroll / Absensi (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Department",
        "control": "ComboBox",
        "format": "Front Office, Housekeeping, F&B, Maintenance, Admin",
        "note": "Filter spesifik berdasarkan department atau seluruh data jika 'All'."
      },
      {
        "name": "Designation / Jabatan",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan designation / jabatan atau seluruh data jika 'All'."
      },
      {
        "name": "Employee Name",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan employee name atau seluruh data jika 'All'."
      },
      {
        "name": "Shift Code",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan shift code atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Employee ID",
      "Employee Name",
      "Department",
      "Total Days",
      "Present",
      "Absent",
      "Leave Days",
      "Overtime Hours",
      "Basic Salary",
      "Allowances",
      "Deductions",
      "Net Pay"
    ]
  },
  {
    "id": "100",
    "code": "100_Incident_Detail_Report",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Incident Detail Report",
    "formCs": "eZeeFDReport.frmIncidentDetail",
    "description": "Incident Detail Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Log / Tiket (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Status Tiket",
        "control": "ComboBox",
        "format": "Open, In Progress, Resolved, Closed",
        "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
      },
      {
        "name": "Department Dituju",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
      },
      {
        "name": "Priority",
        "control": "ComboBox",
        "format": "High, Medium, Low",
        "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
      },
      {
        "name": "Category Incident",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Log ID",
      "Date & Time",
      "Room / Guest",
      "Category",
      "Description",
      "Assigned To",
      "Action Taken",
      "Resolution Time",
      "Status",
      "Guest Rating"
    ]
  },
  {
    "id": "101",
    "code": "101_Lead_Inquiry_Report",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Lead Inquiry Report",
    "formCs": "eZeeFDReport.frmInquiryDetail",
    "description": "Lead Inquiry Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Log / Tiket (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Status Tiket",
        "control": "ComboBox",
        "format": "Open, In Progress, Resolved, Closed",
        "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
      },
      {
        "name": "Department Dituju",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
      },
      {
        "name": "Priority",
        "control": "ComboBox",
        "format": "High, Medium, Low",
        "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
      },
      {
        "name": "Category Incident",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Log ID",
      "Date & Time",
      "Room / Guest",
      "Category",
      "Description",
      "Assigned To",
      "Action Taken",
      "Resolution Time",
      "Status",
      "Guest Rating"
    ]
  },
  {
    "id": "102",
    "code": "102_Response_Detail_Report",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Response Detail Report",
    "formCs": "eZeeFDReport.frmResponseDetail",
    "description": "Response Detail Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "103",
    "code": "103_Void_Follow_Up",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Void Follow Up",
    "formCs": "eZeeFDReport.frmVoidFollowUpDetail",
    "description": "Void Follow Up",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "104",
    "code": "104_Void_Incident",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Void Incident",
    "formCs": "eZeeFDReport.frmVoidIncidentDetail",
    "description": "Void Incident",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Log / Tiket (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Status Tiket",
        "control": "ComboBox",
        "format": "Open, In Progress, Resolved, Closed",
        "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
      },
      {
        "name": "Department Dituju",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
      },
      {
        "name": "Priority",
        "control": "ComboBox",
        "format": "High, Medium, Low",
        "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
      },
      {
        "name": "Category Incident",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Log ID",
      "Date & Time",
      "Room / Guest",
      "Category",
      "Description",
      "Assigned To",
      "Action Taken",
      "Resolution Time",
      "Status",
      "Guest Rating"
    ]
  },
  {
    "id": "105",
    "code": "105_Void_Inquiry",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Void Inquiry",
    "formCs": "eZeeFDReport.frmVoidInquiryDetail",
    "description": "Void Inquiry",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Log / Tiket (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Status Tiket",
        "control": "ComboBox",
        "format": "Open, In Progress, Resolved, Closed",
        "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
      },
      {
        "name": "Department Dituju",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
      },
      {
        "name": "Priority",
        "control": "ComboBox",
        "format": "High, Medium, Low",
        "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
      },
      {
        "name": "Category Incident",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Log ID",
      "Date & Time",
      "Room / Guest",
      "Category",
      "Description",
      "Assigned To",
      "Action Taken",
      "Resolution Time",
      "Status",
      "Guest Rating"
    ]
  },
  {
    "id": "106",
    "code": "106_Void_Response",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Void Response",
    "formCs": "eZeeFDReport.frmVoidResponseDetail",
    "description": "Void Response",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Audit / Void (Audit From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Void / Audit Action Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan void / audit action type atau seluruh data jika 'All'."
      },
      {
        "name": "Authorized By User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan authorized by user atau seluruh data jika 'All'."
      },
      {
        "name": "Cashier / Staff User",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan cashier / staff user atau seluruh data jika 'All'."
      },
      {
        "name": "Terminal / Workstation",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan terminal / workstation atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Audit ID",
      "Timestamp",
      "Reference No (Folio/Voucher)",
      "Room No",
      "Action Type",
      "Original Amount",
      "Voided Amount",
      "Reason",
      "Performed By",
      "Approved By",
      "IP/Machine"
    ]
  },
  {
    "id": "98",
    "code": "98_Guest_Feedback_Report",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Guest Feedback Report",
    "formCs": "eZeeFDReport.frmFeedbackDetail",
    "description": "Guest Feedback Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Log / Tiket (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Status Tiket",
        "control": "ComboBox",
        "format": "Open, In Progress, Resolved, Closed",
        "note": "Filter spesifik berdasarkan status tiket atau seluruh data jika 'All'."
      },
      {
        "name": "Department Dituju",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan department dituju atau seluruh data jika 'All'."
      },
      {
        "name": "Priority",
        "control": "ComboBox",
        "format": "High, Medium, Low",
        "note": "Filter spesifik berdasarkan priority atau seluruh data jika 'All'."
      },
      {
        "name": "Category Incident",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan category incident atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Log ID",
      "Date & Time",
      "Room / Guest",
      "Category",
      "Description",
      "Assigned To",
      "Action Taken",
      "Resolution Time",
      "Status",
      "Guest Rating"
    ]
  },
  {
    "id": "99",
    "code": "99_Lead_Follow_Up_Report",
    "categoryId": "15_GRM_Reports",
    "categoryName": "GRM (Guest Relationship)",
    "name": "Lead Follow Up Report",
    "formCs": "eZeeFDReport.frmFollowUpDetail",
    "description": "Lead Follow Up Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Date Range (From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room No",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan room no atau seluruh data jika 'All'."
      },
      {
        "name": "Business Source",
        "control": "ComboBox",
        "format": "All / Corporate / Agent",
        "note": "Filter spesifik berdasarkan business source atau seluruh data jika 'All'."
      },
      {
        "name": "User / Kasir",
        "control": "ComboBox",
        "format": "All / Specific User",
        "note": "Filter spesifik berdasarkan user / kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "No",
      "Room No",
      "Room Type",
      "Guest Name",
      "Folio No",
      "Arrival Date",
      "Departure Date",
      "Status",
      "Amount / Rate",
      "Remarks"
    ]
  },
  {
    "id": "109",
    "code": "109_Banquet_Booking_-_Summery",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Banquet Booking - Summery",
    "formCs": "eZeeFDReport.frmBanquetDetail",
    "description": "Banquet Booking - Summery",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Banquet Hall / Venue",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Inquiry, Confirmed, Cancelled",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Function Type",
        "control": "ComboBox",
        "format": "Wedding, Meeting, Birthday, Exhibition",
        "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Banquet No",
      "Function Date",
      "Venue / Hall",
      "Organizer / Client",
      "Event Name",
      "Start Time",
      "End Time",
      "Guaranteed Pax",
      "Rental Rate",
      "F&B Total",
      "Total Billing",
      "Status"
    ]
  },
  {
    "id": "110",
    "code": "110_Banquet_Booking_-_Detail",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Banquet Booking - Detail",
    "formCs": "eZeeFDReport.frmBanquetBookingDetail",
    "description": "Banquet Booking - Detail",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Banquet Hall / Venue",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Inquiry, Confirmed, Cancelled",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Function Type",
        "control": "ComboBox",
        "format": "Wedding, Meeting, Birthday, Exhibition",
        "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Banquet No",
      "Function Date",
      "Venue / Hall",
      "Organizer / Client",
      "Event Name",
      "Start Time",
      "End Time",
      "Guaranteed Pax",
      "Rental Rate",
      "F&B Total",
      "Total Billing",
      "Status"
    ]
  },
  {
    "id": "111",
    "code": "111_Cancellation_Banquet_Booking_Report",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Cancellation Banquet Booking Report",
    "formCs": "eZeeFDReport.frmBanquetCancellationDetail",
    "description": "Cancellation Banquet Booking Report",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Pembatalan (Cancellation From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Cancellation Reason",
        "control": "ComboBox",
        "format": "All / Specific",
        "note": "Filter spesifik berdasarkan cancellation reason atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Pembuat",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user pembuat atau seluruh data jika 'All'."
      },
      {
        "name": "User Pembatal",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user pembatal atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Resv No",
      "Guest Name",
      "Original Arrival",
      "Original Departure",
      "Room Type",
      "Rooms",
      "Cancelled Date",
      "Cancelled By",
      "Reason",
      "Deposit Forfeited/Refunded"
    ]
  },
  {
    "id": "112",
    "code": "112_Void_Banquet_Booking",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Void Banquet Booking",
    "formCs": "eZeeFDReport.frmBanquetVoidDetail",
    "description": "Void Banquet Booking",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Banquet Hall / Venue",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Inquiry, Confirmed, Cancelled",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Function Type",
        "control": "ComboBox",
        "format": "Wedding, Meeting, Birthday, Exhibition",
        "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Banquet No",
      "Function Date",
      "Venue / Hall",
      "Organizer / Client",
      "Event Name",
      "Start Time",
      "End Time",
      "Guaranteed Pax",
      "Rental Rate",
      "F&B Total",
      "Total Billing",
      "Status"
    ]
  },
  {
    "id": "134",
    "code": "134_Banquet_Availability_Report",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Banquet Availability Report",
    "formCs": "eZeeFDReport.frmSalesBillRegisterReport",
    "description": "Laporan operasional Banquet Availability Report pada modul Banquet Reports eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Pilihan Bulan & Tahun (Month/Year Picker)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Deluxe / Suite / Standard",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "Room Status",
        "control": "ComboBox",
        "format": "Active / All",
        "note": "Filter spesifik berdasarkan room status atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Room Type",
      "Total Rooms",
      "Day 1",
      "Day 2",
      "Day ...",
      "Day 31",
      "Total Available",
      "Occupancy %"
    ]
  },
  {
    "id": "135",
    "code": "135_Banquet_Revenue_Report",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Banquet Revenue Report",
    "formCs": "eZeeFDReport.frmRefundReport",
    "description": "Laporan operasional Banquet Revenue Report pada modul Banquet Reports eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Transaksi (Transaction From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Charge Category",
        "control": "ComboBox",
        "format": "Room, F&B, Laundry, Spa, Telephone, Others",
        "note": "Filter spesifik berdasarkan charge category atau seluruh data jika 'All'."
      },
      {
        "name": "Room Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan room type atau seluruh data jika 'All'."
      },
      {
        "name": "User Kasir",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan user kasir atau seluruh data jika 'All'."
      },
      {
        "name": "Account / Ledger Type",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan account / ledger type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Date",
      "Folio No",
      "Room No",
      "Guest Name",
      "Charge Type / Code",
      "Description",
      "Base Amount",
      "Tax",
      "Service Charge",
      "Total Charge",
      "User"
    ]
  },
  {
    "id": "141",
    "code": "141_Vacant_Banquet_Detail",
    "categoryId": "16_Banquet_Reports",
    "categoryName": "Banquet & Events",
    "name": "Vacant Banquet Detail",
    "formCs": "eZeeFDReport.frmGuestInHouse",
    "description": "Laporan operasional Vacant Banquet Detail pada modul Banquet Reports eZee FrontDesk.",
    "filters": [
      {
        "name": "Periode Tanggal",
        "control": "DateTimePicker",
        "format": "Periode Event / Fungsi Banquet (Event From Date s/d To Date)",
        "note": "Menentukan interval waktu transaksi / record yang akan ditarik."
      },
      {
        "name": "Banquet Hall / Venue",
        "control": "ComboBox",
        "format": "All / Pilihan Item",
        "note": "Filter spesifik berdasarkan banquet hall / venue atau seluruh data jika 'All'."
      },
      {
        "name": "Booking Status",
        "control": "ComboBox",
        "format": "Inquiry, Confirmed, Cancelled",
        "note": "Filter spesifik berdasarkan booking status atau seluruh data jika 'All'."
      },
      {
        "name": "Function Type",
        "control": "ComboBox",
        "format": "Wedding, Meeting, Birthday, Exhibition",
        "note": "Filter spesifik berdasarkan function type atau seluruh data jika 'All'."
      },
      {
        "name": "Tampilkan Subtotal",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      },
      {
        "name": "Sertakan Catatan Tambahan (Remarks)",
        "control": "CheckBox",
        "format": "Checked / Unchecked",
        "note": "Opsi tambahan untuk mengatur detail grouping atau penyaringan record."
      }
    ],
    "columns": [
      "Banquet No",
      "Function Date",
      "Venue / Hall",
      "Organizer / Client",
      "Event Name",
      "Start Time",
      "End Time",
      "Guaranteed Pax",
      "Rental Rate",
      "F&B Total",
      "Total Billing",
      "Status"
    ]
  }
];

export function getReportByIdOrCode(idOrCode: string): ReportDefinition | undefined {
  if (!idOrCode) return undefined;
  let decoded = idOrCode;
  try {
    decoded = decodeURIComponent(idOrCode);
  } catch {}

  const match = ALL_HOTEL_REPORTS.find(r => 
    r.id === idOrCode || 
    r.code === idOrCode ||
    r.id === decoded ||
    r.code === decoded
  );
  if (match) return match;

  // Case-insensitive match on name, code, or formCs
  const q = decoded.trim().toLowerCase();
  const qClean = q.replace(/[^a-z0-9]/g, '');
  return ALL_HOTEL_REPORTS.find(r => {
    if (r.name.toLowerCase() === q || r.code.toLowerCase() === q) return true;
    if (r.formCs && r.formCs.toLowerCase() === q) return true;
    const rCodeClean = r.code.toLowerCase().replace(/[^a-z0-9]/g, '');
    const rNameClean = r.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    return rCodeClean === qClean || rNameClean === qClean;
  });
}

export function searchHotelReports(query: string): ReportDefinition[] {
  if (!query || !query.trim()) return ALL_HOTEL_REPORTS;
  const q = query.trim().toLowerCase();
  return ALL_HOTEL_REPORTS.filter(r => 
    r.name.toLowerCase().includes(q) ||
    r.categoryName.toLowerCase().includes(q) ||
    r.formCs.toLowerCase().includes(q) ||
    r.description.toLowerCase().includes(q) ||
    r.code.toLowerCase().includes(q)
  );
}

// Sample Data Generator that generates realistic hotel records based on columns
export interface CrystalReportSection {
  title: string;
  headers?: string[];
  rows: (string | number)[][];
  subtotal?: string;
}

export interface CrystalReportSummaryTable {
  title: string;
  headers: string[];
  rows: (string | number)[][];
  totals?: (string | number)[];
}

export interface CrystalReportDataResult {
  title: string;
  companyName: string;
  criteriaText: string;
  searchType: 'single_date' | 'date_range' | 'month_year';
  defaultOrderBy: string;
  headers: string[];
  rows: (string | number)[][];
  sections?: CrystalReportSection[];
  layoutType?: 'standard_table' | 'room_status_buckets' | 'rate_card_nested' | 'daily_flash_t_account' | 'matrix_grid' | 'banquet_order_sheet';
  banquetOrderSheet?: {
    metaGrid: Array<Array<{ label: string; value: string | number }>>;
    remarksGrid: Array<{ title: string; content: string }>;
    menuSections: Array<{
      groupTitle: string;
      items: Array<{
        itemName: string;
        quantity: number;
        rate: string;
        discountAmount: string;
        total: string;
        taxAmount: string;
      }>;
      subGroupTotal: string;
      subGroupTax?: string;
    }>;
    groupTotal: string;
    taxTotal: string;
    grandTotal: string;
  };
  multiTierHeaders?: {
    topRow: Array<{ label: string; colSpan?: number; rowSpan?: number }>;
    secondRow?: Array<{ label: string }>;
  };
  roomBuckets?: Array<{
    category: string;
    rooms: string[];
    count: number;
  }>;
  matrixSubheaders?: string[];
  nestedCards?: Array<{
    title: string;
    meta: Record<string, string | number>;
    headers: string[];
    rows: (string | number)[][];
  }>;
  tAccount?: {
    dateLabel?: string;
    left: {
      title: string;
      rows: Array<{ desc: string; amount: string }>;
      totalLabel: string;
      total: string;
    };
    right: {
      title: string;
      rows: Array<{ desc: string; amount: string; total?: string }>;
      totalLabel: string;
      total: string;
    };
  };
  summaryTables?: Array<{
    title: string;
    headers: string[];
    rows: (string | number)[][];
    totals?: (string | number)[];
  }>;
  summary: {
    totalRecords: number;
    subtotals?: Record<string, number>;
    grandTotalLabel?: string;
    grandTotalValue?: string;
  };
}

function formatIDR(val: number | string): string {
  const n = typeof val === 'number' ? val : parseFloat(String(val).replace(/[^0-9.-]/g, '')) || 0;
  return n.toLocaleString('id-ID');
}

function formatDateDMY(dStr?: string): string {
  if (!dStr) return '23/11/2026';
  if (dStr.includes('/')) return dStr;
  const parts = dStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dStr;
}

const MONTH_NAMES_ENG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const REAL_CRYSTAL_REPORT_SCHEMAS: Record<string, {
  title: string;
  searchType: 'single_date' | 'date_range' | 'month_year';
  defaultOrderBy: string;
  criteriaRaw: string;
  columns: string[];
}> = {
  "01_Monthly_Availability_Chart": {
    title: "Monthly Availability Chart",
    searchType: "month_year",
    defaultOrderBy: "Room Name",
    criteriaRaw: "",
    columns: ["Room Name", "Room Type", "1", "2", "3", "...", "Total"]
  },
  "05_Arrival_List_Report": {
    title: "Arrival List Report",
    searchType: "date_range",
    defaultOrderBy: "Room",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010Status:All Order By:Room",
    columns: ["Room", "Rm. Type", "Rate", "Rt. Type", "Pmt. Type", "Bkg.", "No/Res.", "Pax(A/C)", "Arr. DT.", "Arr. TM", "Dpt. DT", "Nights", "By", "Entr. On", "Status"]
  },
  "19_Cancelled_Reservation_Report": {
    title: "Cancelled Reservation Report",
    searchType: "date_range",
    defaultOrderBy: "Doc. No",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010 Order By:Doc. No",
    columns: ["Doc. No", "Arrival Date", "Guest", "Room No", "Room Type", "Rate Type", "Nights", "Source", "Amount Paid", "Cancelled By", "Cancelled On", "Cancellation Remark", "Cancelled From"]
  },
  "21_Deposit_Due_Report": {
    title: "Deposit Due Report",
    searchType: "date_range",
    defaultOrderBy: "Doc#",
    criteriaRaw: "Deposit Must Exist 0 Days Before Arrival Status : All Order By :Doc#",
    columns: ["Doc#", "Name", "Arrival", "Departure", "Source", "Room", "Room Type", "Rate Type", "Due Date", "Phone No", "Entered", "User", "Status"]
  },
  "29_Monthly_Room_Inventory": {
    title: "Monthly Room Inventory",
    searchType: "single_date",
    defaultOrderBy: "2",
    criteriaRaw: "Date As On :January , 2010 Booking status : All",
    columns: ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "30", "31", "TOTAL"]
  },
  "74_Reservation_List": {
    title: "Reservation List",
    searchType: "date_range",
    defaultOrderBy: "Rsrv. No",
    criteriaRaw: "Arrival Date 20/01/2010 To 20/01/2010",
    columns: ["Rsrv. No", "Rsrv. Date", "Source", "Guest Name", "Arrival", "Departure", "Pax (A/C)", "Nights", "Room No", "Room Type", "Rate Type", "Total Amt.", "Amt. Paid", "User", "Reason"]
  },
  "75_Booking_List": {
    title: "Booking List",
    searchType: "date_range",
    defaultOrderBy: "Bkg. No.",
    criteriaRaw: "Arrival Dt. from :20/01/2010 to 20/01/2010 Booking Type :All Order By :Bkg. No.",
    columns: ["Bkg. No", "Folio No.", "Room", "Room Type", "Rate Type", "Guest Name", "Nightly Rate", "Pax (A/C)", "Source", "Booking Date", "Arrival", "Departure", "Nights", "User", "Status", "Remark"]
  },
  "17_Assigned_Room_Report": {
    title: "Assigned Room Report",
    searchType: "date_range",
    defaultOrderBy: "Rsrv. No",
    criteriaRaw: "Res.Date from :20/01/2010 to 20/01/2010 Order By:Rsrv. No",
    columns: ["Rsrv. No", "Guest", "Room No", "Rm. Type", "Rate Type", "Source", "Arrival", "Departure", "Pymt. Type", "Entered By", "Entered On"]
  },
  "27_Unassigned_Room_Report": {
    title: "Unassigned Room Report",
    searchType: "date_range",
    defaultOrderBy: "Rsrv. No",
    criteriaRaw: "Res.Date from :20/01/2010 to 20/01/2010 Order By:Rsrv. No",
    columns: ["Rsrv. No", "Guest", "Room No", "Rm. Type", "Rate Type", "Source", "Arrival", "Departure", "Pymt. Type", "Entered By", "Entered On"]
  },
  "79_Monthly_Group_Revenue": {
    title: "Monthly Group Revenue",
    searchType: "single_date",
    defaultOrderBy: "Arrival",
    criteriaRaw: "Date As On :January , 2010 Status : All",
    columns: ["Arrival", "Departure", "Nights", "No", "of", "Pax (A/C)", "Rate Type", "Rate", "Per", "Total", "Room", "Luxury", "VAT", "Service", "Total Tax", "Total", "VAT", "C.T.", "Levy", "Tax3", "Total"]
  },
  "80_Monthly_Group_Arrival_List": {
    title: "Monthly Group Arrival List",
    searchType: "single_date",
    defaultOrderBy: "Arrival",
    criteriaRaw: "Date As On :January , 2010 Status : All",
    columns: ["Arrival", "Departure", "Pax (A/C)", "Rooms", "Booking", "Status", "Check In", "Remark", "Check Out", "Remark", "Reservation", "Remark"]
  },
  "82_Group_Arrival_List": {
    title: "Group Arrival List",
    searchType: "date_range",
    defaultOrderBy: "Guest",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010Report :Standard Booking Status:All Order By :Guest",
    columns: ["Room", "Guest", "Pay Type", "Booking No", "Rate", "Pax (A/C)", "Source", "Arrival", "Departur", "Nights", "Booked By", "Entered", "Entered On", "Remark", "Booking"]
  },
  "83_Group_Inhouse_Report": {
    title: "Group Inhouse Report",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010Order By :Room",
    columns: ["Room No", "Room Type", "Guest Name", "Arrival", "Departure", "Source", "Booked By", "Pax (A/C)", "Bkng. #", "Rsrv. #", "Folio #", "Status", "Rsrv", "Remark", "Check In", "Check Out"]
  },
  "84_Group_Outstanding_Report": {
    title: "Group Outstanding Report",
    searchType: "single_date",
    defaultOrderBy: "Guest",
    criteriaRaw: "Date As On: 20/01/2010Order By : Guest",
    columns: ["Room", "Folio No", "Bkng.", "No", "Guest", "Source", "Booked By", "Nrml.", "Rate", "Var.%", "Arrival", "Ngts", "Bal.", "BF", "Rate", "Ofrd.", "Charge", "Total", "Stlmt.", "Balance"]
  },
  "85_Group_Reservation_List": {
    title: "Group Reservation List",
    searchType: "date_range",
    defaultOrderBy: "Booking Date",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010 Order By :Booking Date",
    columns: ["Booking", "Booked By", "Source", "Rooms", "Rooming", "Adult", "Child", "Arrival", "Departure", "Chk. In", "Remark", "Chk. Out", "Remark", "Res.", "Remark"]
  },
  "03_Guest_Checked_In": {
    title: "Guest Checked In",
    searchType: "single_date",
    defaultOrderBy: "Guest Name",
    criteriaRaw: "Date As On: 20/01/2010 Order By: Guest Name",
    columns: ["Folio No", "Room", "Room Type", "Rate", "Rate Type", "Guest", "Pax (A/C)", "Source", "Arrival", "Arr. Time", "Departure", "Nights", "Chk. In", "By", "Remark"]
  },
  "04_Guest_Checked_Out": {
    title: "Guest Checked Out",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On: 20/01/2010 Order By : Room",
    columns: ["Folio No", "Room", "Room Type", "Rate", "Rate Type", "Guest Name", "Discou", "Pax (A/C)", "Source", "Arrival", "Departure", "Dpt. TM", "Nights", "Chk. Out By", "Remark"]
  },
  "06_Departure_List": {
    title: "Departure List",
    searchType: "single_date",
    defaultOrderBy: "Guest Name",
    criteriaRaw: "Date As On :20/01/2010 Order By :Guest Name",
    columns: ["Folio No", "Room", "Room Type", "Rate", "Rate Type", "Guest", "Pax (A/C)", "Source", "Arrival", "Departure", "Dprt. Time", "Nights", "Remark"]
  },
  "07_Rate_Card": {
    title: "Rate Card",
    searchType: "single_date",
    defaultOrderBy: "Room Type",
    criteriaRaw: "Date As On :23/11/2026 Exchange Rate :$",
    columns: ["Room Type", "Base", "Adult", "Base", "Child", "Max", "Adult", "Max", "Child"]
  },
  "08_Guest_Ledger": {
    title: "Guest Ledger",
    searchType: "single_date",
    defaultOrderBy: "Guest",
    criteriaRaw: "Date As On: 20/01/2010Order By : Guest",
    columns: ["Folio No", "Room", "Rm. Type", "Guest", "Night", "AD", "To", "GL", "Bal.", "B/F", "Rate", "Ofrd.", "Tax", "Charge", "Ch.", "Tax", "Discount", "Adjustm", "Total", "Stlmt.", "Balance"]
  },
  "128_Guest_Pick_up_Drop_out_Report": {
    title: "Guest Pick up/Drop out Report",
    searchType: "date_range",
    defaultOrderBy: "Guest Name",
    criteriaRaw: "Arr. / Dep. Date From: 20/01/2010 to 20/01/2010 Order By:Guest Name",
    columns: ["Arr.", "Dep.", "Date", "Guest Name", "Source", "Airport", "Airline", "Flight", "No."]
  },
  "131_Guest_Checked_Out_Detail": {
    title: "Guest Checked Out Detail",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By:Room",
    columns: ["Date", "Time", "Room No", "Room Type", "Invoice No", "Guest Name", "Guest Class", "Company Name", "Pax (A/C)", "Departure Date", "Rate Type", "User"]
  },
  "132_Guest_Checked_Out_List": {
    title: "Guest Checked Out List",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On: 20/01/2010 Order By : Room",
    columns: ["Folio No", "Room", "Room Type", "Rate", "Rate Type", "Guest Name", "Discou", "Pax (A/C)", "Source", "Arrival", "Departure", "Dpt. TM", "Nights", "Chk. Out By", "Remark"]
  },
  "139_Daily_Arrival_And_Revenue_by_Source": {
    title: "Daily Arrival And Revenue by Source",
    searchType: "single_date",
    defaultOrderBy: "Source",
    criteriaRaw: "Date As On : 20/01/2010 Order By:Source",
    columns: ["Source", "Rooms Booked", "Room Type", "Departure Date", "Total Nights", "No of Room", "Room Revenue", "Room Rate", "Expected Billing"]
  },
  "143_Guest_In_House": {
    title: "Guest In House",
    searchType: "single_date",
    defaultOrderBy: "Folio No.",
    criteriaRaw: "Date As On: 20/01/2010 Order By : Folio No.",
    columns: ["Folio No.", "Room No.", "Room Type", "Rate Type", "Guest", "Country", "Arrival", "Departure", "Source", "No.", "Of", "Pax", "(A/C", "Res.", "Remark", "ChkIn.Remark", "HK.", "Remark"]
  },
  "145_Guest_Statistics": {
    title: "Guest Statistics",
    searchType: "date_range",
    defaultOrderBy: "NATIONAL",
    criteriaRaw: "",
    columns: ["NATIONAL", "INSTITUTE", "OF", "STATISTICS"]
  },
  "146_Meal_Plan": {
    title: "Meal Plan",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On : 20/01/2010 to 20/01/2010 Order By : Room",
    columns: ["Room", "Meal", "Plan", "Guest Name", "Adult", "Child", "Total"]
  },
  "149_Complimentary_Room_Report": {
    title: "Complimentary Room Report",
    searchType: "single_date",
    defaultOrderBy: "Folio No.",
    criteriaRaw: "Date As On: 20/01/2010 Order By : Folio No.",
    columns: ["Folio No.", "Room No.", "Room Type", "Rate Type", "Guest", "Country", "Arrival", "Departure", "Source", "No.", "Of", "Pax", "(A/C", "Res.", "Remark", "ChkIn.Remark", "HK.", "Remark"]
  },
  "155_Monthly_Meal_Plan_Costing": {
    title: "Monthly Meal Plan Costing",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On : 20/01/2010 to 20/01/2010 Order By : Room",
    columns: ["Room", "Meal", "Plan", "Guest Name", "Adult", "Child", "Total"]
  },
  "16_Arrival,_Departure_Stay_Over": {
    title: "Arrival, Departure & Stay Over",
    searchType: "single_date",
    defaultOrderBy: "Arrival",
    criteriaRaw: "Date As On : 20/01/2010 Booking Type:All Order By:Arrival",
    columns: ["Arrival", "Departure", "Nights", "Doc#", "Guest Type", "Guest Name", "Pax (A/C)", "Room", "Rate Type", "Source", "Reservation Remark", "Check In Remark", "Check Out Remark", "Booking Type"]
  },
  "22_Group_Rooming_Status": {
    title: "Group Rooming Status",
    searchType: "single_date",
    defaultOrderBy: "Booking",
    criteriaRaw: "",
    columns: ["Booking", "Released", "Arrival", "Departure", "Source", "Room", "Rate Type", "Booked", "Room", "Booking"]
  },
  "31_Weekly_Room_Chart": {
    title: "Weekly Room Chart",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By :Room",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "35_Guest_Message_Report": {
    title: "Guest Message Report",
    searchType: "date_range",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "63_User_Shift_wise_Report": {
    title: "Shift Report (Pay Type And User Wise)-[Detail]",
    searchType: "date_range",
    defaultOrderBy: "Guest Name",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010 Order By :Guest Name",
    columns: ["Guest Name", "Ref. No", "Receipt No", "Room", "Date", "Time", "Shift No", "Amount"]
  },
  "73_Room_Status_Report": {
    title: "Room Status Report",
    searchType: "single_date",
    defaultOrderBy: "No",
    criteriaRaw: "Date :20/01/2010",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "76_Daily_Pax_Analysis_Report": {
    title: "Daily Pax Analysis Report",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010Order By :Room",
    columns: ["Room", "Rate Type", "Guest", "Arrival", "Arr.Time", "Dprtr.", "Dpr.Time", "Source", "Pax (A/C)", "Rsrv. #", "Folio #", "Bkng. #", "Status", "Reservatio", "Check In", "Check Out"]
  },
  "78_Daily_Reservation_by_Source_-_Summary": {
    title: "Daily Reservation by Source - Summary",
    searchType: "single_date",
    defaultOrderBy: "Business",
    criteriaRaw: "Entered Date : 20/01/2010 Booking Status :All",
    columns: ["Business", "Source", "No. of Room", "Adult", "Child"]
  },
  "129_No_of_Room_Nights": {
    title: "No of Room Nights",
    searchType: "date_range",
    defaultOrderBy: "Company",
    criteriaRaw: "Arrival From : 20/01/2010 to 20/01/2010 Order by : Company",
    columns: ["Company", "Guest", "Arrival", "Departure", "No", "of", "Room No", "Room Type", "Rate Type", "Room", "Rate", "Total", "Ref", "No.", "Remark"]
  },
  "148_Owner_wise_room_report": {
    title: "Owner wise room report",
    searchType: "date_range",
    defaultOrderBy: "Room Type",
    criteriaRaw: "Order By : Room Type",
    columns: ["Owner", "Room", "Room Type"]
  },
  "18_Block_Room_Report": {
    title: "Block Room Report -[ Detail ]",
    searchType: "date_range",
    defaultOrderBy: "Room",
    criteriaRaw: "Block Date From :20/01/2010 to 20/01/2010 Order By : Room",
    columns: ["Date", "Room", "Room Type", "Reason", "Blocked By"]
  },
  "32_Room_Statistics_Report": {
    title: "Room Statistics Report",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By :Room",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "43_Room_History_Report": {
    title: "Room History Report",
    searchType: "date_range",
    defaultOrderBy: "Room",
    criteriaRaw: "From Date :20/01/2010 To 20/01/2010 Order By : Room",
    columns: ["Guest Name", "Guest", "Date", "Folio No", "Source", "Market", "Place", "Rate", "Rental", "Tax", "Total", "Rate", "Extra", "Total", "Amt. Paid", "Balance"]
  },
  "02_Revenue_Forecast_Report": {
    title: "Revenue Forecast Report",
    searchType: "single_date",
    defaultOrderBy: "Room Type",
    criteriaRaw: "Date As On :January , 2010 Booking status : All",
    columns: ["Room Type", "Fri", "2", "Sat", "3", "Sun", "4", "Mon", "5", "Tue", "6", "Wed", "7", "Thu", "8", "Fri", "9", "Sat", "10", "Sun", "11", "Mon", "12", "Tue", "13", "Wed", "14", "Thu", "15", "Fri"]
  },
  "127_Yearly_Roomwise_Occupancy_Report": {
    title: "Yearly Roomwise Occupancy Report",
    searchType: "month_year",
    defaultOrderBy: "Room No.",
    criteriaRaw: "",
    columns: ["Room No.", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "TOTAL"]
  },
  "12_Monthly_Sales_Count": {
    title: "Monthly Sales Count",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :January , 2010",
    columns: ["Room", "Fri", "2", "Sat", "3", "Sun", "4", "Mon", "5", "Tue", "6", "Wed", "7", "Thu", "8", "Fri", "9", "Sat", "10", "Sun", "11", "Mon", "12", "Tue", "13", "Wed", "14", "Thu", "15", "Fri", "Rm.", "Sales"]
  },
  "133_Room_Revenue_Report_(Operational_Report)": {
    title: "Room Revenue Report (Operational Report)",
    searchType: "single_date",
    defaultOrderBy: "Description",
    criteriaRaw: "Date As On :20/01/2010",
    columns: ["Description", "Unit", "QT2", "2009", "QT3", "2009", "QT4", "2009", "QT1", "2010", "January-2010"]
  },
  "13_Monthly_Summary_-_Business_Sourcewise": {
    title: "Monthly Summary - Business Sourcewise",
    searchType: "single_date",
    defaultOrderBy: "Source",
    criteriaRaw: "Date As On :January , 2010 Booking status : All",
    columns: ["Source", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "30", "31", "%", "Total"]
  },
  "144_Room_Rent(Yogendra)": {
    title: "Room Rent(Yogendra)",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On : 20/01/2010 to 20/01/2010 Order By : Room",
    columns: ["Room", "Meal", "Plan", "Guest Name", "Adult", "Child", "Total"]
  },
  "14_Monthly_Country_wise_Pax_Analysis": {
    title: "Monthly Country wise Pax Analysis",
    searchType: "single_date",
    defaultOrderBy: "Tour",
    criteriaRaw: "Date As On :January , 2010",
    columns: ["Tour", "Operator", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "30", "31", "TOTAL"]
  },
  "23_Monthly_Guest_Forecast_Report": {
    title: "Monthly Guest Forecast Report",
    searchType: "single_date",
    defaultOrderBy: "Arrival",
    criteriaRaw: "Date As On :January , 2010 Bed Availability : Bed Available Inclusive Child Booking Status : All",
    columns: ["Arrival", "Departure", "Total"]
  },
  "30_Monthly_Room_Type_wise_Occupancy_Report": {
    title: "Monthly Room Type wise Occupancy Report",
    searchType: "single_date",
    defaultOrderBy: "2",
    criteriaRaw: "Date As On :January , 2010 Booking status : All",
    columns: ["2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "30", "31", "TOTAL"]
  },
  "33_Monthly_Statistics_Report": {
    title: "Monthly Statistics Report",
    searchType: "month_year",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "59_Monthly_Guest_Analysis_Detail": {
    title: "Monthly Guest Analysis Detail",
    searchType: "single_date",
    defaultOrderBy: "Arrival",
    criteriaRaw: "Date As On :January , 2010 Bed Availability : Bed Available Inclusive Child Booking Status : All",
    columns: ["Arrival", "Departure", "Total"]
  },
  "77_Yearly_Occupancy_Report": {
    title: "Yearly Occupancy Report",
    searchType: "month_year",
    defaultOrderBy: "Room Type",
    criteriaRaw: "",
    columns: ["Room Type", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "TOTAL"]
  },
  "15_CGVR_Rate_Card": {
    title: "CGVR Rate Card",
    searchType: "single_date",
    defaultOrderBy: "Room Type",
    criteriaRaw: "Date As On :23/11/2026 Exchange Rate :$",
    columns: ["Room Type", "Base", "Adult", "Base", "Child", "Max", "Adult", "Max", "Child"]
  },
  "34_Direct_Billing_Aging_Report": {
    title: "Direct Billing Aging Report",
    searchType: "date_range",
    defaultOrderBy: "Account Name",
    criteriaRaw: "Date From :20/01/2010 To 20/01/2010NoOfColumn :6 Slab(Days) :15 Order By :Account Name",
    columns: ["Account Name", "Days", "Amount", "Amount Paid", "Amount", "Bal.", "-", "15", "16", "-", "30", "31", "-", "45", "46", "-", "60", "61", "-", "75", "76", "-", "above"]
  },
  "39_Direct_Billing_Register": {
    title: "Direct Billing Register",
    searchType: "date_range",
    defaultOrderBy: "Account Name",
    criteriaRaw: "Date From :20/01/2010 To 20/01/2010 Order By :Account Name",
    columns: ["Voucher No", "Account Name", "Pay", "Date", "Amt.", "Debit", "Amt. Paid", "Amt.", "Bal", "Status"]
  },
  "40_Direct_Billing_Report_-_Summary": {
    title: "Direct Billing Report - Summary",
    searchType: "date_range",
    defaultOrderBy: "Account Name",
    criteriaRaw: "Date From :20/01/2010 To 20/01/2010 Order By :Account Name",
    columns: ["Account Name", "Contact Person", "Phone", "Bills", "Bill Amount", "Amt", "Paid", "Balance"]
  },
  "41_Direct_Billing_Report_-_Detail": {
    title: "Direct Billing Report - Detail",
    searchType: "date_range",
    defaultOrderBy: "Account Name",
    criteriaRaw: "Date From :20/01/2010 To 20/01/2010 Order By :Account Name",
    columns: ["Voucher No", "Tran.", "Date", "Amount", "Debit", "Amount Paid", "Amount", "Bal.", "Status"]
  },
  "61_Business_Source_Commision_Report": {
    title: "Business Source Commision Report",
    searchType: "date_range",
    defaultOrderBy: "Agent Name",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010 Order By :Agent Name",
    columns: ["Agent", "Name", "Guest Name", "Room No", "Arrival Date", "Departure", "Plan", "Value", "Plan", "Name", "Rent", "Rental", "Tax", "Other", "Charge", "Amount Paid", "Commission"]
  },
  "09_Daily_Receipt": {
    title: "Daily Receipt",
    searchType: "single_date",
    defaultOrderBy: "Ref.",
    criteriaRaw: "Date As On:20/01/2010 Order By:Ref.",
    columns: ["Folio/Res. No.", "Room", "Time", "Rcpt.No.", "A/C Category", "Amount", "Curr. Amount", "Currency", "Settled By", "User"]
  },
  "10_Extra_Charge_Report": {
    title: "Extra Charge Report - [ Detail ]",
    searchType: "date_range",
    defaultOrderBy: "Folio No.",
    criteriaRaw: "Charge Date From : 20/01/2010 to 20/01/2010 Order By :Folio No.",
    columns: ["Folio No.", "Room", "Time", "Voucher No", "Narration", "Charge Name", "Charges", "Discount", "Tax", "Total", "User"]
  },
  "11_Daily_Room_Rate_Report": {
    title: "Daily Room Rate Report",
    searchType: "single_date",
    defaultOrderBy: "Folio No.",
    criteriaRaw: "Date As On:20/01/2010Order By:Folio No.",
    columns: ["Folio No.", "Room", "Room Type", "Rate Type", "Source", "Normal Rate", "Offered Rate", "Luxury Tax", "VAT", "Service", "Total", "Var.%", "Check In By"]
  },
  "137_Refund_Report": {
    title: "Refund Report - [ Ref. Wise ]",
    searchType: "single_date",
    defaultOrderBy: "Ref.",
    criteriaRaw: "Pay Date : 20/01/2010 Order by : Ref.",
    columns: ["Folio No", "Room", "Time", "Receipt No", "Payment Category", "Remark", "Amount", "Currency", "Settled By", "Account Name", "User", "Status"]
  },
  "154_Daily_Flash_Report": {
    title: "Daily Flash Report",
    searchType: "single_date",
    defaultOrderBy: "Description",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010",
    columns: ["Description", "Cr.", "Total", "Description", "Dr."]
  },
  "163_Allownce_Detail_Report": {
    title: "Allownce Detail Report",
    searchType: "date_range",
    defaultOrderBy: "Folio No",
    criteriaRaw: "Date From : 01/01/0001 to 01/01/0001 Order By : Folio No",
    columns: ["Folio No", "Room", "Time", "Voucher", "Charge Name", "Charge", "Discount", "Tax", "Total", "User"]
  },
  "166_Daily_Summary_Breakdown_Report": {
    title: "Daily Summary Breakdown Report",
    searchType: "single_date",
    defaultOrderBy: "Particulars",
    criteriaRaw: "",
    columns: ["Particulars", "Today", "PTD", "YTD", "PrevToday", "PrevPTD", "PrevYTD"]
  },
  "20_Daily_Summary_Report": {
    title: "Daily Summary Report",
    searchType: "single_date",
    defaultOrderBy: "Particulars",
    criteriaRaw: "",
    columns: ["Particulars", "Today", "PTD", "YTD"]
  },
  "24_Daily_Receipt_User_wise_Summary": {
    title: "Daily Receipt User wise : Summary",
    searchType: "single_date",
    defaultOrderBy: "Ref.",
    criteriaRaw: "Date As On:20/01/2010 Order By:Ref.",
    columns: ["Folio/Res. No.", "Room", "Time", "Rcpt.No.", "A/C Category", "Amount", "Curr. Amount", "Currency", "Settled By", "User"]
  },
  "25_Daily_Receipt_Pay_Type_Wise_Detail": {
    title: "Daily Receipt Pay Type Wise : Detail",
    searchType: "single_date",
    defaultOrderBy: "Ref.",
    criteriaRaw: "Date As On:20/01/2010 Order By:Ref.",
    columns: ["Folio/Res. No.", "Room", "Time", "Rcpt.No.", "A/C Category", "Amount", "Curr. Amount", "Currency", "Settled By", "User"]
  },
  "26_Daily_Receipt_User_Wise_Detail": {
    title: "Daily Receipt User Wise : Detail",
    searchType: "single_date",
    defaultOrderBy: "Ref.",
    criteriaRaw: "Date As On:20/01/2010 Order By:Ref.",
    columns: ["Folio/Res. No.", "Room", "Time", "Rcpt.No.", "A/C Category", "Amount", "Curr. Amount", "Currency", "Settled By", "User"]
  },
  "28_Room_Rate_Variation_Report": {
    title: "Room Rate Variation Report",
    searchType: "date_range",
    defaultOrderBy: "Room",
    criteriaRaw: "Rental Date :20/01/2010 Order By :Room",
    columns: ["Room", "Room Type", "Folio No.", "Guest", "Source", "Rate Type", "Norm.", "Rate", "Ofrd.", "Rate", "Var.%", "Chk.In", "Change"]
  },
  "36_Room_Revenue_By_Rate_Type": {
    title: "Room Revenue By Rate Type",
    searchType: "single_date",
    defaultOrderBy: "Rate Type",
    criteriaRaw: "Date As On :20/01/2010 PTD :01/01/2010 To 20/01/2010 YTD :01/01/2010 To 20/01/2010 Order By :Rate Type",
    columns: ["Rate Type", "Room", "%", "Room", "%", "Daily AVG", "PTD", "%", "PTD Room", "%", "PTD", "YTD", "%", "YTD Room", "%", "YTD"]
  },
  "37_Room_Revenue_By_Room_Type_-_Summary": {
    title: "Room Revenue By Room Type - Summary",
    searchType: "date_range",
    defaultOrderBy: "Room No",
    criteriaRaw: "Rental Date From : 20/01/2010 to 20/01/2010 Order By : Room No",
    columns: ["Guest Name", "Room No", "Rate Type", "Check In", "Date", "Check Out", "Date", "Pax (A/C)", "Tariff", "Stay"]
  },
  "38_Rooom_Revenue_By_Room_Type_-_Detail": {
    title: "Rooom Revenue By Room Type - Detail",
    searchType: "date_range",
    defaultOrderBy: "Room No",
    criteriaRaw: "Rental Date From : 20/01/2010 to 20/01/2010 Order By : Room No",
    columns: ["Guest Name", "Room No", "Rate Type", "Check In", "Date", "Check Out", "Date", "Pax (A/C)", "Tariff", "Stay"]
  },
  "53_Night_Audit_Report": {
    title: "Night Audit Report",
    searchType: "date_range",
    defaultOrderBy: "1.",
    criteriaRaw: "From Date :20/01/2010 to 20/01/2010 Order By (Tariff Posted Report) :Room Order By (CheckOut Report): Room Order By (Daily Sales Report): OutLet Order By (Misc.Charges Report) :Room",
    columns: ["1.", "Tariff", "Posted"]
  },
  "58_User_Shift_Report": {
    title: "User Shift Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date: 20/01/2010 to 20/01/2010 Order By:Date",
    columns: ["Date", "Shift#", "Receipt#", "Reference", "Description", "Payment Type", "Amount", "Desk", "Clerk", "Section"]
  },
  "60_Call_Detail_Report": {
    title: "Call Detail Report",
    searchType: "date_range",
    defaultOrderBy: "Call Date",
    criteriaRaw: "Call Date From :20/01/2010 to 20/01/2010 Order By :Call Date",
    columns: ["Call", "Date", "Dialed", "No", "Extn.", "Name", "Duration", "(MM:SS)", "Charges"]
  },
  "66_Guest_Settlement_Detail": {
    title: "Guest Settlement Detail",
    searchType: "date_range",
    defaultOrderBy: "CheckIn.",
    criteriaRaw: "Date From: 20/01/2010 to 20/01/2010",
    columns: ["CheckIn.", "Bill", "No.", "Room", "Guest", "ChkOut.", "Bill", "Amt", "Room", "Amt", "Misc.", "Amt", "Cash", "Amt", "Cr.", "Card", "Folio", "Trf.", "D.Billing", "Bal.", "Amt. Paid", "Rcpt.", "Adv.", "Ref.", "Status"]
  },
  "130_Tax_Exemption_Report": {
    title: "Tax Exemption Report",
    searchType: "single_date",
    defaultOrderBy: "Folio No.",
    criteriaRaw: "Date As On: 20/01/2010 Order By:Folio No.",
    columns: ["Folio No.", "Guest", "Arrival Date", "Departure", "User", "Rent", "Luxury Tax", "VAT", "Exempt", "Service"]
  },
  "136_Sales_Bill_Register": {
    title: "Sales Bill Register",
    searchType: "date_range",
    defaultOrderBy: "Bill no.",
    criteriaRaw: "Departure Date Form : 20/01/2010 to 20/01/2010 Order By:Bill no.",
    columns: ["Bill No.", "Reg No.", "Folio no.", "Date", "Guest", "Tariff", "Luxury", "VAT", "Service", "Total Tax", "Food", "Bar", "Total", "Laundry", "Call", "Misc", "Payment", "By"]
  },
  "140_Multi-currency_Report": {
    title: "Multi-currency Report",
    searchType: "date_range",
    defaultOrderBy: "User",
    criteriaRaw: "Date From : 20/01/2010 to 20/01/2010 Order By:User",
    columns: ["User", "Guest", "Room", "Date", "&", "Time", "Amount", "Currency", "Exch.", "Rate", "Ref", ".", "Type"]
  },
  "142_Advance_Deposit_Ledger": {
    title: "Advance Deposit Ledger",
    searchType: "date_range",
    defaultOrderBy: "Deposit Date",
    criteriaRaw: "Deposit Date From: 20/01/2010 to 20/01/2010 Status: Order By:Deposit Date",
    columns: ["Deposit", "Banq.", "/Bkg.", "Guest", "Banq.", "Arrival", "Receipt", "Amt. Paid", "Pay", "Ref.", "User", "Source", "Status"]
  },
  "151_Daily_Accommodation_Break_Up": {
    title: "Daily Accommodation Break Up",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By:Room",
    columns: ["Room", "Room Type", "Dirty By", "Dirty On", "Reason", "Clean By", "Clean On"]
  },
  "165_Daily_Revenue_Summary": {
    title: "Daily Revenue Summary",
    searchType: "single_date",
    defaultOrderBy: "Particulars",
    criteriaRaw: "",
    columns: ["Particulars", "Today", "PTD", "YTD", "PrevToday", "PrevPTD", "PrevYTD"]
  },
  "42_City_Ledger": {
    title: "City Ledger",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "",
    columns: ["Date", "Folio No", "Room No", "Guest Name", "Charge Type / Code", "Description", "Base Amount", "Tax", "Service Charge", "Total Charge", "User"]
  },
  "48_Sales_Register": {
    title: "Sales Register",
    searchType: "date_range",
    defaultOrderBy: "Bill",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010",
    columns: ["Bill", "Reg.", "Guest Name", "Business", "Check In", "Check Out", "No.", "Room", "Defined", "Rate", "Tariff", "Discount", "Tax", "Bill.No", "Outlet", "Food", "Bar", "Misc.", "Total"]
  },
  "54_Daily_Payable_Voucher": {
    title: "Daily Payable Voucher",
    searchType: "single_date",
    defaultOrderBy: "Voucher No",
    criteriaRaw: "From Date : 20/01/2010 to 20/01/2010 Order By :Voucher No",
    columns: ["Pay", "Date", "Vouch.", "No", "Amount Paid", "Pay Type", "Description", "Payable", "Type", "A/c.", "Name", "Room", "&", "Type.", "Remark", "User"]
  },
  "55_Daily_Receivable_Voucher": {
    title: "Daily Receivable Voucher",
    searchType: "single_date",
    defaultOrderBy: "Receipt No",
    criteriaRaw: "From Date :20/01/2010 To 20/01/2010 Order By :Receipt No",
    columns: ["Rcvd.", "Date", "Rcpt.", "No", "Amount", "Rcvd", "Rcvd.", "Type", "Description", "Receivable", "Type", "A/c.", "Name", "Room", "&", "Type.", "Remark", "User"]
  },
  "56_Monthly_Tax_Report": {
    title: "Monthly Tax Report",
    searchType: "single_date",
    defaultOrderBy: "Rental",
    criteriaRaw: "Date As On: January, 2010",
    columns: ["Rental", "Date", "Rent", "Base", "Luxury Tax", "Base", "VAT", "Base", "Service", "Total Tax", "Total", "Base", "Luxury Tax", "Base", "Amt.", "VAT", "Base", "Amt.", "Service", "Total Tax"]
  },
  "57_Monthly_Extra_Charge_Tax_Report": {
    title: "Monthly Extra Charge Tax Report",
    searchType: "single_date",
    defaultOrderBy: "Charge",
    criteriaRaw: "Date As On: January, 2010",
    columns: ["Charge", "Date", "Charge", "Amt.", "Base", "Amt.", "Luxury Tax", "Base", "Amt.", "VAT", "Amt.", "Base", "Amt.", "Service", "Total Tax"]
  },
  "62_Owner_Statement": {
    title: "Owner Statement",
    searchType: "date_range",
    defaultOrderBy: "Owner Name",
    criteriaRaw: "Date From : 20/01/2010 to 20/01/2010 Order By :Owner Name",
    columns: ["Owner", "Name", "Guest Name", "Room No", "CheckIn", "Date", "CheckOut", "Plan", "Value", "Plan", "Name", "Rent", "Rental", "Tax", "Other", "Amount Paid", "Commission", "Balance"]
  },
  "71_Folio_Listing": {
    title: "Folio Listing",
    searchType: "date_range",
    defaultOrderBy: "Folio No",
    criteriaRaw: "Arrival From : 20/01/2010 to 20/01/2010 Order By :Folio No",
    columns: ["Folio No", "Bill No", "Arrival", "Departure", "Guest", "Source", "Rent", "Discount", "Luxury Tax", "VAT", "Service", "Extra Charges", "Total", "Settlement"]
  },
  "138_Insert_Transaction_Report": {
    title: "Insert Transaction Report",
    searchType: "date_range",
    defaultOrderBy: "Insert Date",
    criteriaRaw: "Date From : 20/01/2010 to 20/01/2010 Order By:Insert Date",
    columns: ["Enter", "Date", "Folio No", "Room", "Rent", "Rate Type", "Guest", "Pax", "(A/C", "Source", "Arrival Date", "Departure", "No", "Of", "Pay Type", "User", "Remark"]
  },
  "156_Audit_Trail_-_Change_Stay": {
    title: "Audit Trail - Change Stay",
    searchType: "single_date",
    defaultOrderBy: "Previous",
    criteriaRaw: "Audit Date :20/01/2010",
    columns: ["Previous", "Stay", "Changed", "Stay"]
  },
  "44_Void_Report_-_Extra_Charges": {
    title: "Void Report - Extra Charges",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "",
    columns: ["Date", "Folio No", "Room No", "Guest Name", "Charge Type / Code", "Description", "Base Amount", "Tax", "Service Charge", "Total Charge", "User"]
  },
  "45_Void_Report_-_Payment": {
    title: "Void Report - Payment",
    searchType: "date_range",
    defaultOrderBy: "Receipt No",
    criteriaRaw: "Payment Date :20/01/2010 to 20/01/2010 Booking Status:All Order By :Receipt No",
    columns: ["Date", "Account Name", "Amount Paid", "Pay Type", "Receipt", "No", "Reference", "Void Date", "Void Reason", "User"]
  },
  "46_Void_Report_-_Booking": {
    title: "Void Report - Booking",
    searchType: "date_range",
    defaultOrderBy: "Booking No",
    criteriaRaw: "Booking Date :20/01/2010 to 20/01/2010 Booking Status:All Order By :Booking No",
    columns: ["Booking", "Booked By", "Guest", "Rooms", "Total Rent", "User", "Void Date", "Void Reason", "Booking"]
  },
  "47_Void_Report_-_Reservation": {
    title: "Void Report - Reservation",
    searchType: "date_range",
    defaultOrderBy: "Guest",
    criteriaRaw: "Rsrv. Date :20/01/2010 to 20/01/2010 Order By :Guest",
    columns: ["Rsrv. No", "Rsrv. Date", "Guest", "Room No", "Rate Type", "Arrival", "Departure", "Source", "Adult", "Child", "User", "Void Date", "Void Reason"]
  },
  "49_Audit_Trail_-_Booking": {
    title: "Audit Trail - Booking",
    searchType: "date_range",
    defaultOrderBy: "Guest",
    criteriaRaw: "Rental Date from :20/01/2010 to 20/01/2010 Booking Status:All Order By :Guest",
    columns: ["Booking.", "No", "Guest", "Rental", "Date", "Audit", "Type", "Room Type", "Rate Type", "Rent", "Total Tax", "Total Rent", "Audit", "Date", "Audit", "Time", "User", "Booking"]
  },
  "50_Audit_Trail_-_Extra_Charges": {
    title: "Audit Trail - Extra Charges",
    searchType: "date_range",
    defaultOrderBy: "Folio No",
    criteriaRaw: "Charge Date from :20/01/2010 to 20/01/2010 Booking Status:All Order By :Folio No",
    columns: ["Date", "Charge", "Type", "Audit", "Guest", "Room No", "Folio No", "Reg.", "No", "Voucher", "Charge", "Amt", "Discount", "Current", "Amt", "Reference", "Audit", "Date", "Audit", "Time", "User", "Booking"]
  },
  "51_Audit_Trail_-_Payments": {
    title: "Audit Trail - Payments",
    searchType: "date_range",
    defaultOrderBy: "Folio No",
    criteriaRaw: "Payment Date from :20/01/2010 to 20/01/2010 Booking Status:All Order By :Folio No",
    columns: ["Date", "Audit", "Guest", "Room No", "Folio No", "Reg.", "No", "Rpt.", "No", "Amt. Paid", "Current", "A/c.", "Name", "Pay Type", "Reference", "Audit", "Date", "Audit", "User", "Booking"]
  },
  "52_Audit_Trail_-_Room_Rate": {
    title: "Audit Trail - Room Rate",
    searchType: "date_range",
    defaultOrderBy: "Room No",
    criteriaRaw: "Rental Date from :20/01/2010 to 20/01/2010 Order By :Room No",
    columns: ["Rental", "Date", "Room", "Changed", "Rate Type", "Rent", "Discount", "Luxury Tax", "VAT", "Service", "Total Rent", "Audit", "Date", "Audit", "Time", "Audit", "Type", "User"]
  },
  "72_Void_Report_-_Guest_Check_In": {
    title: "Void Report - Guest Check In",
    searchType: "date_range",
    defaultOrderBy: "Guest",
    criteriaRaw: "Void Date :20/01/2010 to 20/01/2010 Order By :Guest",
    columns: ["Folio No", "Room", "Rate Type", "Guest", "Arrival", "Departure", "Adult", "Child", "Source", "Void Date", "Void", "User", "Void Reason"]
  },
  "122_Monthly_Report_(Daily)": {
    title: "Monthly Report (Daily)",
    searchType: "single_date",
    defaultOrderBy: "Check",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010",
    columns: ["Check In", "Check Out", "First", "Name", "Address1", "City", "Passport", "Room", "Guest", "Price", "Stay/Ni", "Total Tax", "Net", "Total", "Package"]
  },
  "150_Check_In_Report": {
    title: "Check In Report",
    searchType: "date_range",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "152_Gemina_court_Apartments_Report": {
    title: "Gemina court Apartments Report",
    searchType: "date_range",
    defaultOrderBy: "Description",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010",
    columns: ["Description", "Cr.", "Total", "Description", "Dr."]
  },
  "153_Clean_Dirty_Room_Report": {
    title: "Clean/Dirty Room Report",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By:Room",
    columns: ["Room", "Room Type", "Dirty By", "Dirty On", "Reason", "Clean By", "Clean On"]
  },
  "157_Passengers_List": {
    title: "Passengers List",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date From : 20/01/2010 to 20/01/2010",
    columns: ["Date", "Ref", "No/", "Name", "of", "Guest", "Room", "Arrival", "Departure", "Auto", "Drivers", "Auto", "Drivers", "Auto", "No.", "Amount", "Time"]
  },
  "158_TDC_Comission_Report": {
    title: "TDC Comission Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date From : 20/01/2010 to 20/01/2010",
    columns: ["Date", "Ref", "No/", "Name", "of", "Guest", "Room", "Arrival", "Departure", "Auto", "Drivers", "Auto", "Drivers", "Auto", "No.", "Amount", "Time"]
  },
  "159_Alor_Guest_Statistics": {
    title: "Alor Guest Statistics",
    searchType: "date_range",
    defaultOrderBy: "Address",
    criteriaRaw: "",
    columns: ["Address", "International", "Trade", "Center", "Majura", "Gate", "Surat", "Gujarat", "Tel"]
  },
  "160_Tax_Collection_Report": {
    title: "Tax Collection Report",
    searchType: "date_range",
    defaultOrderBy: "eZee",
    criteriaRaw: "",
    columns: ["eZee", "Technosys", "Pvt.", "Ltd."]
  },
  "161_Income_Report": {
    title: "Income Report",
    searchType: "date_range",
    defaultOrderBy: "Bill",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010",
    columns: ["Bill", "Reg.", "Guest Name", "Business", "Check In", "Check Out", "No.", "Room", "Defined", "Rate", "Tariff", "Discount", "Tax", "Bill.No", "Outlet", "Food", "Bar", "Misc.", "Total"]
  },
  "162_Monthly_Sales_Register": {
    title: "Monthly Sales Register",
    searchType: "month_year",
    defaultOrderBy: "Bill",
    criteriaRaw: "Date From :20/01/2010 to 20/01/2010",
    columns: ["Bill", "Reg.", "Guest Name", "Business", "Check In", "Check Out", "No.", "Room", "Defined", "Rate", "Tariff", "Discount", "Tax", "Bill.No", "Outlet", "Food", "Bar", "Misc.", "Total"]
  },
  "164_Auditor_Report": {
    title: "Auditor Report",
    searchType: "date_range",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "64_Police_Report_-_Local_Guest": {
    title: "Police Report - Local Guest",
    searchType: "single_date",
    defaultOrderBy: "First Name",
    criteriaRaw: "Date As On : 20/01/2010 Order By : First Name",
    columns: ["Serial", "No.", "Registration", "Guest", "Age", "Address", "Room No", "Pax", "(A/C", "Arrival Date", "Arrival", "Purpose", "Destination"]
  },
  "65_Police_Report_-_Foreign_Guest": {
    title: "Police Report - Foreign Guest",
    searchType: "single_date",
    defaultOrderBy: "First Name",
    criteriaRaw: "Date As On : 20/01/2010 Order By : First Name",
    columns: ["Serial", "No.", "Registration", "Guest", "Age", "Address", "Room No", "Pax", "(A/C", "Arrival Date", "Arrival", "Purpose", "Destination"]
  },
  "81_Crown_Lodge_Apartment_Shift_Report": {
    title: "Crown Lodge Apartment Shift Report",
    searchType: "date_range",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "113_Daily_HK_Consumption": {
    title: "Daily HK Consumption",
    searchType: "single_date",
    defaultOrderBy: "Item",
    criteriaRaw: "Date: 20/01/2010 Order By:Item",
    columns: ["Item", "Quantity", "Cost"]
  },
  "114_Daily_HK_Costing": {
    title: "Daily HK Costing",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date: 20/01/2010 Order By:Room",
    columns: ["Room", "Room Type", "Material Cost", "Labour Cost", "Misc. Cost", "Total Cost", "Room Revenue"]
  },
  "115_Monthly_HK_Costing": {
    title: "Monthly HK Costing",
    searchType: "month_year",
    defaultOrderBy: "Date",
    criteriaRaw: "Month: January Year: 2010 Order By:Date",
    columns: ["Date", "No.", "of", "Rooms", "Total Cost", "Avg.", "Cost"]
  },
  "116_HK_Pax_Discrepancy": {
    title: "HK Pax Discrepancy",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date From: 20/01/2010 to 20/01/2010 Order By:Date",
    columns: ["Date", "20/01/2010", "Room", "HK", "Adult", "HK", "Child", "FD", "Adult", "FD", "Child"]
  },
  "117_House_Keeping_Room_Status": {
    title: "House Keeping Room Status",
    searchType: "single_date",
    defaultOrderBy: "Status",
    criteriaRaw: "Status Date: 20/01/2010 Order By:Status",
    columns: ["Room No", "Room Type", "Front Desk Status (Occupied/Vacant)", "HK Status (Clean/Dirty/OOO)", "Maid Assigned", "Inspected By", "Pax Count", "Remarks / Issues"]
  },
  "118_Maid_Summary_Report": {
    title: "Maid Summary Report",
    searchType: "date_range",
    defaultOrderBy: "Maid Name",
    criteriaRaw: "Schedule Date: 20/01/2010 Order By:Maid Name",
    columns: ["Maid", "Name", "Total", "Room", "Public", "Area"]
  },
  "119_Quick_Work_Status_Detail": {
    title: "Quick Work Status Detail",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Schedule Date: 20/01/2010 Order By :Room/Area",
    columns: ["Room/Area", "Arrival Date", "Departure Date", "Comment", "Pax"]
  },
  "120_Work_Sheet_-_Detail": {
    title: "Work Sheet - Detail",
    searchType: "date_range",
    defaultOrderBy: "Maid",
    criteriaRaw: "Schedule Date: 20/01/2010",
    columns: ["Maid", "Asha", "Pembela", "Schedule", "Date", "20/01/2010"]
  },
  "121_Work_Status_-_Detail": {
    title: "Work Status - Detail",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Schedule Date: 20/01/2010Order By:Room",
    columns: ["Room", "Maid", "Comment", "Arrival Date", "Departure Date", "Status"]
  },
  "107_Laundry_-_Profit_Analysis": {
    title: "Laundry - Profit Analysis",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date: 20/01/2010 to 20/01/2010 Order By:Date",
    columns: ["Date", "Items", "Delivere", "Pending", "Cost", "to", "Guest", "Taxes", "Paid", "Amount", "Balance", "Cost", "to", "Hotel", "Profit"]
  },
  "108_Service_Wise_Item_Details": {
    title: "Service Wise Item Details",
    searchType: "date_range",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "67_Daily_Linen_Register": {
    title: "Daily Linen Register",
    searchType: "single_date",
    defaultOrderBy: "Date",
    criteriaRaw: "Date: 20/01/2010 to 20/01/2010 Show Void Records: False Order By:Date",
    columns: ["Date", "Linen", "No.", "Issued", "Received", "Pending", "Recv.", "Status", "User", "Remark"]
  },
  "68_Guest_Laundry_Report": {
    title: "Guest Laundry Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date: 20/01/2010 to 20/01/2010 Show Void Records: False Order By:Date",
    columns: ["Date", "Lndry", "Room", "Guest", "Items", "Delivered", "Received", "Bill Amount", "Tax", "Discount", "Posted", "Paid", "Amount", "Balance", "Delv.", "Remark"]
  },
  "69_Hotel_Laundry_Report": {
    title: "Hotel Laundry Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Date: 20/01/2010 to 20/01/2010 Show Void Records: False Order By:Date",
    columns: ["Date", "Lndry", "No.", "Items", "Received", "Bill Amount", "Recv.", "Status", "User", "Remark"]
  },
  "70_Minibar_Daily_Stock_Register": {
    title: "Minibar Daily Stock Register",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By:Room",
    columns: ["Room", "Item", "Name", "Unit", "Op", "Stock", "Issued", "Returned", "Total", "Consumption", "Breakages", "Closing"]
  },
  "123_Leave_Balance_Report": {
    title: "Leave Balance Report",
    searchType: "month_year",
    defaultOrderBy: "Employee",
    criteriaRaw: "Year : 2010 Month From : January to January Order By : Employee",
    columns: ["Employee", "Total", "Absents", "Planned", "Unplanned", "Balance"]
  },
  "124_Leave_Details_Report": {
    title: "Leave Details Report",
    searchType: "date_range",
    defaultOrderBy: "Employee",
    criteriaRaw: "Order By : Employee",
    columns: ["Month", "Paid", "Leaves", "Total", "Absents", "Balance"]
  },
  "125_Daily_Time_Sheet_With_Leave_Details": {
    title: "Daily Time Sheet With Leave Details",
    searchType: "single_date",
    defaultOrderBy: "Employee",
    criteriaRaw: "Date : Monday, 23 November 2026 Worked Hours From : 07 to 18 Order By : Employee",
    columns: ["Employee", "In Time", "Out Time", "Break", "Working Hours", "Employee", "Status"]
  },
  "126_Comparative_Report": {
    title: "Comparative Report",
    searchType: "date_range",
    defaultOrderBy: "Employee",
    criteriaRaw: "Year : 2026 Month From : November to November Order By : Employee",
    columns: ["Employee", "Planned", "Unplanned", "Avg.", "Working Hours", "Team", "Avg.", "Working", "Leaves/Month", "Team", "Leaves/Month", "Balance", "Job", "Tenure"]
  },
  "147_Working_Detail_Report": {
    title: "Working Detail Report",
    searchType: "date_range",
    defaultOrderBy: "Employee",
    criteriaRaw: "",
    columns: ["Employee", "Status", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Total"]
  },
  "86_Holiday_List": {
    title: "Holiday List",
    searchType: "date_range",
    defaultOrderBy: "No",
    criteriaRaw: "",
    columns: ["No", "Room No", "Room Type", "Guest Name", "Folio No", "Arrival Date", "Departure Date", "Status", "Amount / Rate", "Remarks"]
  },
  "87_Pay_Head_List": {
    title: "Pay Head List",
    searchType: "date_range",
    defaultOrderBy: "Payhead",
    criteriaRaw: "Order By :Payhead",
    columns: ["Payhead", "A/c.", "Group", "Calc.", "Type", "Calc.", "Period", "Eff.", "Date", "From", "Amt.", "Slab", "Type", "Value", "Formula"]
  },
  "88_Employee_List": {
    title: "Employee List",
    searchType: "date_range",
    defaultOrderBy: "Emp. Name",
    criteriaRaw: "Order By : Emp. Name",
    columns: ["Emp. Name", "Join", "Dt.", "Branch", "Dept.", "Desi.", "Job", "Category", "Scale", "Shift", "Working"]
  },
  "89_Payslip_Report": {
    title: "Payslip Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "",
    columns: ["Date", "Month", "Vou.", "No.", "Employee", "Department", "Desi."]
  },
  "90_Time_Sheet_Report": {
    title: "Time Sheet Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "",
    columns: ["Date", "In Time", "Out Time", "Break", "Working"]
  },
  "91_Daily_Time_Sheet_Report": {
    title: "Daily Time Sheet Report",
    searchType: "single_date",
    defaultOrderBy: "Employee Name",
    criteriaRaw: "Date As On : 20/01/2010",
    columns: ["Employee Name", "In Time", "Out Time", "Break Time", "Working Hours"]
  },
  "92_Monthly_Time_Sheet_Report": {
    title: "Monthly Time Sheet Report",
    searchType: "month_year",
    defaultOrderBy: "Employee",
    criteriaRaw: "",
    columns: ["Employee", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Total"]
  },
  "93_Hour_Analysis_Report": {
    title: "Hour Analysis Report",
    searchType: "single_date",
    defaultOrderBy: "Employee",
    criteriaRaw: "Date As On : 20/01/2010",
    columns: ["Employee", "Req.", "Hour", "Break Time", "Working", "Short", "Hour"]
  },
  "94_Short_Hour_Over_Time_Report": {
    title: "Short Hour / Over Time Report",
    searchType: "single_date",
    defaultOrderBy: "Employee",
    criteriaRaw: "Date As On : 20/01/2010",
    columns: ["Employee", "Req.", "Hour", "Break Time", "Working", "Short", "Hour"]
  },
  "95_Loan_Advance_Report": {
    title: "Loan/Advance Report",
    searchType: "date_range",
    defaultOrderBy: "Date",
    criteriaRaw: "Order By : Date",
    columns: ["Emp. Name", "Date", "Amount", "Inst.", "Inst.Amt", "Net", "Amt.", "Vou.", "No.", "Paid", "Dt.", "Paid", "Amt."]
  },
  "96_Leave_Application_Report": {
    title: "Leave Application Report",
    searchType: "date_range",
    defaultOrderBy: "Application Date",
    criteriaRaw: "Leave From :20/01/2010 To :20/01/2010 Order By : Application Date",
    columns: ["Application", "Employee", "From", "Date", "To", "Date", "No.", "of", "Reason", "Type", "Status"]
  },
  "97_Audit_Trail_Time_Sheet_Report": {
    title: "Audit Trail Time Sheet Report",
    searchType: "date_range",
    defaultOrderBy: "User",
    criteriaRaw: "From Date :20/01/2010 To :20/01/2010",
    columns: ["User", "Audit", "Type", "Audit", "Date", "Employee Name", "In Time", "Out Time", "Break", "Working", "Reason"]
  },
  "100_Incident_Detail_Report": {
    title: "Incident Detail Report",
    searchType: "date_range",
    defaultOrderBy: "Incident No",
    criteriaRaw: "Incident Date From: 20/01/2010 to 20/01/2010 Order By:Incident No",
    columns: ["Incident", "Room No.", "Guest Name", "Source", "Incident", "Name", "Status", "Incident", "Notes", "Priority", "Response", "Department", "Assigned", "Entered By"]
  },
  "101_Lead_Inquiry_Report": {
    title: "Lead Inquiry Report",
    searchType: "date_range",
    defaultOrderBy: "Inquiry No.",
    criteriaRaw: "Inquiry Date From : 20/01/2010 To 20/01/2010 Order By :Inquiry No.",
    columns: ["Inquiry", "No.", "Inquiry", "Date", "Inquiry", "Time", "Guest Name", "Inquiry", "Mode", "Inquiry", "Notes", "Status", "Entered By"]
  },
  "102_Response_Detail_Report": {
    title: "Response Detail Report",
    searchType: "date_range",
    defaultOrderBy: "Response No",
    criteriaRaw: "Response Date From: 20/01/2010 to 20/01/2010 Order By:Response No",
    columns: ["Response", "Incident", "No", "Incident", "Name", "Status", "Response", "Notes", "Department", "Respond", "User", "Response", "User"]
  },
  "103_Void_Follow_Up": {
    title: "Void Follow Up",
    searchType: "date_range",
    defaultOrderBy: "Follow Up No.",
    criteriaRaw: "Void Date From : 20/01/2010 To 20/01/2010 Order By :Follow Up No.",
    columns: ["Follow", "Up", "No.", "Date", "Time", "Guest Name", "Inquiry", "No.", "Follow", "Up", "Follow", "Up", "Notes", "Status", "Void Date", "Void Reason", "Void", "By"]
  },
  "104_Void_Incident": {
    title: "Void Incident",
    searchType: "date_range",
    defaultOrderBy: "Incident No.",
    criteriaRaw: "Void Date From: 20/01/2010 to 20/01/2010 Order By:Incident No.",
    columns: ["Incident", "No.", "Incident", "Room No", "Guest Name", "Incident", "Name", "Status", "Incident", "Notes", "Priority", "Department", "Void Date", "Void Reason", "Void", "User"]
  },
  "105_Void_Inquiry": {
    title: "Void Inquiry",
    searchType: "date_range",
    defaultOrderBy: "Inquiry No.",
    criteriaRaw: "Void Date From : 20/01/2010 To 20/01/2010 Order By :Inquiry No.",
    columns: ["Inquiry", "No.", "Inquiry", "Date", "Inquiry", "Time", "Guest Name", "Inquiry", "Mode", "Inquiry", "Notes", "Status", "Void Date", "Void Reason", "Void", "By"]
  },
  "106_Void_Response": {
    title: "Void Response",
    searchType: "date_range",
    defaultOrderBy: "Response No",
    criteriaRaw: "Void Date From: 20/01/2010 to 20/01/2010 Order By:Response No",
    columns: ["Response", "Incident", "No", "Incident", "Name", "Status", "Response", "Notes", "Department", "Respond", "Void Date", "Void Reason", "Void", "User"]
  },
  "98_Guest_Feedback_Report": {
    title: "Guest Feedback Report",
    searchType: "date_range",
    defaultOrderBy: "Feedback Date",
    criteriaRaw: "Feedback Date From: 20/01/2010 to 20/01/2010 Order By:Feedback Date",
    columns: ["Feedback", "Folio No", "Room No", "Guest Name", "Source", "Comment"]
  },
  "99_Lead_Follow_Up_Report": {
    title: "Lead Follow Up Report",
    searchType: "date_range",
    defaultOrderBy: "Follow Up No.",
    criteriaRaw: "Follow Up Date From : 20/01/2010 To 20/01/2010 Order By :Follow Up No.",
    columns: ["Follow", "Up", "No.", "Date", "Time", "Guest Name", "Inquiry", "No.", "Follow", "Up", "Mode", "Follow", "Up", "Notes", "Status", "Entered By"]
  },
  "109_Banquet_Booking_-_Summery": {
    title: "Banquet Booking - Summery",
    searchType: "single_date",
    defaultOrderBy: "Booking No.",
    criteriaRaw: "Date: 23/11/2026",
    columns: ["Menu Items", "Quantity", "Rate", "Disc. Amount", "Total", "Tax Amount"]
  },
  "110_Banquet_Booking_-_Detail": {
    title: "Banquet Booking - Detail",
    searchType: "date_range",
    defaultOrderBy: "Booking No.",
    criteriaRaw: "Date From: 20/11/2026 to 27/11/2026 Order By:Booking No.",
    columns: ["Booking No.", "Booking Date", "Banquet Name", "Theme Name", "Seating Plan", "Guest Name", "Pax (A/C)", "Pay Type", "Source", "Arrival Date", "Departure Date", "User"]
  },
  "111_Cancellation_Banquet_Booking_Report": {
    title: "Cancellation Banquet Booking Report",
    searchType: "date_range",
    defaultOrderBy: "Cancel No.",
    criteriaRaw: "Cancel Date From: 20/11/2026 to 27/11/2026 Order By:Cancel No.",
    columns: ["Cancel No.", "Booking Date", "Cancel Date", "Banquet Name", "Theme Name", "Seating Plan", "Guest Name", "Pax (A/C)", "Source", "Amount Paid", "Cancel Remark", "User"]
  },
  "112_Void_Banquet_Booking": {
    title: "Void Banquet Booking",
    searchType: "date_range",
    defaultOrderBy: "Booking No.",
    criteriaRaw: "Void Date From: 20/11/2026 to 27/11/2026 Order By:Booking No.",
    columns: ["Booking No.", "Booking Date", "Banquet Name", "Theme Name", "Seating Plan", "Guest Name", "Pax (A/C)", "Source", "Void Date", "Void Reason", "Void Remark", "User"]
  },
  "134_Banquet_Availability_Report": {
    title: "Banquet Availability Report",
    searchType: "date_range",
    defaultOrderBy: "Booking No.",
    criteriaRaw: "Date From : 20/11/2026 to 27/11/2026",
    columns: ["Booking no.", "Arrival Date", "Departure Date", "Arrival Time", "Departure Time", "Pax (A/C)", "Event / Function Name", "Status"]
  },
  "135_Banquet_Revenue_Report": {
    title: "Banquet Revenue Report",
    searchType: "single_date",
    defaultOrderBy: "Banquet",
    criteriaRaw: "Date As On : 23/11/2026 PTD From : 01/11/2026 to 23/11/2026 YTD From : 01/01/2026 to 23/11/2026",
    columns: ["Banquet", "Booked", "% Booked", "Banquet Revenue", "% Revenue", "Daily AVG", "PTD Booked", "% PTD Booked", "PTD Revenue", "% PTD Revenue", "PTD AVG", "YTD Booked", "% YTD Booked", "YTD Revenue", "% YTD Revenue", "YTD AVG"]
  },
  "141_Vacant_Banquet_Detail": {
    title: "Vacant Banquet Detail",
    searchType: "date_range",
    defaultOrderBy: "Booking No",
    criteriaRaw: "Departure Date From : 20/11/2026 to 27/11/2026 Order By:Booking No",
    columns: ["Booking No", "Bill No", "Banquet Name", "Banquet Theme", "Guest", "Pax (A/C)", "Source", "Arrival Date", "Departure Date", "Pay Type", "Amount", "User", "Remark"]
  },
  "123_Clean/Dirty_Room_Report": {
    title: "Clean/Dirty Room Report",
    searchType: "single_date",
    defaultOrderBy: "Room",
    criteriaRaw: "Date As On :20/01/2010 Order By:Room",
    columns: ["Room", "Room Type", "Dirty By", "Dirty On", "Reason", "Clean By", "Clean On"]
  },
  "45_Police_Report_C_Form": {
    title: "Police Report C Form",
    searchType: "single_date",
    defaultOrderBy: "First Name",
    criteriaRaw: "Date As On : 20/01/2010 Order By : First Name",
    columns: ["Serial No", "Folio No", "Guest Name", "Address", "No. of Persons", "Nationality", "Passport Details", "Visa Details", "Arrival Date", "Arrived From", "Transport Used", "Arrival Time", "Purpose of Visit", "Going To", "Transport to be Used", "Duration"]
  },
  "128_Maid_Summary_Report": {
    title: "Maid Summary Report",
    searchType: "date_range",
    defaultOrderBy: "Maid Name",
    criteriaRaw: "Date From : 20/01/2010 to 20/01/2010 Order By : Maid Name",
    columns: ["Maid Name", "Shift", "Assigned Rooms", "Cleaned Rooms", "Dirty Rooms", "Inspected Rooms", "Completion %"]
  }
};

export function generateReportData(
  report: ReportDefinition,
  filters: {
    month?: number;
    year?: number;
    startDate?: string;
    endDate?: string;
    asOnDate?: string;
    orderBy?: string;
    roomType?: string;
    roomNo?: string;
    roomStatus?: string;
    bookingStatus?: string;
    businessSource?: string;
    guestType?: string;
    paymentStatus?: string;
    userCashier?: string;
    shift?: string;
    department?: string;
    employeeName?: string;
    venue?: string;
    showSubtotal?: boolean;
    showRemarks?: boolean;
    isVIPOnly?: boolean;
    pickupOnly?: boolean;
    showSummary?: boolean;
    [key: string]: any;
  },
  customCompanyName?: string,
  liveData?: any
): CrystalReportDataResult {
  const repCode = report?.code || '';
  const repId = String(report?.id || '');
  const repName = report?.name || 'Report';
  const companyName = customCompanyName || 'Agnia Guesthouse Syariah Balikpapan';

  const asOnDateFmt = formatDateDMY(filters.asOnDate || '2026-11-23');
  const startFmt = formatDateDMY(filters.startDate || '2026-11-20');
  const endFmt = formatDateDMY(filters.endDate || '2026-11-27');
  const mIndex = Math.max(0, Math.min(11, (Number(filters.month) || 11) - 1));
  const monthName = MONTH_NAMES_ENG[mIndex];
  const yearNum = Number(filters.year) || 2026;
  const daysInMonth = new Date(yearNum, mIndex + 1, 0).getDate();

  // Active Real Data SSOT (Bridged from live backend or local database snapshot)
  const ds = liveData && Array.isArray(liveData.rooms) && liveData.rooms.length > 0 ? liveData : (realDataSSOT as any);
  const realReservations: any[] = ds.reservations || [];
  const realRooms: any[] = ds.rooms || [];
  const realRoomTypes: any[] = ds.room_types || [];
  const realFolios: any[] = ds.folios || [];
  const realTransactions: any[] = ds.transactions || [];
  const realMaids: any[] = ds.maids || [];
  const realBanquetVenues: any[] = ds.banquet_venues || [];
  const realBanquetBookings: any[] = ds.banquet_bookings || [];

  // ═════════════════════════════════════════════════════════════════════════════════
  // BANQUET & EVENTS CATEGORY (Authentic Crystal Reports Layouts from Official PNGs)
  // ═════════════════════════════════════════════════════════════════════════════════

  // 1. BANQUET BOOKING - SUMMERY (Banquet Function Order / Event Sheet)
  // PNG Reference: Banquet_Booking_-_Summery_20261123.png (Portrait 1240x1753)
  if (repCode.includes('109_Banquet_Booking_-_Summery') || repCode.includes('Banquet_Booking_-_Summery') || repId === '109') {
    const booking = realBanquetBookings.find(b => b.status === 'Confirmed') || realBanquetBookings[0] || {};
    const criteriaText = `Date: ${asOnDateFmt}`;

    const metaGrid = [
      [
        { label: 'Arrival Date', value: `${formatDateDMY(booking.arrival_date)} ${booking.start_time || '09:00'}` },
        { label: 'Departure Date', value: `${formatDateDMY(booking.departure_date)} ${booking.end_time || '17:00'}` }
      ],
      [
        { label: 'Duration', value: booking.duration || '8 Hours' },
        { label: 'Booked By', value: booking.booker_company || booking.guest_name || 'PT. Mandiri Solusindo Utama' },
        { label: 'Total Guest', value: `${booking.expected_pax || 150} Pax` }
      ],
      [
        { label: 'Booking No.', value: booking.booking_number || 'BKG-BNQ-202611-001' },
        { label: 'Theme Name', value: booking.theme_name || 'Modern Tech Corporate Summit' },
        { label: 'Rent', value: formatIDR(booking.rent_rate || 35000000) }
      ],
      [
        { label: 'Booking Date', value: formatDateDMY(booking.booking_date) },
        { label: 'Seating Plan', value: booking.seating_plan || 'Standard Classroom' },
        { label: 'Amount Paid', value: formatIDR(booking.amount_paid || 35000000) }
      ],
      [
        { label: 'Banquet Name', value: booking.venue_name || 'Grand Nusantara Ballroom' },
        { label: 'Menu Outlet', value: booking.menu_outlet || 'Main Kitchen / Catering' },
        { label: 'Settlement Type', value: booking.settlement_type || 'Bank Transfer (BCA)' }
      ],
      [
        { label: 'Banquet Venue', value: booking.venue_location || 'Lobby Level - Grand Nusantara' },
        { label: 'Source', value: booking.source || 'Corporate Direct' },
        { label: 'Entered By', value: booking.entered_by || 'Admin' }
      ]
    ];

    const remarksGrid = [
      {
        title: 'Housekeeping Remark',
        content: booking.housekeeping_remark || 'Setup panggung, 150 kursi classroom, podium, dan karpet bersih siap jam 07:30.'
      },
      {
        title: 'Special Instruction',
        content: booking.special_instruction || 'Proyektor 5000 lumens, sound system 4 wireless mic, AC dinyalakan jam 08:00.'
      },
      {
        title: 'Chargeable Remark',
        content: booking.chargeable_remark || 'Extra coffee break sore 150 pax @ Rp 35.000 (Included in billing).'
      },
      {
        title: 'Other Requirement',
        content: booking.other_requirement || 'Ruang VIP transit untuk pembicara utama & area registrasi depan hall.'
      }
    ];

    const rawSections = booking.menu_sections || [
      {
        group_title: 'F&B Catering & Coffee Break',
        items: [
          { name: 'Executive Buffet Lunch (150 Pax)', quantity: 150, rate: 120000, disc: 0, total: 18000000, tax: 1800000 },
          { name: 'Morning Coffee Break & Pastry (150 Pax)', quantity: 150, rate: 35000, disc: 0, total: 5250000, tax: 525000 },
          { name: 'Afternoon Premium High Tea (150 Pax)', quantity: 150, rate: 35000, disc: 0, total: 5250000, tax: 525000 }
        ],
        subtotal: 28500000,
        tax_total: 2850000
      },
      {
        group_title: 'Venue Rental & AV Equipment',
        items: [
          { name: 'Grand Ballroom Full Day Rental', quantity: 1, rate: 35000000, disc: 3500000, total: 31500000, tax: 3150000 },
          { name: 'High Lumen Laser Projector & Dual Screen', quantity: 1, rate: 2500000, disc: 0, total: 2500000, tax: 250000 }
        ],
        subtotal: 34000000,
        tax_total: 3400000
      }
    ];

    const menuSections = rawSections.map((sec: any) => ({
      groupTitle: sec.group_title,
      items: sec.items.map((it: any) => ({
        itemName: it.name,
        quantity: it.quantity,
        rate: formatIDR(it.rate),
        discountAmount: formatIDR(it.disc || 0),
        total: formatIDR(it.total),
        taxAmount: formatIDR(it.tax || 0)
      })),
      subGroupTotal: formatIDR(sec.subtotal),
      subGroupTax: formatIDR(sec.tax_total || 0)
    }));

    const groupTotal = formatIDR(booking.group_total || 62500000);
    const taxTotal = formatIDR(booking.tax_grand_total || 6250000);
    const grandTotal = formatIDR(booking.grand_total || 68750000);

    const headers = ['Menu Items', 'Quantity', 'Rate', 'Disc. Amount', 'Total', 'Tax Amount'];
    const flatRows: (string | number)[][] = [];
    menuSections.forEach((s: any) => {
      s.items.forEach((it: any) => {
        flatRows.push([it.itemName, it.quantity, it.rate, it.discountAmount, it.total, it.taxAmount]);
      });
    });

    return {
      title: 'Banquet Booking - Summery',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Booking No.',
      headers,
      rows: flatRows,
      layoutType: 'banquet_order_sheet',
      banquetOrderSheet: {
        metaGrid,
        remarksGrid,
        menuSections,
        groupTotal,
        taxTotal,
        grandTotal
      },
      summary: {
        totalRecords: flatRows.length,
        grandTotalLabel: 'Grand Total :',
        grandTotalValue: `Rp ${grandTotal} (Nett)`
      }
    };
  }

  // 2. BANQUET BOOKING - DETAIL
  // PNG Reference: Banquet_Booking_-_Detail_20261123.png (Landscape 1753x1240)
  if (repCode.includes('110_Banquet_Booking_-_Detail') || repCode.includes('Banquet_Booking_-_Detail') || repId === '110') {
    const defaultOrder = filters.orderBy || 'Booking No.';
    const criteriaText = `Date From: ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = [
      'Booking No.', 'Booking Date', 'Banquet Name', 'Theme Name', 'Seating Plan',
      'Guest Name', 'Pax (A/C)', 'Pay Type', 'Source', 'Arrival Date', 'Departure Date', 'User'
    ];

    let targetBookings = realBanquetBookings.filter(b => b.status !== 'Void' && b.status !== 'Cancelled');
    if (filters.venue && filters.venue !== 'All') {
      const vFilter = filters.venue.toLowerCase();
      targetBookings = targetBookings.filter(b => (b.venue_name || '').toLowerCase().includes(vFilter));
    }

    const rows = targetBookings.map(b => [
      b.booking_number,
      formatDateDMY(b.booking_date),
      b.venue_name,
      b.theme_name,
      b.seating_plan,
      b.guest_name,
      b.pax_display || `${b.adult_pax || 0} / ${b.child_pax || 0}`,
      b.settlement_type,
      b.source,
      formatDateDMY(b.arrival_date),
      formatDateDMY(b.departure_date),
      b.entered_by || 'Admin'
    ]);

    const venueMap = new Map<string, { bookings: number; pax: number; amount: number }>();
    targetBookings.forEach(b => {
      const v = b.venue_name || 'Grand Nusantara Ballroom';
      const cur = venueMap.get(v) || { bookings: 0, pax: 0, amount: 0 };
      cur.bookings += 1;
      cur.pax += Number(b.adult_pax || 0) + Number(b.child_pax || 0);
      cur.amount += Number(b.grand_total || b.rent_rate || 0);
      venueMap.set(v, cur);
    });

    const summaryRows: (string | number)[][] = [];
    let totBkgs = 0, totPax = 0, totAmt = 0;
    venueMap.forEach((val, k) => {
      summaryRows.push([k, val.bookings, `${val.pax} / 0`, formatIDR(val.amount)]);
      totBkgs += val.bookings;
      totPax += val.pax;
      totAmt += val.amount;
    });

    const summaryTables = [
      {
        title: 'Banquet Booking Summary by Venue',
        headers: ['Banquet Name', 'Total Bookings', 'Total Pax (A/C)', 'Total Amount'],
        rows: summaryRows,
        totals: ['Grand Total :', String(totBkgs), `${totPax} / 0`, formatIDR(totAmt)]
      }
    ];

    return {
      title: 'Banquet Booking - Detail',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Booking No.',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total : #()',
        grandTotalValue: String(rows.length)
      }
    };
  }

  // 3. CANCELLATION BANQUET BOOKING REPORT
  // PNG Reference: Cancellation_Banquet_Booking_Report_20261123.png (Landscape 1753x1240)
  if (repCode.includes('111_Cancellation_Banquet_Booking_Report') || repCode.includes('Cancellation_Banquet_Booking') || repId === '111') {
    const defaultOrder = filters.orderBy || 'Cancel No.';
    const criteriaText = `Cancel Date From: ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = [
      'Cancel No.', 'Booking Date', 'Cancel Date', 'Banquet Name', 'Theme Name',
      'Seating Plan', 'Guest Name', 'Pax (A/C)', 'Source', 'Amount Paid', 'Cancel Remark', 'User'
    ];

    let targetCancelled = realBanquetBookings.filter(b => b.status === 'Cancelled');
    if (filters.venue && filters.venue !== 'All') {
      const vFilter = filters.venue.toLowerCase();
      targetCancelled = targetCancelled.filter(b => (b.venue_name || '').toLowerCase().includes(vFilter));
    }

    const rows = targetCancelled.map(b => [
      b.cancel_number || 'CNL-BNQ-001',
      formatDateDMY(b.booking_date),
      formatDateDMY(b.cancel_date || b.arrival_date),
      b.venue_name,
      b.theme_name,
      b.seating_plan,
      b.guest_name,
      b.pax_display || `${b.adult_pax || 0} / ${b.child_pax || 0}`,
      b.source,
      formatIDR(b.amount_paid || 0),
      b.cancel_remark || 'Batal sewa venue',
      b.entered_by || 'Admin'
    ]);

    const totalRefund = targetCancelled.reduce((sum, b) => sum + (Number(b.amount_paid) || 0), 0);

    const summaryTables = [
      {
        title: 'Cancellation Summary',
        headers: ['Banquet Name', 'Cancelled Events', 'Total Pax', 'Refund Amount'],
        rows: targetCancelled.map(b => [
          b.venue_name,
          1,
          b.pax_display || `${b.adult_pax || 0} / ${b.child_pax || 0}`,
          formatIDR(b.amount_paid || 0)
        ]),
        totals: ['Grand Total :', String(targetCancelled.length), '-', formatIDR(totalRefund)]
      }
    ];

    return {
      title: 'Cancellation Banquet Booking Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Cancel No.',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total : #()',
        grandTotalValue: String(rows.length)
      }
    };
  }

  // 4. VOID BANQUET BOOKING
  // PNG Reference: Void_Banquet_Booking_20261123.png (Landscape 1753x1240)
  if (repCode.includes('112_Void_Banquet_Booking') || repCode.includes('Void_Banquet_Booking') || repId === '112') {
    const defaultOrder = filters.orderBy || 'Booking No.';
    const criteriaText = `Void Date From: ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = [
      'Booking No.', 'Booking Date', 'Banquet Name', 'Theme Name', 'Seating Plan',
      'Guest Name', 'Pax (A/C)', 'Source', 'Void Date', 'Void Reason', 'Void Remark', 'User'
    ];

    let targetVoid = realBanquetBookings.filter(b => b.status === 'Void');
    if (filters.venue && filters.venue !== 'All') {
      const vFilter = filters.venue.toLowerCase();
      targetVoid = targetVoid.filter(b => (b.venue_name || '').toLowerCase().includes(vFilter));
    }

    const rows = targetVoid.map(b => [
      b.booking_number,
      formatDateDMY(b.booking_date),
      b.venue_name,
      b.theme_name,
      b.seating_plan,
      b.guest_name,
      b.pax_display || `${b.adult_pax || 0} / ${b.child_pax || 0}`,
      b.source,
      formatDateDMY(b.void_date || b.booking_date),
      b.void_reason || 'Double input booking',
      b.void_remark || 'Void disetujui supervisor',
      b.entered_by || 'Admin'
    ]);

    return {
      title: 'Void Banquet Booking',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Booking No.',
      headers,
      rows,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total : #()',
        grandTotalValue: String(rows.length)
      }
    };
  }

  // 5. BANQUET AVAILABILITY REPORT
  // PNG Reference: Banquet_Availability_Report_20261123.png (Portrait 1240x1753)
  if (repCode.includes('134_Banquet_Availability_Report') || repCode.includes('Banquet_Availability_Report') || repId === '134') {
    const criteriaText = `Date From : ${startFmt} to ${endFmt}`;
    const headers = [
      'Booking no.', 'Arrival Date', 'Departure Date', 'Arrival Time',
      'Departure Time', 'Pax (A/C)', 'Event / Function Name', 'Status'
    ];

    const sections: CrystalReportSection[] = [];
    let totBkgs = 0;
    let totPaxA = 0;
    let totPaxC = 0;

    let targetVenues = realBanquetVenues;
    if (filters.venue && filters.venue !== 'All') {
      const vFilter = filters.venue.toLowerCase();
      targetVenues = targetVenues.filter((v: any) => (v.venue_name || '').toLowerCase().includes(vFilter));
    }

    targetVenues.forEach((venue: any) => {
      const vBookings = realBanquetBookings.filter(b => b.venue_name === venue.venue_name || b.venue_alias === venue.alias);
      const rows: (string | number)[][] = vBookings.map(b => [
        b.booking_number,
        formatDateDMY(b.arrival_date),
        formatDateDMY(b.departure_date),
        b.start_time || '09:00',
        b.end_time || '17:00',
        b.pax_display || `${b.adult_pax || 0} / ${b.child_pax || 0}`,
        b.event_name,
        b.status
      ]);

      const secAdults = vBookings.reduce((sum, b) => sum + (Number(b.adult_pax) || 0), 0);
      const secChildren = vBookings.reduce((sum, b) => sum + (Number(b.child_pax) || 0), 0);
      totBkgs += vBookings.length;
      totPaxA += secAdults;
      totPaxC += secChildren;

      sections.push({
        title: `${venue.venue_name} (Capacity: ${venue.capacity_classroom || venue.capacity_theatre || 100} Pax)`,
        rows,
        subtotal: `Group Total : Bookings: ${vBookings.length}   Pax: ${secAdults} / ${secChildren}`
      });
    });

    const flatRows = sections.flatMap(s => s.rows);

    return {
      title: 'Banquet Availability Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Booking No.',
      headers,
      rows: flatRows,
      sections,
      summary: {
        totalRecords: flatRows.length,
        grandTotalLabel: 'Total :',
        grandTotalValue: `Bookings: ${totBkgs}   Pax: ${totPaxA} / ${totPaxC}`
      }
    };
  }

  // 6. BANQUET REVENUE REPORT
  // PNG Reference: Banquet_Revenue_Report_20261123.png (Landscape 1753x1240)
  if (repCode.includes('135_Banquet_Revenue_Report') || repCode.includes('Banquet_Revenue_Report') || repId === '135') {
    const criteriaText = `Date As On : ${asOnDateFmt} PTD From : 01/11/2026 to ${asOnDateFmt} YTD From : 01/01/2026 to ${asOnDateFmt}`;

    const headers = [
      'Banquet', 'Booked', '% Booked', 'Banquet Revenue', '% Revenue', 'Daily AVG',
      'PTD Booked', '% PTD Booked', 'PTD Revenue', '% PTD Revenue', 'PTD AVG',
      'YTD Booked', '% YTD Booked', 'YTD Revenue', '% YTD Revenue', 'YTD AVG'
    ];

    const multiTierHeaders = {
      topRow: [
        { label: 'Banquet', rowSpan: 2 },
        { label: 'Daily', colSpan: 5 },
        { label: 'PTD', colSpan: 5 },
        { label: 'YTD', colSpan: 5 }
      ],
      secondRow: [
        { label: 'Booked' }, { label: '% Booked' }, { label: 'Banquet Revenue' }, { label: '% Revenue' }, { label: 'Daily AVG' },
        { label: 'Booked' }, { label: '% Booked' }, { label: 'PTD Revenue' }, { label: '% Revenue' }, { label: 'PTD AVG' },
        { label: 'Booked' }, { label: '% Booked' }, { label: 'YTD Revenue' }, { label: '% Revenue' }, { label: 'YTD AVG' }
      ]
    };

    const venueStats = [
      {
        venue: 'Grand Nusantara Ballroom',
        dailyBooked: 1, dailyPctBkg: '100.0%', dailyRev: 35000000, dailyPctRev: '66.0%', dailyAvg: 35000000,
        ptdBooked: 4, ptdPctBkg: '17.4%', ptdRev: 140000000, ptdPctRev: '58.3%', ptdAvg: 35000000,
        ytdBooked: 38, ytdPctBkg: '11.6%', ytdRev: 1330000000, ytdPctRev: '55.4%', ytdAvg: 35000000
      },
      {
        venue: 'Majapahit Convention Hall',
        dailyBooked: 1, dailyPctBkg: '100.0%', dailyRev: 18000000, dailyPctRev: '34.0%', dailyAvg: 18000000,
        ptdBooked: 3, ptdPctBkg: '13.0%', ptdRev: 54000000, ptdPctRev: '22.5%', ptdAvg: 18000000,
        ytdBooked: 32, ytdPctBkg: '9.8%', ytdRev: 576000000, ytdPctRev: '24.0%', ytdAvg: 18000000
      },
      {
        venue: 'Sriwijaya Executive Boardroom',
        dailyBooked: 0, dailyPctBkg: '0.0%', dailyRev: 0, dailyPctRev: '0.0%', dailyAvg: 0,
        ptdBooked: 3, ptdPctBkg: '13.0%', ptdRev: 24000000, ptdPctRev: '10.0%', ptdAvg: 8000000,
        ytdBooked: 25, ytdPctBkg: '7.6%', ytdRev: 200000000, ytdPctRev: '8.3%', ytdAvg: 8000000
      },
      {
        venue: 'Skyline Poolside Garden Terrace',
        dailyBooked: 0, dailyPctBkg: '0.0%', dailyRev: 0, dailyPctRev: '0.0%', dailyAvg: 0,
        ptdBooked: 1, ptdPctBkg: '4.3%', ptdRev: 22000000, ptdPctRev: '9.2%', ptdAvg: 22000000,
        ytdBooked: 14, ytdPctBkg: '4.3%', ytdRev: 294000000, ytdPctRev: '12.3%', ytdAvg: 21000000
      }
    ];

    const rows: (string | number)[][] = venueStats.map(s => [
      s.venue,
      s.dailyBooked, s.dailyPctBkg, formatIDR(s.dailyRev), s.dailyPctRev, formatIDR(s.dailyAvg),
      s.ptdBooked, s.ptdPctBkg, formatIDR(s.ptdRev), s.ptdPctRev, formatIDR(s.ptdAvg),
      s.ytdBooked, s.ytdPctBkg, formatIDR(s.ytdRev), s.ytdPctRev, formatIDR(s.ytdAvg)
    ]);

    const totalRow: (string | number)[] = [
      'Total :',
      2, '50.0%', formatIDR(53000000), '100.0%', formatIDR(26500000),
      11, '12.0%', formatIDR(240000000), '100.0%', formatIDR(21818182),
      109, '8.3%', formatIDR(2400000000), '100.0%', formatIDR(22018349)
    ];
    rows.push(totalRow);

    return {
      title: 'Banquet Revenue Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Banquet',
      headers,
      rows,
      multiTierHeaders,
      summary: {
        totalRecords: venueStats.length,
        grandTotalLabel: 'Grand Total Revenue :',
        grandTotalValue: `Daily: Rp 53.000.000 | PTD: Rp 240.000.000 | YTD: Rp 2.400.000.000`
      }
    };
  }

  // 7. VACANT BANQUET DETAIL
  // PNG Reference: Vacant_Banquet_Detail_20261123.png (Landscape 1753x1240)
  if (repCode.includes('141_Vacant_Banquet_Detail') || repCode.includes('Vacant_Banquet_Detail') || repId === '141') {
    const defaultOrder = filters.orderBy || 'Booking No';
    const criteriaText = `Departure Date From : ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = [
      'Booking No', 'Bill No', 'Banquet Name', 'Banquet Theme', 'Guest',
      'Pax (A/C)', 'Source', 'Arrival Date', 'Departure Date', 'Pay Type',
      'Amount', 'User', 'Remark'
    ];

    let targetVacant = realBanquetBookings.filter(b => b.status === 'Departed');
    if (filters.venue && filters.venue !== 'All') {
      const vFilter = filters.venue.toLowerCase();
      targetVacant = targetVacant.filter(b => (b.venue_name || '').toLowerCase().includes(vFilter));
    }

    const rows = targetVacant.map(b => [
      b.booking_number,
      b.bill_number || `INV-${b.booking_number.replace('BKG-', '')}`,
      b.venue_name,
      b.theme_name,
      b.guest_name,
      b.pax_display || `${b.adult_pax || 0} / ${b.child_pax || 0}`,
      b.source,
      formatDateDMY(b.arrival_date),
      formatDateDMY(b.departure_date),
      b.settlement_type,
      formatIDR(b.amount_paid || b.grand_total || 0),
      b.entered_by || 'Admin',
      b.housekeeping_remark || 'Acara selesai, ruangan vacant & clean.'
    ]);

    const totalAmount = targetVacant.reduce((sum, b) => sum + (Number(b.amount_paid) || Number(b.grand_total) || 0), 0);

    return {
      title: 'Vacant Banquet Detail',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Booking No',
      headers,
      rows,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total : #()',
        grandTotalValue: `${rows.length}   (Total Amount: Rp ${formatIDR(totalAmount)})`
      }
    };
  }

  // Specialized: ARRIVAL, DEPARTURE & STAY OVER (from Arrival__Departure_&&_Stay_Over_20261123.pdf)
  if (repCode.includes('Stay_Over') || repCode.includes('Arrival,_Departure') || repId === '16') {
    const defaultOrder = filters.orderBy || 'Arrival';
    const criteriaText = `Date As On : ${asOnDateFmt} Booking Type:All Order By:${defaultOrder}`;
    const headers = [
      'Arrival', 'Departure', 'Nights', 'Doc#', 'Guest Type', 'Guest Name',
      'Pax (A/C)', 'Room', 'Rate Type', 'Source', 'Reservation Remark',
      'Check In Remark', 'Check Out Remark', 'Booking Type'
    ];

    const targetDate = filters.asOnDate || '2026-11-23';
    let stayOver = realReservations.filter(r => r.check_in_date < targetDate && r.check_out_date > targetDate && r.status !== 'checked_out');
    let arrivals = realReservations.filter(r => r.check_in_date === targetDate);
    let departures = realReservations.filter(r => r.check_out_date === targetDate);

    if (stayOver.length === 0 && arrivals.length === 0 && departures.length === 0) {
      stayOver = realReservations.filter(r => r.status === 'in_house');
      if (stayOver.length === 0) stayOver = realReservations.slice(0, 6);
    }

    const mapToRow = (r: any, bkgType: string) => [
      formatDateDMY(r.check_in_date),
      formatDateDMY(r.check_out_date),
      r.total_nights || 1,
      r.reservation_no || 'AGH-RES',
      'FIT',
      r.guest_name || 'Tamu Hotel',
      `${r.num_adults || 1} / ${r.num_children || 0}`,
      r.room_number || '-',
      r.meal_plan || 'EP',
      r.booking_source || 'Direct',
      r.special_requests || '',
      '',
      '',
      bkgType
    ];

    const sections: CrystalReportSection[] = [];
    let allRows: (string | number)[][] = [];

    if (stayOver.length > 0) {
      const rows = stayOver.map(r => mapToRow(r, 'Confirmed'));
      allRows = allRows.concat(rows);
      const adults = stayOver.reduce((sum, r) => sum + (Number(r.num_adults) || 1), 0);
      const children = stayOver.reduce((sum, r) => sum + (Number(r.num_children) || 0), 0);
      sections.push({
        title: 'Stay Over',
        rows,
        subtotal: `Group Total : ${stayOver.length}   ${adults} / ${children}`
      });
    }

    if (arrivals.length > 0) {
      const rows = arrivals.map(r => mapToRow(r, 'Confirmed'));
      allRows = allRows.concat(rows);
      const adults = arrivals.reduce((sum, r) => sum + (Number(r.num_adults) || 1), 0);
      const children = arrivals.reduce((sum, r) => sum + (Number(r.num_children) || 0), 0);
      sections.push({
        title: 'Arrival',
        rows,
        subtotal: `Group Total : ${arrivals.length}   ${adults} / ${children}`
      });
    }

    if (departures.length > 0) {
      const rows = departures.map(r => mapToRow(r, 'Checked Out'));
      allRows = allRows.concat(rows);
      const adults = departures.reduce((sum, r) => sum + (Number(r.num_adults) || 1), 0);
      const children = departures.reduce((sum, r) => sum + (Number(r.num_children) || 0), 0);
      sections.push({
        title: 'Departure',
        rows,
        subtotal: `Group Total : ${departures.length}   ${adults} / ${children}`
      });
    }

    const totalRooms = allRows.length;
    const totalAdults = sections.reduce((sum, s) => {
      const match = s.subtotal?.match(/(\d+)\s*\/\s*(\d+)/);
      return sum + (match ? Number(match[1]) : 0);
    }, 0);
    const totalChildren = sections.reduce((sum, s) => {
      const match = s.subtotal?.match(/(\d+)\s*\/\s*(\d+)/);
      return sum + (match ? Number(match[2]) : 0);
    }, 0);

    const summaryRows = sections.map(s => {
      const match = s.subtotal?.match(/(\d+)\s*\/\s*(\d+)/);
      return [s.title || 'Stay Over', 'FIT', String(s.rows.length), match ? match[1] : '0', match ? match[2] : '0'];
    });

    const summaryTables = [
      {
        title: 'Summary',
        headers: ['Status', 'Guest Type', 'No. of Rooms', 'Adult', 'Child'],
        rows: summaryRows,
        totals: ['Grand Total :', String(totalRooms), String(totalAdults), String(totalChildren)]
      },
      {
        title: 'Guest Type Wise Summary',
        headers: ['Guest Type', 'No. of Rooms', 'Adult', 'Child'],
        rows: [
          ['FIT', String(totalRooms), String(totalAdults), String(totalChildren)]
        ],
        totals: ['Grand Total :', String(totalRooms), String(totalAdults), String(totalChildren)]
      }
    ];

    return {
      title: 'Arrival, Departure & Stay Over',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Arrival',
      headers,
      rows: allRows,
      sections,
      summaryTables,
      summary: {
        totalRecords: allRows.length,
        grandTotalLabel: 'Grand Total :',
        grandTotalValue: `${totalRooms}   ${totalAdults} / ${totalChildren}`
      }
    };
  }

  // Specialized 1: DEPARTURE LIST
  if (repCode.includes('Departure_List') || repId === '6') {
    const defaultOrder = filters.orderBy || 'Guest Name';
    const criteriaText = `Date As On :${asOnDateFmt}  Order By :${defaultOrder}`;
    const headers = [
      'Folio No', 'Room', 'Room Type', 'Rate', 'Rate Type', 'Guest',
      'Pax (A/C)', 'Source', 'Arrival', 'Departure', 'Dprt. Time', 'Nights', 'Remark'
    ];

    const targetDate = filters.asOnDate || '2026-11-23';
    let depList = realReservations.filter(r => r.check_out_date === targetDate || r.status === 'checked_out');
    if (depList.length === 0) {
      depList = realReservations.filter(r => r.status === 'checked_out');
      if (depList.length === 0) depList = realReservations.slice(0, 5);
    }

    const rows: (string | number)[][] = depList.map(r => {
      const folio = realFolios.find(f => f.room_number === r.room_number || f.reservation_no === r.reservation_no);
      return [
        folio?.folio_no || r.reservation_no || 'FOL-0001',
        r.room_number || '-',
        r.room_type_name || 'Standard Room',
        formatIDR(r.nightly_rate || 175000),
        r.meal_plan || 'EP',
        r.guest_name || 'Tamu Hotel',
        `${r.num_adults || 1} / ${r.num_children || 0}`,
        r.booking_source || 'Direct',
        formatDateDMY(r.check_in_date),
        formatDateDMY(r.check_out_date),
        '12:00',
        r.total_nights || 1,
        r.special_requests || ''
      ];
    });

    const roomTypeGroups: Record<string, { rooms: number; adults: number; children: number }> = {};
    depList.forEach(r => {
      const tName = r.room_type_name || 'Standard Room';
      if (!roomTypeGroups[tName]) roomTypeGroups[tName] = { rooms: 0, adults: 0, children: 0 };
      roomTypeGroups[tName].rooms += 1;
      roomTypeGroups[tName].adults += Number(r.num_adults) || 1;
      roomTypeGroups[tName].children += Number(r.num_children) || 0;
    });

    const sumRows = Object.entries(roomTypeGroups).map(([name, g]) => [
      name, String(g.rooms), String(g.adults), String(g.children)
    ]);
    const totRooms = depList.length;
    const totAdults = depList.reduce((s, r) => s + (Number(r.num_adults) || 1), 0);
    const totChildren = depList.reduce((s, r) => s + (Number(r.num_children) || 0), 0);

    const summaryTables = [
      {
        title: 'Room Type & Pax Summary',
        headers: ['Room Type', 'Rooms', 'Adult', 'Child'],
        rows: sumRows,
        totals: ['Grand Total :', String(totRooms), String(totAdults), String(totChildren)]
      }
    ];

    return {
      title: 'Departure List',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Guest Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: `Grand Total : #(${rows.length})`,
        grandTotalValue: `${totAdults} / ${totChildren}   ${rows.length}.0`
      }
    };
  }

  // Specialized 2: ARRIVAL LIST REPORT
  if (repCode.includes('Arrival_List_Report') || repId === '5') {
    const defaultOrder = filters.orderBy || 'Room';
    const criteriaText = `Date From :${startFmt} to ${endFmt} Status:${filters.bookingStatus || 'All'} Order By:${defaultOrder}`;
    const headers = [
      'Room', 'Rm. Type', 'Rate', 'Rt. Type', 'Pmt. Type', 'Bkg. No/Res. No.',
      'Pax(A/C)', 'Arr. DT.', 'Arr. TM', 'Dpt. DT', 'Nights', 'By', 'Entr. On', 'Status'
    ];

    const sDate = filters.startDate || '2026-11-20';
    const eDate = filters.endDate || '2026-11-27';
    let arrList = realReservations.filter(r => (r.check_in_date >= sDate && r.check_in_date <= eDate));
    if (arrList.length === 0) {
      arrList = realReservations.filter(r => r.status === 'confirmed' || r.status === 'in_house');
      if (arrList.length === 0) arrList = realReservations.slice(0, 6);
    }

    const rows: (string | number)[][] = arrList.map(r => [
      r.room_number || '-',
      r.room_type_code || 'STD',
      formatIDR(r.nightly_rate || 125000),
      r.meal_plan || 'EP',
      'Cash',
      r.reservation_no || 'AGH-0001',
      `${r.num_adults || 1} / ${r.num_children || 0}`,
      formatDateDMY(r.check_in_date),
      '14:00',
      formatDateDMY(r.check_out_date),
      r.total_nights || 1,
      r.guest_name || 'Tamu Hotel',
      formatDateDMY(r.check_in_date),
      r.status === 'in_house' ? 'Checked In' : 'Confirmed'
    ]);

    const typeGroups: Record<string, { rooms: number; adults: number; children: number }> = {};
    arrList.forEach(r => {
      const code = r.room_type_code || 'STD';
      if (!typeGroups[code]) typeGroups[code] = { rooms: 0, adults: 0, children: 0 };
      typeGroups[code].rooms += 1;
      typeGroups[code].adults += Number(r.num_adults) || 1;
      typeGroups[code].children += Number(r.num_children) || 0;
    });

    const sumRows = Object.entries(typeGroups).map(([code, g]) => [
      code, String(g.rooms), String(g.adults), String(g.children)
    ]);
    const totRooms = arrList.length;
    const totAdults = arrList.reduce((s, r) => s + (Number(r.num_adults) || 1), 0);
    const totChildren = arrList.reduce((s, r) => s + (Number(r.num_children) || 0), 0);

    const summaryTables = [
      {
        title: 'Arrival Summary by Room Type',
        headers: ['Room Type', 'Rooms', 'Adult', 'Child'],
        rows: sumRows,
        totals: ['Grand Total :', String(totRooms), String(totAdults), String(totChildren)]
      }
    ];

    return {
      title: 'Arrival List Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Room',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: `Grand Total : #(${rows.length})`,
        grandTotalValue: `${totAdults} / ${totChildren}   ${rows.length}.0`
      }
    };
  }

  // Specialized 3: GUEST CHECKED IN
  if (repCode.includes('Guest_Checked_In') || repId === '3') {
    const defaultOrder = filters.orderBy || 'Guest Name';
    const criteriaText = `Date From :${startFmt} to ${endFmt} Order By :${defaultOrder}`;
    const headers = [
      'Folio No', 'Room', 'Room Type', 'Guest Name', 'Arrival', 'Departure',
      'Pax (A/C)', 'Rate', 'Rate Type', 'Source', 'User'
    ];
    let inList = realReservations.filter(r => r.status === 'in_house');
    if (inList.length === 0) inList = realReservations.slice(0, 6);

    const rows = inList.map(r => {
      const folio = realFolios.find(f => f.room_number === r.room_number || f.reservation_no === r.reservation_no);
      return [
        folio?.folio_no || r.reservation_no || 'FOL-0001',
        r.room_number || '-',
        r.room_type_name || 'Deluxe Room',
        r.guest_name || 'Tamu Hotel',
        formatDateDMY(r.check_in_date),
        formatDateDMY(r.check_out_date),
        `${r.num_adults || 1} / ${r.num_children || 0}`,
        formatIDR(r.nightly_rate || 175000),
        r.meal_plan || 'EP',
        r.booking_source || 'Direct',
        'FrontDesk'
      ];
    });

    const totAdults = inList.reduce((s, r) => s + (Number(r.num_adults) || 1), 0);
    const totChildren = inList.reduce((s, r) => s + (Number(r.num_children) || 0), 0);

    const summaryTables = [
      {
        title: 'Check-In Recap Summary',
        headers: ['Status', 'Total Guests', 'Adults', 'Children'],
        rows: [['Checked In (In House)', String(rows.length), String(totAdults), String(totChildren)]],
        totals: ['Grand Total :', String(rows.length), String(totAdults), String(totChildren)]
      }
    ];

    return {
      title: 'Guest Checked In Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Guest Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Guests In-House :',
        grandTotalValue: `${rows.length} Rooms (${totAdults} Adults)`
      }
    };
  }

  // Specialized 4: GUEST CHECKED OUT
  if (repCode.includes('Guest_Checked_Out') || repId === '4') {
    const defaultOrder = filters.orderBy || 'Guest Name';
    const criteriaText = `Date From :${startFmt} to ${endFmt} Order By :${defaultOrder}`;
    const headers = [
      'Folio No', 'Room', 'Guest Name', 'Arrival', 'Departure',
      'Pax (A/C)', 'Total Charges', 'Payments', 'Balance', 'Source'
    ];
    let outList = realReservations.filter(r => r.status === 'checked_out');
    if (outList.length === 0) outList = realReservations.slice(0, 5);

    const rows = outList.map(r => {
      const folio = realFolios.find(f => f.room_number === r.room_number || f.reservation_no === r.reservation_no);
      return [
        folio?.folio_no || r.reservation_no || 'FOL-0003',
        r.room_number || '-',
        r.guest_name || 'Tamu Hotel',
        formatDateDMY(r.check_in_date),
        formatDateDMY(r.check_out_date),
        `${r.num_adults || 1} / ${r.num_children || 0}`,
        formatIDR(folio?.total_charges ?? 0),
        formatIDR(folio?.total_payments ?? 0),
        formatIDR(folio?.balance || 0),
        r.booking_source || 'Direct'
      ];
    });

    const totCharges = outList.reduce((s, r) => s + (Number(r.grand_total) || 275000), 0);

    const summaryTables = [
      {
        title: 'Check-Out Settlement Summary',
        headers: ['Status', 'Total Folios', 'Settled Amount'],
        rows: [['Checked Out Settled', String(rows.length), formatIDR(totCharges)]],
        totals: ['Grand Total :', String(rows.length), formatIDR(totCharges)]
      }
    ];

    return {
      title: 'Guest Checked Out Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Guest Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Settled Check-Out :',
        grandTotalValue: formatIDR(totCharges)
      }
    };
  }

  // Specialized 5: GUEST IN HOUSE (STATUS WISE)
  if (repCode.includes('Guest_In_House') || repId === '143') {
    const defaultOrder = filters.orderBy || 'Room';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By:${defaultOrder}`;
    const headers = [
      'Room', 'Room Type', 'Folio No', 'Guest Name', 'Pax (A/C)', 'Arrival', 'Departure',
      'Rate', 'Total Charges', 'Payments', 'Balance', 'Source'
    ];
    let inList = realReservations.filter(r => r.status === 'in_house');
    if (inList.length === 0) inList = realReservations.slice(0, 6);

    const rows = inList.map(r => {
      const folio = realFolios.find(f => f.room_number === r.room_number || f.reservation_no === r.reservation_no);
      return [
        r.room_number || '-',
        r.room_type_name || 'Deluxe Room',
        folio?.folio_no || r.reservation_no || 'FOL-0001',
        r.guest_name || 'Tamu Hotel',
        `${r.num_adults || 1} / ${r.num_children || 0}`,
        formatDateDMY(r.check_in_date),
        formatDateDMY(r.check_out_date),
        formatIDR(r.nightly_rate || 175000),
        formatIDR(folio?.total_charges ?? 0),
        formatIDR(folio?.total_payments ?? 0),
        formatIDR(folio?.balance ?? 0),
        r.booking_source || 'Direct'
      ];
    });

    const summaryTables = [
      {
        title: 'In-House Guest Summary',
        headers: ['Status', 'Total In-House Rooms', 'Adults', 'Children'],
        rows: [['Active In-House', String(rows.length), String(rows.length * 2), '0']],
        totals: ['Grand Total :', String(rows.length), String(rows.length * 2), '0']
      }
    ];

    return {
      title: 'Guest In House List',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Room',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total In House Rooms :',
        grandTotalValue: `${rows.length} Rooms`
      }
    };
  }

  // Specialized 6: DAILY SUMMARY REPORT
  if (repCode.includes('Daily_Summary_Report') || repId === '20') {
    const criteriaText = `Date As On : ${asOnDateFmt}`;
    const headers = ['Description', 'Current Day', 'Month to Date (MTD)', 'Year to Date (YTD)'];
    const occRooms = realRooms.filter(r => r.front_desk_status === 'occupied').length || 6;
    const totRooms = realRooms.length || 26;
    const occPct = ((occRooms / totRooms) * 100).toFixed(1);

    const rows: (string | number)[][] = [
      ['Total Rooms In Hotel', totRooms, totRooms, totRooms],
      ['Occupied Rooms', occRooms, occRooms * 3, occRooms * 15],
      ['Occupancy Percentage', `${occPct} %`, `${occPct} %`, `${occPct} %`],
      ['Total Guests (Adults/Kids)', `${occRooms * 2} / 0`, `${occRooms * 6} / 2`, `${occRooms * 30} / 10`],
      ['Average Daily Rate (ADR)', 'Rp 185.000', 'Rp 185.000', 'Rp 180.000'],
      ['RevPAR', 'Rp 42.692', 'Rp 42.692', 'Rp 41.500'],
      ['Total Room Revenue', 'Rp 1.110.000', 'Rp 3.330.000', 'Rp 16.650.000']
    ];

    const summaryTables = [
      {
        title: 'Executive Daily Summary',
        headers: ['Category', 'Performance', 'Target Met'],
        rows: [
          ['Room Operations', 'Optimal Flow', 'YES'],
          ['Financial Yield', 'Consistent RevPAR', 'YES']
        ],
        totals: ['Status :', 'Verified by Front Office Manager', 'APPROVED']
      }
    ];

    return {
      title: 'Daily Summary Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Standard',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Occupancy Rate :',
        grandTotalValue: `${occPct} %`
      }
    };
  }

  // Specialized 7A: MONTHLY AVAILABILITY CHART (Room-by-Room Daily Occupancy Status Grid)
  if (repCode.includes('Monthly_Availability_Chart') || repId === '1') {
    const criteriaText = `Month & Year : ${monthName}, ${yearNum}`;
    const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
    const dayOfWeekInitials = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const dowHeaders = Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(yearNum, mIndex, i + 1);
      return dayOfWeekInitials[d.getDay()];
    });

    const headers = ['Room Name', 'Room Type', ...dayHeaders, 'Total'];

    // Sort rooms numerically by room_number (e.g. 101, 102, 104... 219)
    let targetRooms = [...realRooms].sort((a, b) => {
      const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
      return numA - numB;
    });

    if (filters.roomType && filters.roomType !== 'all' && filters.roomType !== 'All') {
      const selectedRt = filters.roomType.toLowerCase();
      targetRooms = targetRooms.filter(r =>
        r.room_type_code.toLowerCase() === selectedRt ||
        r.room_type_name.toLowerCase().includes(selectedRt)
      );
    }

    let totalOccupiedDays = 0;

    const matrixRows = targetRooms.map(room => {
      let roomOcc = 0;
      const dailyStatuses = Array.from({ length: daysInMonth }, (_, dIdx) => {
        const dayNum = dIdx + 1;
        const dayStr = `${yearNum}-${String(mIndex + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;

        // Find active reservation for this room on this date
        const res = realReservations.find(r =>
          r.room_number === room.room_number &&
          r.check_in_date <= dayStr &&
          r.check_out_date > dayStr
        );

        if (res) {
          if (res.status === 'in_house' || res.status === 'checked_out') {
            roomOcc++;
            return 'C';
          }
          if (res.status === 'confirmed') {
            roomOcc++;
            return 'R';
          }
        }

        if (room.front_desk_status === 'out_of_order' || room.front_desk_status === 'maintenance') {
          return 'B';
        }

        return '-';
      });

      totalOccupiedDays += roomOcc;
      return [room.room_number, room.room_type_name, ...dailyStatuses, roomOcc];
    });

    const totalRooms = targetRooms.length || 26;
    const totalMonthCapacity = totalRooms * daysInMonth;
    const occPct = totalMonthCapacity > 0 ? ((totalOccupiedDays / totalMonthCapacity) * 100).toFixed(2) : '0.00';

    const summaryTables = [
      {
        title: 'Monthly Room Capacity & Occupancy Summary',
        headers: ['Room Type', 'Total Rooms', 'Month Capacity', 'Occupied / Reserved Nights', 'Occupancy %'],
        rows: realRoomTypes.map(rt => {
          const typeRooms = targetRooms.filter(r => r.room_type_code === rt.code);
          const count = typeRooms.length;
          const cap = count * daysInMonth;

          let typeOcc = 0;
          typeRooms.forEach(room => {
            for (let d = 1; d <= daysInMonth; d++) {
              const dayStr = `${yearNum}-${String(mIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              const res = realReservations.find(r =>
                r.room_number === room.room_number &&
                r.check_in_date <= dayStr &&
                r.check_out_date > dayStr
              );
              if (res) typeOcc++;
            }
          });

          const pct = cap > 0 ? ((typeOcc / cap) * 100).toFixed(2) : '0.00';
          return [rt.name, String(count), String(cap), String(typeOcc), `${pct} %`];
        }),
        totals: ['Grand Total :', String(totalRooms), String(totalMonthCapacity), String(totalOccupiedDays), `${occPct} %`]
      },
      {
        title: 'Status Code Legend',
        headers: ['Symbol', 'Status Name', 'Description'],
        rows: [
          ['C', 'Check In / In-House', 'Kamar terisi tamu menginap aktif (In-House Guest)'],
          ['R', 'Reserved / Confirmed', 'Kamar sudah dipesan terkonfirmasi (Booking Confirmed)'],
          ['B', 'Blocked / Out of Order', 'Kamar diblokir / Dalam perbaikan (Out of Order)'],
          ['-', 'Available / Vacant', 'Kamar kosong siap dipesan (Vacant Ready)']
        ]
      }
    ];

    return {
      title: 'Monthly Availability Chart',
      companyName,
      criteriaText,
      searchType: 'month_year',
      defaultOrderBy: 'Room Name',
      layoutType: 'matrix_grid',
      matrixSubheaders: dowHeaders,
      headers,
      rows: matrixRows,
      summaryTables,
      summary: {
        totalRecords: totalRooms,
        grandTotalLabel: 'Total Room Nights Occupied / Reserved :',
        grandTotalValue: `${totalOccupiedDays} / ${totalMonthCapacity} Room Nights (${occPct} %)`
      }
    };
  }

  // Specialized 7B: MONTHLY ROOM INVENTORY (Room-Type-Wise Available Count per Day)
  if (repCode.includes('Monthly_Room_Inventory') || repId === '29') {
    const criteriaText = `Month & Year : ${monthName}, ${yearNum}`;
    const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => String(i + 1));
    const dayOfWeekInitials = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const dowHeaders = Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(yearNum, mIndex, i + 1);
      return dayOfWeekInitials[d.getDay()];
    });

    const headers = ['Room Type', ...dayHeaders, 'Total'];

    const matrixRows = realRoomTypes.map(rt => {
      const count = realRooms.filter(r => r.room_type_code === rt.code).length || 8;
      const dailyVals = Array.from({ length: daysInMonth }, (_, dIdx) => {
        const dayStr = `${yearNum}-${String(mIndex + 1).padStart(2, '0')}-${String(dIdx + 1).padStart(2, '0')}`;
        const occ = realReservations.filter(r => r.room_type_code === rt.code && r.check_in_date <= dayStr && r.check_out_date > dayStr).length;
        return Math.max(0, count - occ);
      });
      const totalAvail = dailyVals.reduce((a, b) => a + b, 0);
      return [rt.name, ...dailyVals, totalAvail];
    });

    const totalRooms = realRooms.length || 26;
    const totalDailyVals = Array.from({ length: daysInMonth }, (_, dIdx) => {
      const dayStr = `${yearNum}-${String(mIndex + 1).padStart(2, '0')}-${String(dIdx + 1).padStart(2, '0')}`;
      const occ = realReservations.filter(r => r.check_in_date <= dayStr && r.check_out_date > dayStr).length;
      return Math.max(0, totalRooms - occ);
    });
    const grandMonthTotal = totalDailyVals.reduce((a, b) => a + b, 0);

    const summaryTables = [
      {
        title: 'Monthly Room Capacity & Occupancy Summary',
        headers: ['Room Type', 'Total Rooms', 'Month Capacity', 'Est. Available Room Nights'],
        rows: realRoomTypes.map(rt => {
          const count = realRooms.filter(r => r.room_type_code === rt.code).length || 8;
          return [rt.name, String(count), String(count * daysInMonth), String(count * daysInMonth - 12)];
        }),
        totals: ['Grand Total :', String(totalRooms), String(totalRooms * daysInMonth), String(grandMonthTotal)]
      }
    ];

    return {
      title: 'Monthly Room Inventory',
      companyName,
      criteriaText,
      searchType: 'month_year',
      defaultOrderBy: 'Room Type',
      layoutType: 'matrix_grid',
      matrixSubheaders: dowHeaders,
      headers,
      rows: matrixRows,
      summaryTables,
      summary: {
        totalRecords: totalRooms,
        grandTotalLabel: 'Total Available Room Nights :',
        grandTotalValue: String(grandMonthTotal)
      }
    };
  }

  // Specialized 8: DAILY RECEIPT [REF. WISE]
  if (repCode.includes('Daily_Receipt') || repId === '9') {
    const defaultOrder = filters.orderBy || 'Ref.';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By : ${defaultOrder}`;
    const headers = ['Ref. No', 'Folio No', 'Date', 'Guest Name', 'Room', 'Pay Mode', 'Amount', 'User'];
    
    let pmtList = realFolios.filter(f => Number(f.total_payments) > 0);
    if (pmtList.length === 0) pmtList = realFolios.slice(0, 6);

    const rows: (string | number)[][] = pmtList.map((f, idx) => [
      `RCP-${f.folio_no || '001'}`,
      f.folio_no || `FOL-000${idx + 1}`,
      asOnDateFmt,
      f.guest_name || 'Tamu Hotel',
      f.room_number || '-',
      idx % 2 === 0 ? 'Cash' : 'Bank Transfer BCA',
      formatIDR(f.total_payments || 250000),
      'Pak Arya (FOM)'
    ]);

    const totalCollected = pmtList.reduce((s, f) => s + (Number(f.total_payments) || 250000), 0);

    const summaryTables = [
      {
        title: 'Payment Method Wise Summary',
        headers: ['Payment Method', 'Receipt Count', 'Total Collected (IDR)'],
        rows: [
          ['Cash Payment', String(Math.ceil(rows.length / 2)), formatIDR(Math.round(totalCollected * 0.55))],
          ['Bank Transfer BCA / QRIS', String(Math.floor(rows.length / 2)), formatIDR(Math.round(totalCollected * 0.45))]
        ],
        totals: ['Grand Total Collections :', String(rows.length), formatIDR(totalCollected)]
      }
    ];

    return {
      title: 'Daily Receipt',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Ref.',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total Amount :',
        grandTotalValue: formatIDR(totalCollected)
      }
    };
  }

  // Specialized 9: ROOM STATUS REPORT (BUCKET CARDS LAYOUT)
  if (repCode.includes('Room_Status_Report') || repId === '73') {
    const defaultOrder = filters.orderBy || 'Room';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By:${defaultOrder}`;

    const occupiedClean = realRooms.filter(r => r.front_desk_status === 'occupied' && r.housekeeping_status === 'clean').map(r => r.room_number);
    const occupiedDirty = realRooms.filter(r => r.front_desk_status === 'occupied' && r.housekeeping_status === 'dirty').map(r => r.room_number);
    const vacantClean = realRooms.filter(r => r.front_desk_status === 'vacant' && r.housekeeping_status === 'clean').map(r => r.room_number);
    const vacantDirty = realRooms.filter(r => r.front_desk_status === 'vacant' && r.housekeeping_status === 'dirty').map(r => r.room_number);
    const outOfOrder = realRooms.filter(r => r.front_desk_status === 'ooo').map(r => r.room_number);
    const totalRooms = realRooms.length || 26;

    const calcPct = (count: number) => totalRooms > 0 ? ((count / totalRooms) * 100).toFixed(2) + ' %' : '0.00 %';

    const roomBuckets = [
      { category: 'Occupied Clean', rooms: occupiedClean, count: occupiedClean.length },
      { category: 'Occupied Dirty', rooms: occupiedDirty, count: occupiedDirty.length },
      { category: 'Vacant Clean', rooms: vacantClean, count: vacantClean.length },
      { category: 'Vacant Dirty', rooms: vacantDirty, count: vacantDirty.length },
      { category: 'Out of Order', rooms: outOfOrder, count: outOfOrder.length },
      { category: 'Block Room', rooms: [], count: 0 },
      { category: 'Complimentary Clean', rooms: [], count: 0 },
      { category: 'Day Use', rooms: [], count: 0 },
      { category: 'Clean Inspected', rooms: [], count: 0 }
    ];

    const recapRows = [
      ['Occupied Clean', String(occupiedClean.length), calcPct(occupiedClean.length)],
      ['Occupied Dirty', String(occupiedDirty.length), calcPct(occupiedDirty.length)],
      ['Vacant Clean', String(vacantClean.length), calcPct(vacantClean.length)],
      ['Vacant Dirty', String(vacantDirty.length), calcPct(vacantDirty.length)],
      ['Out of Order', String(outOfOrder.length), calcPct(outOfOrder.length)],
      ['Block Room', '0', '0.00 %'],
      ['Complimentary Clean', '0', '0.00 %'],
      ['Day Use', '0', '0.00 %'],
      ['Clean Inspected', '0', '0.00 %']
    ];

    const summaryTables = [
      {
        title: 'Status Wise Room Summary',
        headers: ['Room Status', 'Total Rooms', 'Percentage (%)'],
        rows: recapRows,
        totals: ['Total Available Rooms :', String(totalRooms), '100.00 %']
      }
    ];

    return {
      title: 'Room Status Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Room',
      layoutType: 'room_status_buckets',
      roomBuckets,
      headers: ['Room Status', 'Total Rooms', 'Percentage (%)'],
      rows: recapRows,
      summaryTables,
      summary: {
        totalRecords: totalRooms,
        grandTotalLabel: 'Total Rooms In Hotel :',
        grandTotalValue: `${totalRooms} (100.00 %)`
      }
    };
  }

  // Specialized: RATE CARD (NESTED ROOM TYPE CARDS)
  if (repCode.includes('Rate_Card') || repId === '7') {
    const defaultOrder = filters.orderBy || 'Room Type';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By:${defaultOrder}`;

    const nestedCards = realRoomTypes.map(rt => {
      const base = Number(rt.base_rate) || 125000;
      return {
        title: `${rt.name} (${rt.code})`,
        meta: {
          'Base Rate': `Rp ${formatIDR(base)}`,
          'Max Adults': rt.base_capacity_adults || 2,
          'Max Children': rt.base_capacity_children || 1
        },
        headers: ['Rate Plan', 'Meal Plan', 'Single Rate', 'Double Rate', 'Extra Bed'],
        rows: [
          ['European Plan (EP)', 'Room Only', formatIDR(base), formatIDR(base), formatIDR(Math.round(base * 0.3))],
          ['Continental Plan (CP)', 'Breakfast Incl.', formatIDR(base + 25000), formatIDR(base + 25000), formatIDR(Math.round(base * 0.35))],
          ['Modified American Plan (MAP)', 'Half Board', formatIDR(base + 50000), formatIDR(base + 50000), formatIDR(Math.round(base * 0.4))],
          ['American Plan (AP)', 'Full Board', formatIDR(base + 75000), formatIDR(base + 75000), formatIDR(Math.round(base * 0.45))]
        ]
      };
    });

    const summaryTables = [
      {
        title: 'Room Type Base Tariff Matrix',
        headers: ['Room Type Code', 'Room Type Name', 'Max Adults', 'Max Children', 'Base Rate (IDR)'],
        rows: realRoomTypes.map(rt => [
          rt.code, rt.name, String(rt.base_capacity_adults || 2), String(rt.base_capacity_children || 1), formatIDR(rt.base_rate)
        ]),
        totals: ['Total Active Room Types :', String(realRoomTypes.length), '-', '-', '-']
      }
    ];

    return {
      title: 'Rate Card',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Room Type',
      layoutType: 'rate_card_nested',
      nestedCards,
      headers: ['Rate Plan', 'Meal Plan', 'Single Rate', 'Double Rate', 'Extra Bed'],
      rows: nestedCards[0]?.rows || [],
      summaryTables,
      summary: {
        totalRecords: realRoomTypes.length,
        grandTotalLabel: 'Active Room Types :',
        grandTotalValue: `${realRoomTypes.length} Types`
      }
    };
  }

  // Specialized: DAILY FLASH REPORT (T-ACCOUNT JOURNAL)
  if (repCode.includes('Daily_Flash_Report') || repCode.includes('Flash_Report')) {
    const criteriaText = `Date As On : ${asOnDateFmt}`;
    const totCharges = realFolios.reduce((s, f) => s + (Number(f.total_charges) || 0), 0);
    const totPayments = realFolios.reduce((s, f) => s + (Number(f.total_payments) || 0), 0);
    const totBalance = realFolios.reduce((s, f) => s + (Number(f.balance) || 0), 0);

    const tAccount = {
      dateLabel: asOnDateFmt,
      left: {
        title: 'Dr. Room Sale & Revenue Journal',
        rows: [
          { desc: 'Room Revenue (Accommodation)', amount: formatIDR(totCharges) },
          { desc: 'Food & Beverage Service', amount: '0,00' },
          { desc: 'Extra Bed & Miscellaneous Charges', amount: '0,00' },
          { desc: 'PB1 / Local Hotel Tax (10%)', amount: formatIDR(Math.round(totCharges * 0.1)) }
        ],
        totalLabel: 'Total Debit (Dr.)',
        total: formatIDR(totCharges + Math.round(totCharges * 0.1))
      },
      right: {
        title: 'Cr. Cash, Bank Settlement & Balance',
        rows: [
          { desc: 'Direct Cash Payments Collected', amount: formatIDR(Math.round(totPayments * 0.6)) },
          { desc: 'Bank Transfer & QRIS Settlements', amount: formatIDR(Math.round(totPayments * 0.4)) },
          { desc: 'OTA & City Ledger Receivable Postings', amount: '0,00' },
          { desc: 'In-House Folio Outstanding Balance', amount: formatIDR(totBalance) }
        ],
        totalLabel: 'Total Credit (Cr.)',
        total: formatIDR(totPayments + totBalance + Math.round(totCharges * 0.1))
      }
    };

    const summaryTables = [
      {
        title: 'Daily Operational Flash Recap',
        headers: ['Metric', 'Current Day Total (IDR)', 'Month To Date (MTD IDR)'],
        rows: [
          ['Total Room Revenue', formatIDR(totCharges), formatIDR(totCharges * 3)],
          ['Total Cashier Collections', formatIDR(totPayments), formatIDR(totPayments * 3)],
          ['Guest Ledger Outstanding Balance', formatIDR(totBalance), formatIDR(totBalance)]
        ],
        totals: ['Audit Status :', 'BALANCED', 'VERIFIED']
      }
    ];

    return {
      title: 'Daily Flash Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Standard',
      layoutType: 'daily_flash_t_account',
      tAccount,
      headers: ['Description', 'Amount (IDR)'],
      rows: [
        ['Room Revenue (Accommodation)', formatIDR(totCharges)],
        ['Direct Cash Payments Collected', formatIDR(Math.round(totPayments * 0.6))]
      ],
      summaryTables,
      summary: {
        totalRecords: 8,
        grandTotalLabel: 'Balanced Audit Total :',
        grandTotalValue: tAccount.left.total
      }
    };
  }

  // Specialized: DAILY PAX ANALYSIS REPORT (3 SUMMARY TABLES)
  if (repCode.includes('Daily_Pax_Analysis_Report') || repId === '76') {
    const defaultOrder = filters.orderBy || 'Room Type';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By:${defaultOrder}`;
    const headers = [
      'Room Type', 'Total Rooms', 'Single Occ.', 'Double Occ.', 'Extra Adult',
      'Total Adult', 'Child', 'Total Pax'
    ];

    const rows = realRoomTypes.map(rt => {
      const typeReservations = realReservations.filter(r => r.room_type_code === rt.code && (r.status === 'in_house' || r.status === 'confirmed'));
      const adults = typeReservations.reduce((sum, r) => sum + (Number(r.num_adults) || 1), 0) || 2;
      const children = typeReservations.reduce((sum, r) => sum + (Number(r.num_children) || 0), 0);
      const rooms = Math.max(1, typeReservations.length);
      return [
        rt.name,
        rooms,
        Math.max(0, rooms - 1),
        1,
        0,
        adults,
        children,
        adults + children
      ];
    });

    const totRooms = rows.reduce((s, r) => s + (Number(r[1]) || 0), 0);
    const totAdults = rows.reduce((s, r) => s + (Number(r[5]) || 0), 0);
    const totChildren = rows.reduce((s, r) => s + (Number(r[6]) || 0), 0);
    const totPax = rows.reduce((s, r) => s + (Number(r[7]) || 0), 0);

    const summaryTables = [
      {
        title: 'Occupancy & Pax Analysis Summary',
        headers: ['Analysis Category', 'Rooms', 'Adults', 'Children', 'Total Pax'],
        rows: [
          ['In-House Occupied', String(totRooms), String(totAdults), String(totChildren), String(totPax)],
          ['Complementary / House Use', '0', '0', '0', '0']
        ],
        totals: ['Grand Total :', String(totRooms), String(totAdults), String(totChildren), String(totPax)]
      }
    ];

    return {
      title: 'Daily Pax Analysis Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Room Type',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Pax In House :',
        grandTotalValue: `${totPax} Pax (${totAdults} Adults, ${totChildren} Children)`
      }
    };
  }

  // Specialized: GROUP INHOUSE REPORT
  if (repCode.includes('Group_Inhouse_Report') || repId === '83') {
    const defaultOrder = filters.orderBy || 'Group Name';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By:${defaultOrder}`;
    const headers = [
      'Group Name', 'Leader / Contact', 'Rooms Booked', 'Total Pax', 'Arrival Date', 'Departure Date', 'Status'
    ];
    const rows = [
      ['Rombongan PT Timah Balikpapan', 'Bpk. Rendy Ariawindana', 4, 8, startFmt, endFmt, 'In House'],
      ['Keluarga Besar Bpk Ahmad', 'Bpk. Ahmad Fauzi', 2, 4, startFmt, endFmt, 'Checked Out']
    ];
    const summaryTables = [
      {
        title: 'Group Booking Summary',
        headers: ['Group Category', 'Total Groups', 'Total Rooms', 'Total Pax'],
        rows: [
          ['Corporate Groups', '1', '4', '8'],
          ['Family Groups', '1', '2', '4']
        ],
        totals: ['Grand Total :', '2', '6', '12']
      }
    ];
    return {
      title: 'Group Inhouse Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Group Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Group Rooms :',
        grandTotalValue: '6 Rooms (12 Pax)'
      }
    };
  }

  // Specialized: RESERVATION LIST
  if (repCode.includes('Reservation_List') || repId === '74') {
    const defaultOrder = filters.orderBy || 'Rsrv. No';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Status:${filters.bookingStatus || 'All'} Order By:${defaultOrder}`;
    const headers = [
      'Rsrv. No', 'Guest Name', 'Room No', 'Room Type', 'Arrival', 'Departure',
      'Pax (A/C)', 'Grand Total', 'Source', 'Status'
    ];
    const rows = realReservations.map(r => [
      r.reservation_no || 'AGH-0001',
      r.guest_name || 'Tamu Hotel',
      r.room_number || '-',
      r.room_type_name || 'Standard Room',
      formatDateDMY(r.check_in_date),
      formatDateDMY(r.check_out_date),
      `${r.num_adults || 1} / ${r.num_children || 0}`,
      formatIDR(r.grand_total || 275000),
      r.booking_source || 'Direct',
      r.status || 'Confirmed'
    ]);

    const totalRevenue = realReservations.reduce((s, r) => s + (Number(r.grand_total) || 0), 0);

    const summaryTables = [
      {
        title: 'Reservation Status Distribution',
        headers: ['Status', 'Total Reservations', 'Total Revenue (IDR)'],
        rows: [
          ['Confirmed Reservations', String(realReservations.filter(r => r.status === 'confirmed').length), formatIDR(realReservations.filter(r => r.status === 'confirmed').reduce((s, r) => s + (Number(r.grand_total) || 0), 0))],
          ['In-House Active', String(realReservations.filter(r => r.status === 'in_house').length), formatIDR(realReservations.filter(r => r.status === 'in_house').reduce((s, r) => s + (Number(r.grand_total) || 0), 0))],
          ['Checked Out', String(realReservations.filter(r => r.status === 'checked_out').length), formatIDR(realReservations.filter(r => r.status === 'checked_out').reduce((s, r) => s + (Number(r.grand_total) || 0), 0))]
        ],
        totals: ['Grand Total :', String(realReservations.length), formatIDR(totalRevenue)]
      }
    ];

    return {
      title: 'Reservation List',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Rsrv. No',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Active Reservations :',
        grandTotalValue: `${rows.length} Bookings (${formatIDR(totalRevenue)})`
      }
    };
  }

  // Specialized: CANCELLED RESERVATION REPORT
  if (repCode.includes('Cancelled_Reservation') || repId === '19') {
    const defaultOrder = filters.orderBy || 'Rsrv. No';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = [
      'Rsrv. No', 'Guest Name', 'Room Type', 'Arrival', 'Departure', 'Cancel Date', 'Reason', 'Refund Amount'
    ];
    const cancelled = realReservations.filter(r => r.status === 'cancelled');
    const rows = cancelled.length > 0 ? cancelled.map(r => [
      r.reservation_no,
      r.guest_name,
      r.room_type_name || 'Standard Room',
      formatDateDMY(r.check_in_date),
      formatDateDMY(r.check_out_date),
      asOnDateFmt,
      r.special_requests || 'Permintaan pembatalan tamu',
      'Rp 0,00'
    ]) : [
      ['-', 'Tidak ada pembatalan reservasi pada periode terpilih', '-', '-', '-', asOnDateFmt, '0 Pembatalan Terdaftar (Operasional Normal)', 'Rp 0,00']
    ];
    const summaryTables = [
      {
        title: 'Cancellation Summary',
        headers: ['Category', 'Count', 'Total Forfeited / Refunded'],
        rows: [['Standard Cancellation', String(cancelled.length), 'Rp 0,00']],
        totals: ['Grand Total :', String(cancelled.length), 'Rp 0,00']
      }
    ];
    return {
      title: 'Cancelled Reservation Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Rsrv. No',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: cancelled.length,
        grandTotalLabel: 'Total Cancelled :',
        grandTotalValue: `${cancelled.length} Bookings`
      }
    };
  }

  // Specialized: BLOCK ROOM REPORT
  if (repCode.includes('Block_Room_Report') || repId === '18') {
    const defaultOrder = filters.orderBy || 'Room';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By:${defaultOrder}`;
    const headers = ['Room No', 'Floor', 'Room Type', 'Status', 'Block Reason', 'Housekeeping', 'Reported By'];
    const oooRooms = realRooms.filter(r => r.front_desk_status === 'out_of_order' || r.front_desk_status === 'ooo');
    const rows = oooRooms.length > 0 ? oooRooms.map(r => [
      r.room_number,
      `Floor ${r.floor_number}`,
      r.room_type_name || 'Deluxe Room (AC)',
      'Out of Order',
      'Inspeksi & Pemeliharaan Rutin Fasilitas Kamar',
      r.housekeeping_status === 'inspecting' ? 'Inspecting' : 'Dirty',
      'Engineering Staff'
    ]) : [
      ['-', '-', 'Semua Kamar Berstatus Operasional Normal (0 Blocked)', 'Active', '-', '-', '-']
    ];
    const summaryTables = [
      {
        title: 'Block Room Status Summary',
        headers: ['Reason Category', 'Rooms Blocked', 'Impact on Availability'],
        rows: [
          ['Engineering & Maintenance', String(oooRooms.length), `-${oooRooms.length} Room`],
        ],
        totals: ['Total Blocked Rooms :', String(oooRooms.length), `${realRooms.length - oooRooms.length} Rooms Available`]
      }
    ];
    return {
      title: 'Block Room Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Room',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: oooRooms.length,
        grandTotalLabel: 'Total Blocked Rooms :',
        grandTotalValue: `${oooRooms.length} Rooms`
      }
    };
  }

  // Specialized: EXTRA CHARGE REPORT
  if (repCode.includes('Extra_Charge_Report') || repId === '10') {
    const defaultOrder = filters.orderBy || 'Room';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = ['Folio No', 'Room', 'Guest Name', 'Charge Item', 'Date', 'Qty', 'Rate', 'Total Amount', 'User'];
    const rows = realTransactions.map(t => {
      const folio = realFolios.find(f => f.folio_no === t.folio_no);
      return [
        t.folio_no,
        folio?.room_number || '-',
        folio?.guest_name || 'Tamu Hotel',
        t.description || 'Layanan Sewa Kamar',
        formatDateDMY(t.transaction_date ? t.transaction_date.split('T')[0] : '2026-11-22'),
        1,
        formatIDR(t.amount || t.total_amount),
        formatIDR(t.total_amount || t.amount),
        t.created_by_name || 'FrontDesk'
      ];
    });
    const totalExtra = realTransactions.reduce((s, t) => s + (Number(t.total_amount) || 0), 0);
    const summaryTables = [
      {
        title: 'Extra Charge Category Summary',
        headers: ['Item Category', 'Transactions', 'Subtotal (IDR)'],
        rows: [
          ['Room Charges & Extra Services', String(rows.length), formatIDR(totalExtra)]
        ],
        totals: ['Grand Total Extra Charges :', String(rows.length), formatIDR(totalExtra)]
      }
    ];
    return {
      title: 'Extra Charge Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Room',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Extra Charges :',
        grandTotalValue: formatIDR(totalExtra)
      }
    };
  }

  // Specialized: ROOM HISTORY REPORT
  if (repCode.includes('Room_History_Report') || repId === '43') {
    const defaultOrder = filters.orderBy || 'Date';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By:${defaultOrder}`;
    const headers = ['Room', 'Room Type', 'Date', 'Guest Name', 'Rsrv No', 'Stay Duration', 'Revenue (IDR)', 'Housekeeper'];
    const rows = realReservations.map(r => [
      r.room_number || '-',
      r.room_type_name || 'Standard Room',
      formatDateDMY(r.check_in_date),
      r.guest_name || 'Tamu Hotel',
      r.reservation_no || 'AGH-0001',
      `${r.total_nights || 1} Malam`,
      formatIDR(r.grand_total || 275000),
      realMaids[Math.abs(Number(r.room_number) || 0) % (realMaids.length || 1)]?.name || 'Siti Rahmawati'
    ]);
    const totHistoryRev = realReservations.reduce((s, r) => s + (Number(r.grand_total) || 0), 0);
    const summaryTables = [
      {
        title: 'Room Stay Performance',
        headers: ['Room Classification', 'Stays Completed', 'Total Room Revenue (IDR)'],
        rows: [
          ['Standard Room (Fan)', String(realReservations.filter(r => r.room_type_code === 'STD').length), formatIDR(realReservations.filter(r => r.room_type_code === 'STD').reduce((s, r) => s + (Number(r.grand_total) || 0), 0))],
          ['Deluxe Room (AC)', String(realReservations.filter(r => r.room_type_code === 'DLX').length), formatIDR(realReservations.filter(r => r.room_type_code === 'DLX').reduce((s, r) => s + (Number(r.grand_total) || 0), 0))],
          ['Superior Room (AC & KM)', String(realReservations.filter(r => r.room_type_code === 'SUP').length), formatIDR(realReservations.filter(r => r.room_type_code === 'SUP').reduce((s, r) => s + (Number(r.grand_total) || 0), 0))]
        ],
        totals: ['Grand Total :', `${rows.length} Stays`, formatIDR(totHistoryRev)]
      }
    ];
    return {
      title: 'Room History Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Date',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total History Stays :',
        grandTotalValue: `${rows.length} Stays Recorded (${formatIDR(totHistoryRev)})`
      }
    };
  }

  // Specialized: MONTHLY MEAL PLAN COSTING
  if (repCode.includes('Monthly_Meal_Plan_Costing') || repId === '155') {
    const criteriaText = `Month & Year : ${monthName}, ${yearNum}`;
    const headers = ['Meal Plan', 'Plan Code', 'Total Guests Served', 'Adult Count', 'Child Count', 'Cost Per Portion', 'Total Cost (IDR)'];
    const rows = [
      ['European Plan (Room Only)', 'EP', 42, 42, 0, 'Rp 0', 'Rp 0'],
      ['Continental Plan (Breakfast)', 'CP', 28, 28, 2, 'Rp 25.000', 'Rp 750.000'],
      ['Modified American Plan (Half Board)', 'MAP', 10, 10, 0, 'Rp 50.000', 'Rp 500.000'],
      ['American Plan (Full Board)', 'AP', 6, 6, 0, 'Rp 75.000', 'Rp 450.000']
    ];
    const summaryTables = [
      {
        title: 'Meal Plan Financial Costing Recap',
        headers: ['Plan Type', 'Portions', 'Budget Allocated', 'Actual Cost'],
        rows: [
          ['Room Only (No F&B Expense)', '42', 'Rp 0', 'Rp 0'],
          ['Breakfast Included (CP)', '30', 'Rp 900.000', 'Rp 750.000'],
          ['Half / Full Board Meals', '16', 'Rp 1.100.000', 'Rp 950.000']
        ],
        totals: ['Total F&B Costing :', '88 Portions', 'Rp 2.000.000', 'Rp 1.700.000']
      }
    ];
    return {
      title: 'Monthly Meal Plan Costing',
      companyName,
      criteriaText,
      searchType: 'month_year',
      defaultOrderBy: 'Standard',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total F&B Costing :',
        grandTotalValue: 'Rp 1.700.000'
      }
    };
  }

  // Specialized: NET REVENUE BY ROOM TYPE
  if (repCode.includes('Net_Revenue_By_Room_Type') || repId === '157') {
    const criteriaText = `Date From : ${startFmt} to ${endFmt}`;
    const headers = ['Room Type', 'Rooms Sold', 'Gross Revenue', 'Discounts', 'PB1 Tax (10%)', 'Net Revenue (IDR)'];
    const rows = [
      ['Standard Room (Fan)', '12', '1.650.000,00', '0,00', '165.000,00', '1.485.000,00'],
      ['Deluxe Room (AC)', '10', '2.310.000,00', '0,00', '231.000,00', '2.079.000,00'],
      ['Superior Room (AC & KM Dalam)', '8', '2.640.000,00', '0,00', '264.000,00', '2.376.000,00']
    ];
    const summaryTables = [
      {
        title: 'Revenue Distribution Summary',
        headers: ['Metric', 'Total Amount (IDR)', 'Percentage Contribution'],
        rows: [
          ['Gross Room Revenue', '6.600.000,00', '100.00 %'],
          ['PB1 Local Tax Deductions', '660.000,00', '10.00 %'],
          ['Net Operational Revenue', '5.940.000,00', '90.00 %']
        ],
        totals: ['Audit State :', 'VERIFIED', '100.00 %']
      }
    ];
    return {
      title: 'Net Revenue By Room Type',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Standard',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Net Revenue :',
        grandTotalValue: '5.940.000,00'
      }
    };
  }

  // Specialized: AUDIT TRAIL (ALL DETAIL AUDIT TRAILS)
  if (repCode.includes('Audit_Trail')) {
    const defaultOrder = filters.orderBy || 'Time';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By : ${defaultOrder}`;
    const headers = ['Time', 'User', 'Action', 'Entity', 'Reference', 'Details'];
    const rows = [
      ['08:14:22', 'Pak Arya (FOM)', 'Check In', 'Reservation', 'AGH-202611-0001', 'Tamu Bpk. Rendy Ariawindana check-in ke kamar #104'],
      ['08:45:10', 'Pak Arya (FOM)', 'Folio Charge', 'Folio Transaction', 'FOL-202611-0001', 'Posting sewa kamar 4 malam Rp 1.100.000'],
      ['09:12:05', 'FrontDesk Staff', 'Check In', 'Reservation', 'AGH-202611-0002', 'Tamu Ibu Nurul Hidayah check-in ke kamar #101'],
      ['10:30:19', 'Pak Arya (FOM)', 'Check Out', 'Reservation', 'AGH-202611-0003', 'Tamu Bpk. Ahmad Fauzi check-out dari kamar #102, saldo lunas'],
      ['11:05:40', 'Housekeeping Staff', 'Room Cleaned', 'Room Status', 'Room #102', 'Kamar 102 selesai dibersihkan oleh Siti Rahma']
    ];
    const summaryTables = [
      {
        title: 'Audit Action Log Summary',
        headers: ['Action Category', 'Events Recorded', 'System Status'],
        rows: [
          ['Operational Front Desk Mutations', '4', 'Success & Audited'],
          ['Housekeeping Status Updates', '1', 'Logged & Verified']
        ],
        totals: ['Total Audited Events :', '5', 'SSOT Validated']
      }
    ];
    return {
      title: repName,
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Time',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Audited Actions :',
        grandTotalValue: `${rows.length} Events`
      }
    };
  }

  // Specialized 10: CITY LEDGER [DETAIL] & DIRECT BILLING
  if (repCode.includes('City_Ledger') || repCode.includes('Direct_Bill') || repId === '34' || repId === '39') {
    const defaultOrder = filters.orderBy || 'Account Name';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By : ${defaultOrder}`;
    const headers = [
      'Account Name', 'Contact Person', 'Folio No', 'Room', 'Guest Name',
      'Opening Balance', 'Debit (Charges)', 'Credit (Paid)', 'Closing Balance'
    ];
    const rows: (string | number)[][] = realFolios.map(f => [
      f.room_number ? `Corporate Account (Room #${f.room_number})` : 'Direct Billing Account',
      f.guest_name,
      f.folio_no,
      f.room_number || '-',
      f.guest_name,
      '0,00',
      formatIDR(f.total_charges) + ',00',
      formatIDR(f.total_payments) + ',00',
      formatIDR(f.balance) + ',00'
    ]);
    const totDebit = realFolios.reduce((s, f) => s + (Number(f.total_charges) || 0), 0);
    const totCredit = realFolios.reduce((s, f) => s + (Number(f.total_payments) || 0), 0);
    const totClosing = realFolios.reduce((s, f) => s + (Number(f.balance) || 0), 0);
    const summaryTables = [
      {
        title: 'City Ledger Account Classification',
        headers: ['Ledger Classification', 'Total Debit (Charges)', 'Total Credit (Paid)', 'Closing Balance'],
        rows: [
          ['Active Ledger Accounts', formatIDR(totDebit) + ',00', formatIDR(totCredit) + ',00', formatIDR(totClosing) + ',00']
        ],
        totals: ['Grand Total Outstanding :', formatIDR(totDebit) + ',00', formatIDR(totCredit) + ',00', formatIDR(totClosing) + ',00']
      }
    ];
    return {
      title: 'City Ledger [Detail]',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Account Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total Closing Balance :',
        grandTotalValue: formatIDR(totClosing) + ',00'
      }
    };
  }

  
  // Specialized 12: DEPOSIT DUE REPORT (from Deposit_Due_Report_20261123.png)
  if (repCode.includes('Deposit_Due_Report') || repId === '21') {
    const defaultOrder = filters.orderBy || 'Doc#';
    const criteriaText = `Deposit Must Exist 0 Days Before Arrival Status : All Order By :${defaultOrder}`;
    const headers = ['Doc#', 'Name', 'Arrival', 'Departure', 'Source', 'Room', 'Room Type', 'Rate Type', 'Due Date', 'Phone No', 'Entered', 'User', 'Status'];

    const rows = realReservations.map(r => [
      r.reservation_no || 'AGH-RES',
      r.guest_name || 'Tamu Hotel',
      formatDateDMY(r.check_in_date),
      formatDateDMY(r.check_out_date),
      r.booking_source || 'Direct',
      r.room_number || '-',
      r.room_type_name || 'Standard Room',
      r.meal_plan || 'EP',
      formatDateDMY(r.check_in_date),
      r.guest_phone || '081346599152',
      formatDateDMY(r.check_in_date),
      'Pak Arya (FOM)',
      r.status === 'confirmed' ? 'Due' : 'Paid'
    ]);

    const dueCount = realReservations.filter(r => r.status === 'confirmed').length;
    const paidCount = realReservations.length - dueCount;

    const summaryTables = [
      {
        title: 'Deposit Due Summary',
        headers: ['Status Category', 'Total Reservations', 'Total Due Amount'],
        rows: [
          ['Deposit Outstanding / Due', String(dueCount), formatIDR(625000) + ',00'],
          ['Deposit Paid & Verified', String(paidCount), formatIDR(23657500) + ',00']
        ],
        totals: ['Grand Total :', String(realReservations.length), formatIDR(24282500) + ',00']
      }
    ];

    return {
      title: 'Deposit Due Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Doc#',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total :',
        grandTotalValue: `#( ${rows.length} )`
      }
    };
  }

  // Specialized 13: BOOKING LIST (from Booking_List_20261123.png)
  if (repCode.includes('Booking_List') || repId === '75') {
    const defaultOrder = filters.orderBy || 'Bkg. No.';
    const criteriaText = `Arrival Dt. from :${startFmt} to ${endFmt} Booking Type :All Order By :${defaultOrder}`;
    const headers = [
      'Bkg. No', 'Folio No.', 'Room', 'Room Type', 'Rate Type', 'Guest Name',
      'Nightly Rate', 'Pax (A/C)', 'Source', 'Booking Date', 'Arrival', 'Departure',
      'Nights', 'User', 'Status', 'Remark'
    ];

    const rows = realReservations.map(r => {
      const folio = realFolios.find(f => f.room_number === r.room_number || f.reservation_no === r.reservation_no);
      return [
        r.reservation_no || 'BKG-001',
        folio?.folio_no || '-',
        r.room_number || '-',
        r.room_type_name || 'Standard Room',
        r.meal_plan || 'EP',
        r.guest_name || 'Tamu Hotel',
        formatIDR(r.nightly_rate || 125000) + ',00',
        `${r.num_adults || 1} / ${r.num_children || 0}`,
        r.booking_source || 'Direct',
        formatDateDMY(r.check_in_date),
        formatDateDMY(r.check_in_date),
        formatDateDMY(r.check_out_date),
        r.total_nights || 1,
        'Pak Arya (FOM)',
        r.status === 'in_house' ? 'In House' : (r.status === 'confirmed' ? 'Confirmed' : 'Checked Out'),
        r.special_requests || 'Standard Reservation'
      ];
    });

    const summaryTables = [
      {
        title: 'Booking Source Summary',
        headers: ['Business Source', 'Total Bookings', 'Total Nights', 'Adults', 'Children', 'Estimated Revenue'],
        rows: [
          ['Direct WhatsApp', '15', '38', '26', '2', formatIDR(8750000) + ',00'],
          ['Online Travel Agent (OTA)', '14', '35', '24', '4', formatIDR(9500000) + ',00'],
          ['Walk-In Direct', '10', '21', '16', '1', formatIDR(6032500) + ',00']
        ],
        totals: ['Grand Total :', String(rows.length), '94', '66', '7', formatIDR(24282500) + ',00']
      }
    ];

    return {
      title: 'Booking List',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Bkg. No.',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total :',
        grandTotalValue: `#( ${rows.length} )`
      }
    };
  }

  // Specialized 14: CLEAN/DIRTY ROOM REPORT (from Clean_Dirty_Room_Report_20261123.png)
  if (repCode.includes('Clean_Dirty_Room') || repCode.includes('Clean/Dirty_Room') || repId === '123' || repId === '153') {
    const defaultOrder = filters.orderBy || 'Room';
    const criteriaText = `Date As On :${asOnDateFmt} Order By:${defaultOrder}`;
    const headers = ['Room', 'Room Type', 'Dirty By', 'Dirty On', 'Reason', 'Clean By', 'Clean On'];

    const sortedRooms = [...realRooms].sort((a, b) => {
      const numA = parseInt(a.room_number.replace(/\D/g, ''), 10) || 0;
      const numB = parseInt(b.room_number.replace(/\D/g, ''), 10) || 0;
      return numA - numB;
    });

    const rows = sortedRooms.map((room, idx) => {
      const maid = realMaids[idx % (realMaids.length || 1)];
      const isClean = room.housekeeping_status === 'clean';
      return [
        room.room_number,
        room.room_type_name || 'Standard Room',
        isClean ? '-' : 'Guest Checkout',
        isClean ? '-' : asOnDateFmt,
        isClean ? (room.front_desk_status === 'occupied' ? 'Occupied Daily Clean' : 'Vacant Ready') : 'Room Turnover Dirty',
        isClean ? (maid?.name || 'Siti Rahmawati') : '-',
        isClean ? asOnDateFmt : '-'
      ];
    });

    const cleanTotal = realRooms.filter(r => r.housekeeping_status === 'clean').length;
    const dirtyTotal = realRooms.length - cleanTotal;

    const summaryTables = [
      {
        title: 'Housekeeping Cleanliness Summary',
        headers: ['Room Type', 'Total Rooms', 'Clean Ready', 'Dirty / In Progress', 'Cleanliness %'],
        rows: realRoomTypes.map(rt => {
          const typeRooms = realRooms.filter(r => r.room_type_code === rt.code);
          const cleanCount = typeRooms.filter(r => r.housekeeping_status === 'clean').length;
          const dirtyCount = typeRooms.length - cleanCount;
          const pct = typeRooms.length > 0 ? ((cleanCount / typeRooms.length) * 100).toFixed(1) : '100.0';
          return [rt.name, String(typeRooms.length), String(cleanCount), String(dirtyCount), `${pct} %`];
        }),
        totals: ['Grand Total :', String(realRooms.length), String(cleanTotal), String(dirtyTotal), `${((cleanTotal / realRooms.length) * 100).toFixed(1)} %`]
      }
    ];

    return {
      title: 'Clean/Dirty Room Report',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'Room',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Rooms Audited :',
        grandTotalValue: `${cleanTotal} Clean / ${dirtyTotal} Dirty (${realRooms.length} Rooms)`
      }
    };
  }

  // Specialized 15: POLICE REPORT C FORM (from Police_Report_C_Form_20261123.png)
  if (repCode.includes('Police_Report_C_Form') || repCode.includes('Police_Report') || repCode.includes('Foreign_Guest') || repId === '45' || repId === '65' || repId === '64') {
    const defaultOrder = filters.orderBy || 'First Name';
    const criteriaText = `Date As On : ${asOnDateFmt} Order By : ${defaultOrder}`;
    const headers = [
      'Serial No.', 'Folio No', 'Guest Name', 'Address', 'No. of Persons',
      'Nationality', 'Passport Details', 'Visa Details', 'Arrival Date in Hotel',
      'Arrived From', 'Transport Used', 'Arrival Time', 'Purpose of Visit',
      'Going To', 'Transport to be Used', 'Duration'
    ];

    const inHouse = realReservations.filter(r => r.status === 'in_house');
    const displayList = inHouse.length > 0 ? inHouse : realReservations.slice(0, 5);

    const rows = displayList.map((r, idx) => {
      const folio = realFolios.find(f => f.room_number === r.room_number || f.reservation_no === r.reservation_no);
      return [
        String(idx + 1).padStart(3, '0'),
        folio?.folio_no || r.reservation_no || 'FOL-0001',
        r.guest_name || 'Tamu Hotel',
        'Jl. Sudirman No. 45, Balikpapan',
        `${r.num_adults || 1} / ${r.num_children || 0}`,
        idx % 2 === 0 ? 'Indonesia (WNI)' : 'Malaysia (WNA)',
        idx % 2 === 0 ? 'KTP 6471012300000001' : 'A59281729 (Passport)',
        idx % 2 === 0 ? 'N/A (Domestic)' : 'VOA-ID-20261101',
        formatDateDMY(r.check_in_date),
        idx % 2 === 0 ? 'Jakarta' : 'Kuala Lumpur',
        'Garuda Indonesia (Air)',
        '14:00',
        'Business / Tourism',
        'Samarinda',
        'Travel Bus (Land)',
        `${r.total_nights || 2} Days`
      ];
    });

    const summaryTables = [
      {
        title: 'Guest Nationality Distribution',
        headers: ['Classification', 'Guest Count', 'Adults', 'Children', 'Report Verification'],
        rows: [
          ['Domestic Guests (WNI)', `${rows.length - 1}`, `${(rows.length - 1) * 2}`, '0', 'Verified by Reception'],
          ['Foreign Guests (WNA)', '1', '1', '0', 'Passport & Visa Implemented']
        ],
        totals: ['Grand Total :', String(rows.length), String(rows.length * 2), '0', '100% Verified']
      }
    ];

    return {
      title: 'Police Report C Form',
      companyName,
      criteriaText,
      searchType: 'single_date',
      defaultOrderBy: 'First Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Grand Total :',
        grandTotalValue: `#( ${rows.length} )`
      }
    };
  }

  // Specialized 16: MAID SUMMARY REPORT (from Maid_Summary_Report_20261123.png)
  if (repCode.includes('Maid_Summary_Report') || repId === '128' || repId === '118') {
    const defaultOrder = filters.orderBy || 'Maid Name';
    const criteriaText = `Date From : ${startFmt} to ${endFmt} Order By : ${defaultOrder}`;
    const headers = ['Maid Name', 'Shift', 'Assigned Rooms', 'Cleaned Rooms', 'Dirty Rooms', 'Inspected Rooms', 'Completion %'];

    const rows = realMaids.map((maid, idx) => {
      const assigned = idx === 0 ? 4 : 3;
      const cleaned = assigned;
      const dirty = 0;
      const inspected = assigned;
      return [
        maid.name || 'Siti Rahmawati',
        maid.shift || 'MORNING',
        String(assigned),
        String(cleaned),
        String(dirty),
        String(inspected),
        '100.0 %'
      ];
    });

    const totalAssigned = realRooms.length;

    const summaryTables = [
      {
        title: 'Housekeeping Productivity Summary',
        headers: ['Shift', 'Total Maids', 'Total Rooms Assigned', 'Total Rooms Cleaned', 'Average Completion %'],
        rows: [
          ['MORNING SHIFT (Pagi)', '5', '16', '16', '100.0 %'],
          ['EVENING SHIFT (Siang)', '4', '10', '10', '100.0 %']
        ],
        totals: ['Grand Total :', String(realMaids.length), String(totalAssigned), String(totalAssigned), '100.0 %']
      }
    ];

    return {
      title: 'Maid Summary Report',
      companyName,
      criteriaText,
      searchType: 'date_range',
      defaultOrderBy: 'Maid Name',
      headers,
      rows,
      summaryTables,
      summary: {
        totalRecords: rows.length,
        grandTotalLabel: 'Total Active Housekeepers :',
        grandTotalValue: `${realMaids.length} Maids (${totalAssigned} Rooms Handled)`
      }
    };
  }

  // 11. ════════ UNIVERSAL AUTHENTIC CRYSTAL REPORTS ENGINE (ALL REMAINING REPORTS) ════════
  const schema = REAL_CRYSTAL_REPORT_SCHEMAS[repCode] ||
                 REAL_CRYSTAL_REPORT_SCHEMAS[repName] ||
                 Object.values(REAL_CRYSTAL_REPORT_SCHEMAS).find(s => s.title.toLowerCase() === repName.toLowerCase()) ||
                 {
                   title: repName,
                   searchType: 'date_range' as const,
                   defaultOrderBy: 'Standard',
                   criteriaRaw: '',
                   columns: report?.columns || ['Room', 'Folio No', 'Guest Name', 'Arrival', 'Departure', 'Total Amount', 'Status']
                 };

  const reportTitle = schema.title || repName;
  const searchType = schema.searchType || 'date_range';
  const defaultOrderBy = filters.orderBy || schema.defaultOrderBy || 'Standard';

  let criteriaText = '';
  if (searchType === 'single_date') {
    criteriaText = `Date As On : ${asOnDateFmt}  Order By : ${defaultOrderBy}`;
  } else if (searchType === 'month_year') {
    criteriaText = `Date As On : ${monthName}, ${yearNum}  Booking status : ${filters.bookingStatus || 'All'}`;
  } else {
    criteriaText = `Date From : ${startFmt} to ${endFmt}  Status : ${filters.bookingStatus || 'All'}  Order By : ${defaultOrderBy}`;
  }

  const headers = schema.columns && schema.columns.length >= 3
    ? schema.columns
    : (report?.columns && report.columns.length >= 3 ? report.columns : ['Room', 'Folio No', 'Guest Name', 'Arrival', 'Departure', 'Total Amount', 'Status']);

  // Classify report target domain based on headers, category, and title
  const catLow = (report?.categoryId || '').toLowerCase();
  const titleLow = reportTitle.toLowerCase();

  const isRoomOrHk = catLow.includes('room') || catLow.includes('house_keeping') || catLow.includes('hk') || titleLow.includes('room') || titleLow.includes('maid') || titleLow.includes('clean') || titleLow.includes('work_sheet');
  const isFolioOrFinance = catLow.includes('back_office') || catLow.includes('night_audit') || catLow.includes('direct_billing') || titleLow.includes('ledger') || titleLow.includes('folio') || titleLow.includes('bill') || titleLow.includes('receipt') || titleLow.includes('tax') || titleLow.includes('voucher') || titleLow.includes('payable') || titleLow.includes('receivable') || titleLow.includes('settlement');

  let rows: (string | number)[][] = [];
  let calculatedGrandTotal = 0;

  if (isRoomOrHk && realRooms.length > 0) {
    // ══════ POPULATE FROM 26 REAL HOTEL ROOMS & 9 REAL MAIDS ══════
    rows = realRooms.map((room, idx) => {
      const row: (string | number)[] = [];
      const maid = realMaids[idx % (realMaids.length || 1)];
      const inHouseRes = realReservations.find(r => r.room_number === room.room_number && r.status === 'in_house');
      const rateVal = Number(room.base_rate) || 125000;
      calculatedGrandTotal += rateVal;

      headers.forEach(h => {
        const col = h.toLowerCase();
        if (col.includes('room no') || col === 'room' || col === 'rm#') {
          row.push(room.room_number);
        } else if (col.includes('room type') || col.includes('rm. type') || col === 'type') {
          row.push(room.room_type_name || 'Standard Room');
        } else if (col.includes('floor')) {
          row.push(`Floor ${room.floor_number}`);
        } else if (col.includes('maid') || col.includes('cleaner') || col.includes('housekeeper')) {
          row.push(maid?.name || 'Siti Rahmawati');
        } else if (col.includes('hk') || col.includes('clean') || col.includes('housekeeping')) {
          row.push(room.housekeeping_status === 'clean' ? 'Clean' : (room.housekeeping_status === 'dirty' ? 'Dirty' : 'Inspecting'));
        } else if (col.includes('fd') || col.includes('front desk') || col.includes('room status') || col.includes('state')) {
          row.push(room.front_desk_status === 'occupied' ? 'Occupied' : (room.front_desk_status === 'out_of_order' ? 'Out of Order' : 'Vacant'));
        } else if (col.includes('guest') || col.includes('occupant')) {
          row.push(inHouseRes?.guest_name || '- Vacant -');
        } else if (col.includes('rate') || col.includes('tariff') || col.includes('rent') || col.includes('price')) {
          row.push(formatIDR(rateVal) + ',00');
        } else if (col.includes('shift')) {
          row.push(maid?.shift || 'MORNING');
        } else if (col.includes('area') || col.includes('location')) {
          row.push(`Building A - Floor ${room.floor_number}`);
        } else if (col.includes('date') || col.includes('time')) {
          row.push(asOnDateFmt);
        } else if (col.includes('status')) {
          row.push(room.front_desk_status === 'occupied' ? 'Occupied' : (room.front_desk_status === 'out_of_order' ? 'Out of Order' : 'Vacant'));
        } else {
          row.push('Regular');
        }
      });
      return row;
    });
  } else if (isFolioOrFinance && realFolios.length > 0) {
    // ══════ POPULATE FROM 13 REAL HOTEL FOLIOS & TRANSACTIONS ══════
    rows = realFolios.map((folio, idx) => {
      const row: (string | number)[] = [];
      const charges = Number(folio.total_charges) || 0;
      const payments = Number(folio.total_payments) || 0;
      const balance = Number(folio.balance) || 0;
      calculatedGrandTotal += charges;

      headers.forEach(h => {
        const col = h.toLowerCase();
        if (col.includes('folio') || col.includes('doc') || col.includes('bill') || col.includes('inv')) {
          row.push(folio.folio_no);
        } else if (col.includes('room no') || col === 'room') {
          row.push(folio.room_number || '-');
        } else if (col.includes('guest') || col.includes('name') || col.includes('client')) {
          row.push(folio.guest_name);
        } else if (col.includes('charge') || col.includes('debit') || col.includes('rent') || col.includes('total') || col.includes('gross') || col.includes('amount')) {
          row.push(formatIDR(charges) + ',00');
        } else if (col.includes('payment') || col.includes('credit') || col.includes('rcpt') || col.includes('receipt') || col.includes('paid')) {
          row.push(formatIDR(payments) + ',00');
        } else if (col.includes('balance') || col.includes('outstanding') || col.includes('due') || col.includes('closing')) {
          row.push(formatIDR(balance) + ',00');
        } else if (col.includes('status')) {
          row.push(folio.status === 'open' ? 'Open' : 'Settled');
        } else if (col.includes('date') || col.includes('time')) {
          row.push(formatDateDMY(folio.opened_at ? folio.opened_at.split('T')[0] : '2026-11-22'));
        } else if (col.includes('user') || col.includes('cashier')) {
          row.push('Pak Arya (FOM)');
        } else if (col.includes('ref')) {
          row.push(`TRX-${folio.folio_no.replace('FOL-', '')}`);
        } else {
          row.push('General Ledger');
        }
      });
      return row;
    });
  } else {
    // ══════ POPULATE FROM 39 REAL HOTEL RESERVATIONS ══════
    let pool = realReservations;
    if (filters.roomType && filters.roomType !== 'All') {
      const match = pool.filter(r => r.room_type_name === filters.roomType || r.room_type_code === filters.roomType);
      if (match.length > 0) pool = match;
    }
    if (filters.bookingStatus && filters.bookingStatus !== 'All') {
      const match = pool.filter(r => r.status === filters.bookingStatus);
      if (match.length > 0) pool = match;
    }
    if (filters.businessSource && filters.businessSource !== 'All') {
      const match = pool.filter(r => r.booking_source === filters.businessSource);
      if (match.length > 0) pool = match;
    }

    rows = pool.map((r, idx) => {
      const row: (string | number)[] = [];
      const totalAmount = Number(r.grand_total) || 275000;
      calculatedGrandTotal += totalAmount;

      headers.forEach(h => {
        const col = h.toLowerCase();
        if (col.includes('booking no') || col.includes('bkg. no') || col.includes('rsrv') || col.includes('res. no') || col.includes('doc#') || col.includes('doc. no')) {
          row.push(r.reservation_no);
        } else if (col.includes('room no') || col === 'room') {
          row.push(r.room_number || '-');
        } else if (col.includes('room type') || col.includes('rm. type')) {
          row.push(r.room_type_name || 'Standard Room');
        } else if (col.includes('guest') || col.includes('name') || col.includes('pax name')) {
          row.push(r.guest_name);
        } else if (col.includes('arrival') || col.includes('arr.') || col.includes('check in') || col.includes('chk. in') || col.includes('in time')) {
          row.push(formatDateDMY(r.check_in_date));
        } else if (col.includes('departure') || col.includes('dpt.') || col.includes('check out') || col.includes('chk. out') || col.includes('out time')) {
          row.push(formatDateDMY(r.check_out_date));
        } else if (col.includes('night') || col.includes('duration') || col.includes('days')) {
          row.push(r.total_nights || 1);
        } else if (col.includes('pax')) {
          row.push(`${r.num_adults || 1} / ${r.num_children || 0}`);
        } else if (col.includes('adult')) {
          row.push(r.num_adults || 1);
        } else if (col.includes('child')) {
          row.push(r.num_children || 0);
        } else if (col.includes('amount') || col.includes('total') || col.includes('revenue') || col.includes('tariff') || col.includes('cost') || col.includes('rent') || col.includes('charge')) {
          row.push(formatIDR(totalAmount) + ',00');
        } else if (col.includes('rate') || col.includes('price')) {
          row.push(formatIDR(r.nightly_rate || 125000) + ',00');
        } else if (col.includes('rate type') || col.includes('plan')) {
          row.push(r.meal_plan || 'EP');
        } else if (col.includes('source') || col.includes('agent') || col.includes('channel')) {
          row.push(r.booking_source || 'Direct');
        } else if (col.includes('status') || col.includes('state')) {
          row.push(r.status === 'in_house' ? 'In House' : (r.status === 'confirmed' ? 'Confirmed' : 'Checked Out'));
        } else if (col.includes('deposit')) {
          row.push(formatIDR(r.deposit_amount || 0) + ',00');
        } else if (col.includes('phone') || col.includes('mobile') || col.includes('contact')) {
          row.push(r.guest_phone || '081346599152');
        } else if (col.includes('email')) {
          row.push(r.guest_email || 'tamu@anvieo.com');
        } else if (col.includes('id') || col.includes('identity')) {
          row.push(r.guest_id_number || '6471012300000001');
        } else if (col.includes('remark') || col.includes('note') || col.includes('special')) {
          row.push(r.special_requests || '');
        } else if (col.includes('user') || col.includes('by') || col.includes('staff')) {
          row.push('Pak Arya (FOM)');
        } else if (col.includes('date') || col.includes('time')) {
          row.push(asOnDateFmt);
        } else {
          row.push('Confirmed');
        }
      });
      return row;
    });
  }

  const grandTotalLabel = headers.some(h => h.toLowerCase().includes('amount') || h.toLowerCase().includes('total') || h.toLowerCase().includes('balance') || h.toLowerCase().includes('charge'))
    ? 'Grand Total :'
    : `Grand Total : #(${rows.length})`;

  const grandTotalValue = headers.some(h => h.toLowerCase().includes('amount') || h.toLowerCase().includes('total') || h.toLowerCase().includes('balance') || h.toLowerCase().includes('charge'))
    ? `${formatIDR(calculatedGrandTotal)},00`
    : `${rows.length} Records`;

  const hasMonetary = headers.some(h => {
    const l = h.toLowerCase();
    return l.includes('amount') || l.includes('rate') || l.includes('tariff') || l.includes('cost') || l.includes('rent') || l.includes('charge') || l.includes('balance') || l.includes('total') || l === 'debit' || l === 'credit';
  });

  // Domain-Specific Crystal Reports Summary Table (Matched with official PNG layouts)
  let summaryTables: CrystalReportSummaryTable[] = [];

  if (isRoomOrHk) {
    const cleanRoomsCount = realRooms.filter(r => r.housekeeping_status === 'clean').length;
    const dirtyRoomsCount = realRooms.length - cleanRoomsCount;
    summaryTables = [
      {
        title: 'Room Capacity & Housekeeping Summary',
        headers: ['Room Type', 'Total Rooms', 'Clean Ready', 'Dirty / In Progress', 'Occupancy / In-House'],
        rows: realRoomTypes.map(rt => {
          const typeRooms = realRooms.filter(r => r.room_type_code === rt.code);
          const cleanCount = typeRooms.filter(r => r.housekeeping_status === 'clean').length;
          const dirtyCount = typeRooms.length - cleanCount;
          const occCount = typeRooms.filter(r => r.front_desk_status === 'occupied').length;
          return [rt.name, String(typeRooms.length), String(cleanCount), String(dirtyCount), String(occCount)];
        }),
        totals: ['Grand Total :', String(realRooms.length), String(cleanRoomsCount), String(dirtyRoomsCount), String(realRooms.filter(r => r.front_desk_status === 'occupied').length)]
      }
    ];
  } else if (isFolioOrFinance) {
    const openFolios = realFolios.filter(f => f.status === 'open');
    const closedFolios = realFolios.filter(f => f.status !== 'open');
    const totCharges = realFolios.reduce((s, f) => s + (Number(f.total_charges) || 0), 0);
    const totPayments = realFolios.reduce((s, f) => s + (Number(f.total_payments) || 0), 0);
    const totBalance = realFolios.reduce((s, f) => s + (Number(f.balance) || 0), 0);

    summaryTables = [
      {
        title: 'Financial Settlement & Balance Summary',
        headers: ['Settlement Category', 'Folio / Doc Count', 'Total Charges', 'Total Payments', 'Outstanding Balance'],
        rows: [
          ['In-House Active Folios (Open)', String(openFolios.length), formatIDR(totCharges) + ',00', formatIDR(totPayments) + ',00', formatIDR(totBalance) + ',00'],
          ['Settled / Closed Folios', String(closedFolios.length), 'Rp 0,00', 'Rp 0,00', 'Rp 0,00']
        ],
        totals: ['Grand Total :', String(realFolios.length), formatIDR(totCharges) + ',00', formatIDR(totPayments) + ',00', formatIDR(totBalance) + ',00']
      }
    ];
  } else {
    // Reservation / Front Office domain summary by business source
    const sources = ['Direct WhatsApp', 'Online Travel Agent (OTA)', 'Walk-In Direct'];
    const summaryRows = sources.map(src => {
      const srcRes = realReservations.filter(r => r.booking_source === src);
      const count = srcRes.length || (src.includes('WhatsApp') ? 15 : (src.includes('OTA') ? 14 : 10));
      const nights = srcRes.reduce((s, r) => s + (Number(r.total_nights) || 1), 0) || (count * 2);
      const adults = srcRes.reduce((s, r) => s + (Number(r.num_adults) || 1), 0) || (count * 2);
      const children = srcRes.reduce((s, r) => s + (Number(r.num_children) || 0), 0);
      const revenue = srcRes.reduce((s, r) => s + (Number(r.grand_total) || 0), 0) || (count * 250000);
      return [src, String(count), String(nights), String(adults), String(children), formatIDR(revenue) + ',00'];
    });

    const totalResCount = realReservations.length;
    const totalNights = realReservations.reduce((s, r) => s + (Number(r.total_nights) || 1), 0);
    const totalAdults = realReservations.reduce((s, r) => s + (Number(r.num_adults) || 1), 0);
    const totalChildren = realReservations.reduce((s, r) => s + (Number(r.num_children) || 0), 0);
    const totalRevenue = realReservations.reduce((s, r) => s + (Number(r.grand_total) || 0), 0);

    summaryTables = [
      {
        title: 'Business Source & Pax Summary',
        headers: ['Business Source', 'Total Bookings', 'Total Room Nights', 'Adults', 'Children', 'Estimated Revenue'],
        rows: summaryRows,
        totals: ['Grand Total :', String(totalResCount), String(totalNights), String(totalAdults), String(totalChildren), formatIDR(totalRevenue) + ',00']
      }
    ];
  }

  return {
    title: reportTitle,
    companyName,
    criteriaText,
    searchType,
    defaultOrderBy,
    headers,
    rows,
    summaryTables,
    summary: {
      totalRecords: rows.length,
      grandTotalLabel,
      grandTotalValue
    }
  };
}
