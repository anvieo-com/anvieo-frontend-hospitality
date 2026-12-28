import React from 'react';
import { hotelTitle, type HotelIdentity } from '@/lib/hotelIdentity';
import { date, DocumentStyle, Field, filled, HeadCells, Letterhead, money } from './hotelDocument';
import { balanceMovement, reportSettlement } from './postedReport';

export type StayDocumentMode = 'master_summary' | 'master_details' | 'folio_summary' | 'folio_details' |
  'foreign_currency' | 'reg_card' | 'settlement_details' | 'extra_charge_details' | 'commission_form';
export type PrintFolio = { id: string; folio_no: string; guest_name: string; room_number: string | null; total_charges: number; total_payments: number; balance: number; status: string };
export type PrintTransaction = { id: string; folio_id: string; transaction_date: string; transaction_type: string; category: string; description: string; total_amount: number; reference_no?: string; created_by_name?: string; amount?: number; tax_amount?: number; service_amount?: number };
export type PrintData = {
  hotel: HotelIdentity; business_date: string;
  reservation: { reservation_no: string; guest_name: string; guest_phone?: string; guest_email?: string; room_number?: string; room_type_name?: string; check_in_date: string; check_out_date: string; total_nights: number; num_adults: number; num_children: number; status: string; booking_source: string; nightly_rate: number; grand_total: number; special_requests?: string; voucher_no?: string; show_rate_on_reg_card?: boolean; commission_plan?: string; commission_value?: number; group_booking_no?: string };
  folios: PrintFolio[]; transactions: PrintTransaction[];
  stay?: { reservation?: { guest_id_number?: string; other_information?: Record<string, any>; meal_plan?: string }; guest?: { first_name?: string; last_name?: string; identity_type_code?: string }; actual_check_in?: string; actual_check_out?: string };
  rateTypeName?: string;
};
export const REPORT_TITLES: Record<StayDocumentMode, string> = {
  master_summary:'Master Folio — Summary', master_details:'Master Folio — Details',
  folio_summary:'Guest Folio — Summary', folio_details:'Guest Folio — Details',
  foreign_currency:'Foreign Currency Statement', reg_card:'Guest Registration Card',
  settlement_details:'Payment Detail', extra_charge_details:'Other Charges', commission_form:'Commission Form',
};
const time = (v?: string) => v ? (v.includes('T') ? v.slice(11,16) : v.slice(0,5)) : '—';
const sum = (rows: PrintFolio[], key: 'total_charges' | 'total_payments' | 'balance') => rows.reduce((n,f)=>n+Number(f[key]),0);
const isRoom = (t: PrintTransaction) => ['room','room_charge'].includes(t.category);
const net = (t: PrintTransaction) => balanceMovement(t.transaction_type,t.total_amount);


const Empty = ({text}: {text:string}) => <p className="hr-empty">{text}</p>;

