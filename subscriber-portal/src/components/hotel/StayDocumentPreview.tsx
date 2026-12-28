'use client';

import React, { useEffect, useState } from 'react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import ReportPreviewSlider from './ReportPreviewSlider';
import StayReportPaper, { REPORT_TITLES, type StayDocumentMode, type PrintData, type PrintTransaction } from './StayReportPaper';
export type { StayDocumentMode, PrintData, PrintTransaction, PrintFolio } from './StayReportPaper';

const FOLIO_MODES: StayDocumentMode[] = ['master_summary','master_details','folio_summary','folio_details'];

export default function StayDocumentPreview({reservationId,mode,currencies,onClose}:{
  reservationId:string;mode:StayDocumentMode;currencies:{code:string;name:string;rate:number}[];onClose:()=>void;
}) {
  const [selectedMode,setSelectedMode]=useState(mode);
  const master=selectedMode.startsWith('master_');
  const [loaded,setLoaded]=useState<{master:boolean;data:PrintData}|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;setError('');setLoaded(null);
    (async()=>{
      try {
        const [data,stay,rates]=await Promise.all([
          api.get<PrintData>('/hotel/reservations/'+reservationId+'/print-data?master='+master),
          api.get<PrintData['stay']>('/hotel/reservations/'+reservationId+'/stay-detail').catch(()=>undefined),
          api.get<{id:string;name:string}[]>('/hotel/rate-types').catch(()=>[]),
        ]);
        // Only enrich transactions that belong to the authoritative scoped print snapshot.
        // No extra or estimated rows are inserted.
        const details: ({transactions:PrintTransaction[]}|null)[]=[];
        for(let i=0;i<data.folios.length;i+=6){
          if(!active)return;
          details.push(...await Promise.all(data.folios.slice(i,i+6).map(f=>api.get<{transactions:PrintTransaction[]}>('/hotel/folios/'+f.id).catch(()=>null))));
        }
        const amounts=new Map(details.flatMap(f=>f?.transactions||[]).map(t=>[t.id,t]));
        data.transactions=data.transactions.map(t=>{
          const item=amounts.get(t.id);
          return item?{...t,amount:item.amount,tax_amount:item.tax_amount,service_amount:item.service_amount}:t;
        });
        data.stay=stay;
        const info=stay?.reservation?.other_information;
        data.rateTypeName=Array.isArray(rates)?rates.find(t=>t.id===info?.rate_type_id)?.name:undefined;
        if(active)setLoaded({master,data});
      } catch(e) { if(active)setError(apiErrorMessage(e,'Dokumen gagal dimuat.')); }
    })();
    return ()=>{active=false;};
  },[reservationId,master]);
  const data=loaded?.master===master?loaded.data:null;
  const folioMode=FOLIO_MODES.includes(selectedMode);
  return <ReportPreviewSlider title={REPORT_TITLES[selectedMode]} onClose={onClose} canPrint={!!data&&!error}
    controls={folioMode?<div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{FOLIO_MODES.map(m=><button type="button" key={m} className={'erp-btn '+(m===selectedMode?'erp-btn-primary':'')} onClick={()=>setSelectedMode(m)}>{REPORT_TITLES[m]}</button>)}</div>:undefined}>
    {error?<div className="erp-card" style={{padding:15,color:'var(--danger)'}}>{error}</div>:!data?<LoadingOverlay loading text="Memuat dokumen tersimpan..."/>:<StayReportPaper data={data} mode={selectedMode} currencies={currencies}/>}
  </ReportPreviewSlider>;
}
