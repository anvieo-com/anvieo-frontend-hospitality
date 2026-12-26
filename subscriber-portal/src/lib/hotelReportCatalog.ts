import { renderHotelReport, type HotelReportFilters, type HotelReportPayload } from './hotelReportData';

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

// Display schema shared by report preview and export.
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
  searchType: 'single_date' | 'date_range' | 'month_year' | 'year';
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
  /** Penjelasan yang tampil saat rows kosong */
  emptyMessage?: string;
  summary: {
    totalRecords: number;
    subtotals?: Record<string, number>;
    grandTotalLabel?: string;
    grandTotalValue?: string;
  };
}

export function generateReportData(
  report: ReportDefinition,
  filters: HotelReportFilters,
  companyName: string,
  liveData: HotelReportPayload | null,
): CrystalReportDataResult {
  return renderHotelReport(report, filters, companyName, liveData);
}