export default function StayReportPaper({data,mode,currencies}: {data:PrintData;mode:StayDocumentMode;currencies:{code:string;name:string;rate:number}[]}) {
  const r=data.reservation, info=data.stay?.reservation?.other_information || {}, profile=info.extended_profile || {};
  const folios=data.folios, tx=data.transactions, charges=sum(folios,'total_charges'), paid=sum(folios,'total_payments'), balance=sum(folios,'balance');
  const master=mode.startsWith('master_'), invoice=mode.endsWith('_summary')||mode.endsWith('_details') && (mode.startsWith('master_')||mode.startsWith('folio_'));
  const summary=mode.endsWith('_summary');
  const printTitle=invoice?'Invoice':REPORT_TITLES[mode];
  const folioNo=folios.map(f=>f.folio_no).join(', ') || '—';
  const registrationNo=info.registration_no || '—';
  const guestAddress=[profile.address,profile.city,profile.state,profile.country].filter(Boolean).join(', ') || '—';
  const nationality=profile.nationality || profile.country || '—';
  const billTo=filled(info.bill_to);
  const booker=(billTo==='Guest Personal'?'':billTo) || info.group_name || info.company_name || info.booked_by || r.guest_name;
  const rateType=data.rateTypeName || info.rate_type_name || info.rate_type || data.stay?.reservation?.meal_plan || '—';
  const guests=r.num_adults+' / '+r.num_children+(Number(info.infants)>0?' + '+info.infants+' balita':'');
  const showRate=r.show_rate_on_reg_card!==false;
  const actualIn=data.stay?.actual_check_in, actualOut=data.stay?.actual_check_out;
  const billed=tx.filter(t=>!reportSettlement(t)), settlements=tx.filter(reportSettlement);
  const other=billed.filter(t=>['charge','allowance','adjustment','paidout'].includes(t.transaction_type)&&!isRoom(t));
  const docCurrency='IDR';
  const signature=<div className="hr-signatures"><div><span>Guest Signature</span><b>{r.guest_name}</b></div><div><span>Front Office / Cashier</span><b>________________</b></div></div>;
  const billTotals=<div className="hr-total-box">
    <Field label="Total Charge" value={money(charges)}/><Field label="Less: Amount Paid" value={money(paid)}/><Field label="Balance" value={money(balance)}/>
  </div>;
  const guestInfo=<div className="hr-guest-grid">
    <Field label="Guest Name" value={r.guest_name}/><Field label="Reservation No." value={r.reservation_no}/>
    <Field label="Nationality" value={nationality}/><Field label="Room No. / Type" value={[r.room_number,r.room_type_name].filter(Boolean).join(' / ')}/>
    <Field label="Adult / Child" value={guests}/><Field label="Registration No." value={registrationNo}/>
    <Field label="Arrival Date" value={date(r.check_in_date)}/><Field label="Departure Date" value={date(r.check_out_date)}/>
    <Field label="Actual Check-In" value={actualIn ? date(actualIn)+' '+time(actualIn) : '—'}/><Field label="Actual Check-Out" value={actualOut ? date(actualOut)+' '+time(actualOut) : '—'}/>
    <Field label="Business Source" value={r.booking_source}/><Field label="Rate Type" value={rateType}/>
    <Field label="Folio No." value={folioNo}/><Field label="Nights" value={r.total_nights}/>
    {master&&r.group_booking_no&&<Field label="Group Booking" value={r.group_booking_no}/>}
    {mode!=='reg_card'&&<Field label="Tariff / Night (reservation)" value={money(r.nightly_rate)}/>}
  </div>;
  const ledger=(rows:PrintTransaction[])=>{
    let running=0;
    return <table className="hr-table"><thead><HeadCells titles={['Date','Ref. No.','Particular','Debit','Credit','Balance']}/></thead>
      <tbody>{rows.map(t=>{const n=net(t);running+=n;return <tr key={t.id}><td>{date(t.transaction_date)}</td><td>{t.reference_no||'—'}</td><td>{t.description}</td><td className="hr-money">{n>0?money(n):'—'}</td><td className="hr-money">{n<0?money(-n):'—'}</td><td className="hr-money">{money(running)}</td></tr>})}</tbody>
    </table>;
  };
  return <div className="hr-report" data-keep-color>
    <DocumentStyle/>
    <Letterhead hotel={data.hotel}/>
    <h1>{printTitle}</h1>{invoice&&<p className="hr-subtitle">{REPORT_TITLES[mode]}</p>}
    <div className="hr-meta"><span>Business Date: {date(data.business_date)}</span><span>Currency: {docCurrency}</span></div>
    {mode==='reg_card'?<>
      <div className="hr-reg-grid">
        <div><div className="hr-section">Guest Information</div>
          <Field label="Guest Name" value={r.guest_name}/><Field label="First Name" value={data.stay?.guest?.first_name}/>
          <Field label="Last Name" value={data.stay?.guest?.last_name}/><Field label="Address" value={guestAddress}/><Field label="Nationality" value={nationality}/>
          <Field label="Phone" value={r.guest_phone}/><Field label="Email" value={r.guest_email}/>
          <Field label="ID Type" value={data.stay?.guest?.identity_type_code||info.guest_id_type}/><Field label="ID Number" value={data.stay?.reservation?.guest_id_number}/>
        </div>
        <div><div className="hr-section">Reservation &amp; Stay Information</div>
          <Field label="Reservation No." value={r.reservation_no}/><Field label="Registration No." value={registrationNo}/><Field label="Folio No." value={folioNo}/>
          <Field label="Voucher No." value={r.voucher_no}/><Field label="Room / Type" value={[r.room_number,r.room_type_name].filter(Boolean).join(' / ')}/>
          <Field label="Rate Type" value={rateType}/><Field label="Adult / Child" value={guests}/>
          <Field label="Business Source" value={r.booking_source}/><Field label="Arrival" value={date(r.check_in_date)}/><Field label="Departure" value={date(r.check_out_date)}/>
          <Field label="Actual Check-In" value={actualIn?date(actualIn)+' '+time(actualIn):'—'}/><Field label="Actual Check-Out" value={actualOut?date(actualOut)+' '+time(actualOut):'—'}/>
          {showRate&&<><Field label="Tariff / Night" value={money(r.nightly_rate)}/><Field label="Estimated Stay Total" value={money(r.grand_total)}/><Field label="Payment Posted" value={folios.length?money(paid):'—'}/></>}
          <div className="hr-section">Arrival / Departure Transport</div>
          <Field label="Arrival transport" value={[info.arrival_mode,info.arrival_name,info.arrival_no].map(filled).filter(Boolean).join(' / ')}/>
          <Field label="Departure transport" value={[info.departure_mode,info.departure_name,info.departure_no].map(filled).filter(Boolean).join(' / ')}/>
        </div>
      </div>
      {r.special_requests&&<><div className="hr-section">Remarks</div><p>{r.special_requests}</p></>}
      {signature}
    </>:<>
      {guestInfo}
      {invoice&&!folios.length?<Empty text="Folio belum tersedia. Belum ada tagihan yang dapat dicetak."/>:invoice?<>
        {folios.map(f=>{
          const rows=tx.filter(t=>t.folio_id===f.id), room=rows.filter(t=>isRoom(t)&&!reportSettlement(t)), nonRoom=rows.filter(t=>!isRoom(t)&&!reportSettlement(t));
          return <section key={f.id}>
            <div className="hr-section">Folio No. {f.folio_no} · {f.guest_name} · Room {f.room_number||'—'}</div>
            {summary?<table className="hr-table"><thead><HeadCells titles={['Particular','Amount (IDR)']}/></thead><tbody>
              <tr><td>Room Charge (base)</td><td className="hr-money">{room.length&&room.every(t=>t.amount!=null)?money(room.reduce((n,t)=>n+Number(t.amount),0)):'—'}</td></tr>
              <tr><td>Room Tax (posted)</td><td className="hr-money">{room.length&&room.every(t=>t.tax_amount!=null)?money(room.reduce((n,t)=>n+Number(t.tax_amount),0)):'—'}</td></tr>
              <tr><td>Room Service Charge (posted)</td><td className="hr-money">{room.length&&room.every(t=>t.service_amount!=null)?money(room.reduce((n,t)=>n+Number(t.service_amount),0)):'—'}</td></tr>
              <tr><td><b>Room Charges (total)</b></td><td className="hr-money"><b>{money(room.reduce((n,t)=>n+net(t),0))}</b></td></tr>
              <tr><td>Other Charges / Adjustments</td><td className="hr-money">{money(nonRoom.reduce((n,t)=>n+net(t),0))}</td></tr>
              <tr><td>Total Charge</td><td className="hr-money">{money(f.total_charges)}</td></tr>
              <tr><td>Less: Amount Paid</td><td className="hr-money">{money(f.total_payments)}</td></tr>
            </tbody><tfoot><tr><td>Folio Balance</td><td className="hr-money">{money(f.balance)}</td></tr></tfoot></table>:rows.length?ledger(rows):<Empty text="Belum ada transaksi terposting."/>}
          </section>;
        })}
        {billTotals}<div className="hr-field"><span>Bill To</span><b>{booker}</b></div><div className="hr-field"><span>This Folio is in</span><b>{docCurrency}</b></div>
        <p className="hr-note">Tagihan dan saldo berdasarkan transaksi folio yang telah tersimpan. Tarif untuk malam mendatang belum termasuk kecuali sudah diposting.</p>{signature}
      </>:mode==='settlement_details'?<>
        <table className="hr-table"><thead><HeadCells titles={['Date','Ref. No.','Particular','Amount (IDR)']}/></thead><tbody>
          {settlements.map(t=><tr key={t.id}><td>{date(t.transaction_date)}</td><td>{t.reference_no||'—'}</td><td>{t.description}</td><td className="hr-money">{money(-net(t))}</td></tr>)}
        </tbody><tfoot><tr><td colSpan={3}>Net Payment</td><td className="hr-money">{money(settlements.reduce((n,t)=>n-net(t),0))}</td></tr></tfoot></table>
        {!settlements.length&&<Empty text="Belum ada pembayaran/refund tersimpan."/>}
      </>:mode==='extra_charge_details'?<>
        <table className="hr-table"><thead><HeadCells titles={['Date','Ref. No.','Particular','Amount','Tax','Service','Total']}/></thead><tbody>
          {other.map(t=><tr key={t.id}><td>{date(t.transaction_date)}</td><td>{t.reference_no||'—'}</td><td>{t.description}</td><td className="hr-money">{money(t.amount===undefined?undefined:t.transaction_type==='allowance'?-Number(t.amount):t.amount)}</td><td className="hr-money">{money(t.tax_amount)}</td><td className="hr-money">{money(t.service_amount)}</td><td className="hr-money">{money(net(t))}</td></tr>)}
        </tbody><tfoot><tr><td colSpan={6}>Total Other Charges (net)</td><td className="hr-money">{money(other.reduce((n,t)=>n+net(t),0))}</td></tr></tfoot></table>
        {!other.length&&<Empty text="Belum ada extra charge atau allowance tersimpan."/>}<p className="hr-note">Pajak dan service ditampilkan hanya dari kolom transaksi yang tersedia. Nilai yang digabung dalam harga tidak dipecah menjadi pajak estimasi.</p>
      </>:mode==='foreign_currency'?<>
        {folios.length?billTotals:<Empty text="Folio belum tersedia."/>}
        <table className="hr-table"><thead><HeadCells titles={['Currency','Rate to IDR','Posted Balance Equivalent']}/></thead><tbody>{currencies.filter(c=>c.code!=='IDR'&&c.rate>0).map(c=><tr key={c.code}><td>{c.code} - {c.name}</td><td className="hr-money">{money(c.rate)}</td><td className="hr-money">{folios.length?money(balance/c.rate)+' '+c.code:'—'}</td></tr>)}</tbody></table>
        {!currencies.some(c=>c.code!=='IDR'&&c.rate>0)&&<Empty text="Belum ada kurs asing aktif di konfigurasi hotel."/>}
        <p className="hr-note">Konversi menggunakan kurs master aktif, bukan nilai settlement historis.</p>
      </>:<>
        <div className="hr-section">Commission Configuration</div>
        <Field label="Business Source" value={r.booking_source}/><Field label="Commission Plan" value={r.commission_plan}/><Field label="Configured Commission Value" value={r.commission_value}/>
        <Empty text="Pembukuan komisi aktual belum tersedia. Nilai tersebut adalah konfigurasi reservasi, bukan pengakuan utang komisi."/>
      </>}
      {r.special_requests&&<div className="hr-field"><span>Remark</span><b>{r.special_requests}</b></div>}
    </>}
    <footer className="hr-foot"><span>{hotelTitle(data.hotel)} · Anvieo Hospitality</span><span>Printed {new Date().toLocaleString('id-ID')}</span></footer>
  </div>;
}
