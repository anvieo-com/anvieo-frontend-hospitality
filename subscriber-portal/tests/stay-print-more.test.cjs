const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const compile = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, esModuleInterop:true, target:ts.ScriptTarget.ES2022 }
}).outputText,filename);
require.extensions['.ts']=compile;
require.extensions['.tsx']=compile;

const { balanceMovement, reportSettlement, quickSettlementMethod, settlementMasterLabel } = require('../src/components/hotel/postedReport.ts');

test('posted ledger preserves debit, payment, refund, allowance and room transfer direction',()=>{
  const txs=[['charge',350000],['payment',100000],['payment',-20000],['allowance',10000],['transfer',-30000],['transfer',15000]];
  assert.deepEqual(txs.map(([type,amount])=>balanceMovement(type,amount)),[350000,-100000,20000,-10000,-30000,15000]);
  assert.equal(txs.reduce((n,[type,a])=>n+balanceMovement(type,a),0),245000);
  assert.equal(reportSettlement({transaction_type:'transfer',total_amount:-30000}),false);
  assert.equal(reportSettlement({transaction_type:'allowance',total_amount:10000}),false);
});

test('quick settlement uses active master and rejects unknown cash mapping',()=>{
  for (const [alias,name,expected] of [['CASH','Tunai','cash'],['QRIS','BCA QRIS','qris'],['VISA','Kartu','card'],['TRANSFER','BCA','transfer'],['CITY_LEDGER','Corporate','city_ledger'],['OTHER','Other','null']]) {
    assert.equal(quickSettlementMethod({alias,name}),expected==='null'?null:expected);
  }
  assert.equal(quickSettlementMethod({alias:'CASH',name:'Cash',is_active:false}),null);
});

const base=path.join(__dirname,'../src/components/hotel');
const identity={name:'Synthetic Hotel',address:'Synthetic Address',logo_base64:'data:image/png;base64,AA==',checkin_time:'14:00',checkout_time:'12:00'};
const reservation={reservation_no:'RSV-SYN',guest_name:'Guest Synthetic',room_number:'202',room_type_name:'Deluxe',check_in_date:'2026-12-28',check_out_date:'2026-12-30',total_nights:2,num_adults:1,num_children:0,status:'in_house',booking_source:'Direct',nightly_rate:700000,grand_total:1400000};
const posted={hotel:identity,business_date:'2026-12-28',reservation,folios:[{id:'f1',folio_no:'FOL-SYN',guest_name:reservation.guest_name,room_number:'202',total_charges:350000,total_payments:100000,balance:250000,status:'open'}],transactions:[
  {id:'t1',folio_id:'f1',transaction_date:'2026-12-28T14:00:00',transaction_type:'charge',category:'room',description:'Actual posted night',total_amount:350000,reference_no:'CH-1'},
  {id:'t2',folio_id:'f1',transaction_date:'2026-12-28T15:00:00',transaction_type:'payment',category:'payment_cash',description:'Actual cash',total_amount:100000,reference_no:'PAY-1'}
]};
test('all nine documents use hotel identity and server data; folio ledger is never generated from the nightly rate',()=>{
  const Module=require('node:module'),load=Module._load;
  Module._load=function(name,parent,isMain){
    if(name==='@/lib/hotelIdentity') return {hotelTitle:i=>i.name,hotelContactLine:()=>''};
    return load.apply(this,arguments);
  };
  try {
    const Component=require(path.join(base,'StayReportPaper.tsx')).default;
    const modes=['master_summary','master_details','folio_summary','folio_details','reg_card','settlement_details','extra_charge_details','foreign_currency','commission_form'];
    for(const mode of modes){
      const html=renderToStaticMarkup(React.createElement(Component,{mode,data:posted,currencies:[{code:'USD',name:'USD',rate:16000}]}));
      for(const expected of ['Synthetic Hotel','RSV-SYN','Guest Synthetic','Business Date']) assert.ok(html.includes(expected),mode+': '+expected);
      if(mode.endsWith('_details') && mode.includes('folio') || mode==='master_details') {
        assert.ok(html.includes('Actual posted night'));
        assert.ok(html.includes('PAY-1'));
        assert.match(html,/Debit/);assert.match(html,/Credit/);assert.match(html,/250.000/);
      }
      if(mode==='settlement_details'){assert.ok(html.includes('Actual cash'));assert.ok(!html.includes('Actual posted night'));}
      if(mode==='extra_charge_details') assert.ok(!html.includes('Actual posted night'));
      if(mode==='commission_form') assert.ok(html.includes('Pembukuan komisi aktual belum tersedia'));
    }
    const hidden=renderToStaticMarkup(React.createElement(Component,{mode:'reg_card',data:{...posted,reservation:{...reservation,show_rate_on_reg_card:false}},currencies:[]}));
    assert.ok(!hidden.includes('700.000'));assert.ok(!hidden.includes('1.400.000'));
  } finally {Module._load=load;}
});

test('all report viewers are right-aligned 90% sliders and print only document paper',()=>{
  for(const file of ['ReservationPrintPreview.tsx','ReportPreviewSlider.tsx']){
    const s=fs.readFileSync(path.join(base,file),'utf8');
    assert.match(s,/90vw/,file);assert.match(s,/flex-end/,file);assert.match(s,/createPortal/,file);assert.match(s,/@media print/,file);
  }
  assert.match(fs.readFileSync(path.join(base,'StayDocumentPreview.tsx'),'utf8'), /<ReportPreviewSlider/);
  for(const file of ['ReservationWizard.tsx','WalkInCheckInWizard.tsx']){
    const s=fs.readFileSync(path.join(base,file),'utf8');
    assert.match(s,file==='WalkInCheckInWizard.tsx'?/form\.stayRulesPair/:/form\.rightPair/);assert.match(s,/form\.operationalActions/);assert.match(s,/settlementTypes\.filter\(t => t\.is_active !== false\)/);
    assert.ok(s.includes('<ReservationChangeDetails source='));
  }
});

test('duplicate settlement names keep distinct master identities', () => {
  const methods = [
    {id:'first', alias:'CASH', name:'Tunai'},
    {id:'second', alias:'CASH', name:'Tunai'},
    {id:'third', alias:'CASH_IDR', name:'Tunai'},
    {id:'fourth', alias:'QRIS', name:'QRIS'}
  ];
  assert.deepEqual(methods.map(m=>settlementMasterLabel(m, methods)), [
    'Tunai [CASH · first]', 'Tunai [CASH · second]', 'Tunai [CASH_IDR]', 'QRIS'
  ]);
});

test('Operational Actions spans the season and release rules columns, not Rate Summary', () => {
  const file = path.join(base, 'WalkInCheckInWizard.tsx');
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  assert.equal(source.parseDiagnostics.length, 0);
  let rulesPair;
  function visit(node) {
    if (ts.isJsxElement(node) && node.openingElement.attributes.getText(source).includes('className={form.stayRulesPair}')) rulesPair = node;
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(rulesPair);
  const elements = rulesPair.children.filter(ts.isJsxElement);
  assert.equal(elements.length, 3);
  assert.match(elements[0].getText(source), /Season &amp; Rate Type Information/);
  assert.match(elements[1].getText(source), /Release &amp; Extension Rules/);
  assert.match(elements[2].getText(source), /form\.operationalActions/);
  assert.doesNotMatch(rulesPair.getText(source), /<span>Rate Summary<\/span>/);
  const siblings = rulesPair.parent.children.filter(ts.isJsxElement);
  assert.match(siblings[siblings.indexOf(rulesPair)+1].getText(source), /<span>Rate Summary<\/span>/);
});
