const ids=[...document.querySelectorAll('input,select,textarea')].map(e=>e.id).filter(Boolean);
const periodContainers=['intakePeriods','bolgaPeriods','navPeriods','giaPeriods'];
function addPeriod(container, start='', end=''){let c=document.getElementById(container);let row=document.createElement('div');row.className='period-row';row.innerHTML=`<label>Start<input type="time" value="${start}"></label><label>Stop<input type="time" value="${end}"></label><button class="remove" type="button" title="Remove">×</button>`;row.querySelector('.remove').onclick=()=>{row.remove();updatePeriodTotals();saveDraft()};c.appendChild(row);updatePeriodTotals()}
function init(){let d=document.getElementById('reportDate');d.value=new Date().toISOString().slice(0,10);if(!restoreDraft())periodContainers.forEach(x=>addPeriod(x));showDecanted();['input','change'].forEach(e=>document.addEventListener(e,()=>{showDecanted();saveDraft()}));window.addEventListener('pagehide',saveDraft);document.addEventListener('visibilitychange',saveDraft);}
const DRAFT='tono-draft';
function saveDraft(){let data={periods:{}};ids.forEach(id=>data[id]=document.getElementById(id).value);periodContainers.forEach(id=>data.periods[id]=[...document.querySelectorAll(`#${id} .period-row`)].map(r=>[...r.querySelectorAll('input')].map(i=>i.value)));try{localStorage.setItem(DRAFT,JSON.stringify(data))}catch(e){status('Could not save on this phone. Keep the app open.')}}
function fill(data){ids.forEach(id=>{if(data[id]!==undefined)document.getElementById(id).value=data[id]});periodContainers.forEach(id=>{let c=document.getElementById(id);c.innerHTML='';(data.periods?.[id]||[]).forEach(p=>addPeriod(id,p[0],p[1]));if(!c.children.length)addPeriod(id)})}
function restoreDraft(){try{let raw=localStorage.getItem(DRAFT);if(!raw)return false;fill(JSON.parse(raw));return true}catch(e){return false}}
function newReport(){if(!confirm('Clear all entries and start a new report? Press Save report first if you want to keep this one.'))return;const keep=['alumRef','alumCharge','limeRef','limeCharge'];ids.filter(id=>!keep.includes(id)).forEach(id=>document.getElementById(id).value='');document.getElementById('reportDate').value=new Date().toISOString().slice(0,10);periodContainers.forEach(id=>{document.getElementById(id).innerHTML='';addPeriod(id)});showDecanted();saveDraft();status('New report started.')}
function decanted(){const has=(a,b)=>val(a)!==''&&val(b)!=='';let water=has('decInitial','decFinal')?n('decFinal')-n('decInitial'):null,loss=has('bwBefore','bwAfter')?n('bwAfter')-n('bwBefore'):null;return{water,loss,produced:water===null||loss===null?null:water-loss}}
function m3(x){return x===null?'—':fmt(x)+'m³'}
function showDecanted(){let d=decanted();const s=(id,x)=>document.getElementById(id).value=x===null?'':fmt(x);s('decTotal',d.water);s('bwLoss',d.loss);s('volProduced',d.produced);showResults()}
function diff(a,b){return val(a)===''||val(b)===''?null:n(b)-n(a)}
function processLoss(){let i=diff('intakeInitial','intakeFinal'),p=decanted().produced;return i===null||p===null?null:i-p}
function showResults(){updatePeriodTotals();const t=(id,x)=>document.getElementById(id).textContent=x;const kwh=(a,b)=>diff(a,b)===null?'—':fmt(power(a,b))+'kWh';t('rIntake','Volume abstracted: '+m3(diff('intakeInitial','intakeFinal')));t('rIntakePower','Power consumption: '+kwh('intakePowerInitial','intakePowerFinal'));t('rHlPower','Power consumption: '+kwh('hlPowerInitial','hlPowerFinal'));t('rBolga','Bolga volume: '+m3(diff('bolgaInitial','bolgaFinal')));t('rNav','Navrongo volume: '+m3(diff('navInitial','navFinal')));t('rGia','Gia volume: '+m3(diff('giaInitial','giaFinal')));const c=(name,a,b,ref,charge)=>{let used=diff(b,a);return name+': '+(used===null?'—':fmt(used,1)+'cm used, '+fmt(chem(a,b,n(ref)||170,n(charge)),2)+'kg')};t('rChem',c('Alum','alumInitial','alumFinal','alumRef','alumCharge')+'. '+c('Lime','limeInitial','limeFinal','limeRef','limeCharge'));t('rLoss','Process loss (intake minus volume produced): '+m3(processLoss()))}
function updatePeriodTotals(){
  periodContainers.forEach(id=>{
    const container=document.getElementById(id);
    const total=document.getElementById(id+'Total');
    if(!total)return;
    const periods=getPeriods(id);
    total.textContent=periods.length
      ? 'Operational hours: '+duration(periods)+' ('+periods.map(([a,b])=>formatDuration(periodMinutes(a,b))).join(' + ')+')'
      : 'Operational hours: —';
  });
}
function getPeriods(id){return [...document.querySelectorAll(`#${id} .period-row`)].map(r=>[r.querySelectorAll('input')[0].value,r.querySelectorAll('input')[1].value]).filter(p=>p[0]&&p[1]);}
// Calculate each period independently, then add only actual running time.
function periodMinutes(a,b){
  if(!a||!b)return 0;
  const [ah,am]=a.split(':').map(Number),[bh,bm]=b.split(':').map(Number);
  const start=ah*60+am, stop=bh*60+bm;
  return stop>=start ? stop-start : stop+1440-start;
}
function formatDuration(mins){
  return `${Math.floor(mins/60)}hrs${mins%60?` ${mins%60}mins`:''}`;
}
function duration(periods){
  if(!periods.length)return '—';
  return formatDuration(periods.reduce((total,[start,stop])=>total+periodMinutes(start,stop),0));
}
function periodsText(ps){return ps.map(([a,b])=>`${fmtTime(a)}-${fmtTime(b)}`).join('\n                 ')}
function fmtTime(t){if(!t)return '';let [h,m]=t.split(':').map(Number);let suffix=h>=12?'pm':'am';h=h%12||12;return `${h}:${m?String(m).padStart(2,'0'): '00'}${suffix}`}
function n(id){let v=document.getElementById(id).value;return v===''?0:Number(v)}
function val(id){return document.getElementById(id).value.trim()}
function volume(a,b){return n(b)-n(a)}
function power(a,b){return (n(b)-n(a))*1000000}
function chem(a,b,ref,charge){let height=n(a)-n(b);return ref>0?height/ref*charge:0}
function fmt(x,d=0){return Number.isFinite(x)?x.toLocaleString('en-US',{useGrouping:false,maximumFractionDigits:d,minimumFractionDigits:d}):'0'}
function blank(x){return x===''?'*':x}
function generate(){let date=new Date(val('reportDate')+'T12:00:00');let dateText=date.toLocaleDateString('en-GB',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'}).replace(', ',',');let ip=getPeriods('intakePeriods'),bp=getPeriods('bolgaPeriods'),np=getPeriods('navPeriods'),gp=getPeriods('giaPeriods');let iv=volume('intakeInitial','intakeFinal'),loss=processLoss(),variance=loss!==null&&iv?loss/iv*100:null,eff=variance===null?null:100-variance,bv=volume('bolgaInitial','bolgaFinal'),nv=volume('navInitial','navFinal'),gv=volume('giaInitial','giaFinal'),total=bv+nv+gv;
let alum=chem('alumInitial','alumFinal',n('alumRef')||170,n('alumCharge')||900),lime=chem('limeInitial','limeFinal',n('limeRef')||170,n('limeCharge')||300);
const B=x=>`*${x}*`,IND=' '.repeat(17);const per=ps=>ps.length?ps.map(([a,b],i)=>(i?IND:'Period = ')+B(`${fmtTime(a)}-${fmtTime(b)}`)):['Period = *—*'];const pumps=(id,sep='&')=>val(id).replace('Pump ','').replace(' & ',sep)||'—';const q=id=>val(id)===''?'':val(id);const ql=(label,id,unit='')=>`${label} = ${q(id)===''?'**':B(q(id)+unit)}`;const d=decanted(),pc=x=>x===null?'—':fmt(x,2)+'%';
let lines=['*TONO HEADWORKS*',B(dateText.replace(/,\s*/,', ')),'=================','*Intake Station*','*(Raw Water)*',`Operational Hrs = ${B(duration(ip))}`,...per(ip),`Volume abstracted = ${B(m3(diff('intakeInitial','intakeFinal')))}`,`Pump(s) used = ${B(pumps('intakePumps'))}`,`Dam level @8pm = ${B((val('damLevel')||'—')+'m('+(val('damPercent')||'—')+'%)')}`,`Power consumption = ${B(fmt(power('intakePowerInitial','intakePowerFinal'))+'kWh')}`,'','*High Lift Station*','*(Final Water)*',`Volume produced = ${B(m3(d.produced))}`,`Process Loss = ${B(m3(loss))}`,`Variance = ${B(pc(variance))}`,`Efficiency = ${B(pc(eff))}`,`CWT Level@8pm = ${B(val('cwtLevel').replace(/^(\d+(\.\d+)?)$/,'$1%')||'—')}`,`Power consumption = ${B(fmt(power('hlPowerInitial','hlPowerFinal'))+'kWh')}`,'-------------------','','*Transmissions*','_*Bolga*_',`Operational Hrs = ${B(duration(bp))}`,...per(bp),`Volume = ${B(fmt(bv)+'m³')}`,`Pump(s) used = ${B(pumps('bolgaPumps'))}`,'','_*Navrongo*_',`Operational Hrs = ${B(duration(np))}`,...per(np),`Volume = ${B(fmt(nv)+'m³')}`,`Pump(s) used = ${B(pumps('navPumps',' & '))}`,'','_*Gia*_',`Operational Hrs = ${B(duration(gp))}`,...per(gp),`Volume = ${B(fmt(gv)+'m³')}`,'==============',`Total V. Trnsmtd= ${B(fmt(total)+'m³')}`,'==============','','*Quality Averages*','_Raw Water_',ql('pH','rawPh'),ql('Turb','rawTurb','NTU'),ql('Col','rawColour'),'','_Final Water_',ql('pH','finalPh'),ql('R/Cl','resChlorine','mg/l'),ql('Turb','finalTurb','NTU'),ql('Col','finalColour'),'','*Chemicals Used*',`Alum = ${B(fmt(alum,2)+'kg')}`,`Lime = ${B(fmt(lime,2)+'kg')}`,`Hypo = ${B((val('hypo')||'—')+'kg')}`,`Cl Gas = ${B(val('clGas')||'Nil')}`,'--------------------','*NB:*',...(val('notes')?val('notes').split('\n').map(x=>x.trim()).filter(Boolean):['—'])];document.getElementById('report').value=lines.join('\n');saveDraft();document.getElementById('status').textContent='Report generated.'}
async function copyReport(){let t=document.getElementById('report').value;if(!t){generate();t=document.getElementById('report').value}try{await navigator.clipboard.writeText(t);status('Copied to clipboard — paste into WhatsApp.')}catch(e){document.getElementById('report').select();document.execCommand('copy');status('Copied.')} }
async function shareReport(){let t=document.getElementById('report').value;if(!t){generate();t=document.getElementById('report').value}if(navigator.share){try{await navigator.share({text:t})}catch(e){}}else copyReport()}
function status(t){document.getElementById('status').textContent=t}
function toggleSettings(){document.getElementById('settings').classList.toggle('hidden')}
function saveData(){let data={};ids.forEach(id=>data[id]=document.getElementById(id).value);data.periods={};periodContainers.forEach(id=>data.periods[id]=getPeriods(id));localStorage.setItem('tono-v2-'+val('reportDate'),JSON.stringify(data));status('Saved on this device for '+val('reportDate'))}
function loadData(){let raw=localStorage.getItem('tono-v2-'+val('reportDate'));if(!raw){status('No saved report for this date on this device.');return}let data=JSON.parse(raw);fill(data);showDecanted();saveDraft();status('Saved report loaded.')}
init();