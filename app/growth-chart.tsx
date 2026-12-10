'use client';

import {useState} from 'react';
import {Activity,Facebook,Instagram,Music2,Youtube} from 'lucide-react';
import {networks,total,type Month,type Network} from '../lib/data';
import {useI18n} from './i18n';

const filters = ['all', ...networks] as const;
type Filter = 'all' | Network;
const networkIcons = {Facebook,Instagram,YouTube:Youtube,TikTok:Music2};

function buildReadings(months:Month[],filter:Filter) {
 let previous:number|undefined;
 let visualLevel = 0;
 return months.map(month => {
  const value = filter==='all' ? total(month) : month.metrics[filter].followers;
  const change = previous===undefined ? null : value-previous;
  if(change!==null) visualLevel += change>0 ? change*5 : change;
  previous = value;
  return {month,value,change,visualLevel};
 });
}

export default function GrowthChart({months}:{months:Month[]}) {
 const {t,dateLocale} = useI18n();
 const [filter,setFilter] = useState<Filter>('all');
 const [activeDate,setActiveDate] = useState<string>();
 const number = new Intl.NumberFormat(dateLocale);
 const signed = new Intl.NumberFormat(dateLocale,{signDisplay:'exceptZero'});
 const date = new Intl.DateTimeFormat(dateLocale,{dateStyle:'medium',timeZone:'UTC'});
 const shortDate = new Intl.DateTimeFormat(dateLocale,{month:'short',year:'2-digit',timeZone:'UTC'});

 const readings = buildReadings(months,filter);
 const low = Math.min(0,...readings.map(point => point.visualLevel));
 const high = Math.max(0,...readings.map(point => point.visualLevel));
 const span = high-low;
 const points = readings.map((point,index) => ({
  ...point,
  x: readings.length===1 ? 500 : 42+916*index/(readings.length-1),
  y: span===0 ? 142 : 248-212*(point.visualLevel-low)/span,
 }));
 const path = points.reduce((line,point,index) => {
  if(index===0) return `M ${point.x} ${point.y}`;
  const previous = points[index-1];
  const middle = (previous.x+point.x)/2;
  return `${line} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
 },'');
 const active = points.find(point => point.month.date===activeDate) ?? points.at(-1);
 const formatDate = (value:string) => date.format(new Date(value));
 const formatChange = (change:number|null) => change===null ? '—' : signed.format(change);

 return <section className="growth-panel" aria-labelledby="growth-title">
  <div className="growth-panel-heading">
   <div>
    <div className="hero-heading"><Activity size={19} aria-hidden="true"/><h1 id="growth-title">{t('Crescimento das redes')}</h1></div>
    <p>{t('Seguidores + inscritos')}</p>
   </div>
   <div className="growth-filter" role="group" aria-label={t('Rede social')}>
    {filters.map(option => {
     const Icon = option==='all' ? null : networkIcons[option];
     const label = option==='all' ? t('Geral') : option;
     return <button key={option} type="button" aria-label={label} title={label} aria-pressed={filter===option}
      onClick={() => {setFilter(option);setActiveDate(undefined)}}>
      {Icon ? <Icon size={20} aria-hidden="true"/> : label}
     </button>;
    })}
   </div>
  </div>
  {active ? <>
   <div className="growth-reading" aria-live="polite">
    <span>{formatDate(active.month.date)}</span>
    <strong>{number.format(active.value)}</strong>
    {active.change!==null && <span className="growth-change">
     {formatChange(active.change)} {t('desde o registro anterior')}
    </span>}
   </div>
   <div className="growth-plot">
    <svg viewBox="0 0 1000 284" width="1000" height="284" aria-label={t('Curva de crescimento')} role="group">
     {[36,89,142,195,248].map(y => <line key={y} x1="42" x2="958" y1={y} y2={y} className="growth-gridline"/>)}
     <path d={path} className="growth-line"/>
     {points.map(point => <g key={point.month.date} transform={`translate(${point.x} ${point.y})`}>
      <circle r="7" className="growth-dot" data-active={point===active}/>
      <circle r="25" className="growth-hit" tabIndex={0} role="button"
       aria-pressed={point===active}
       aria-label={`${formatDate(point.month.date)} · ${number.format(point.value)} · ${formatChange(point.change)}`}
       onPointerEnter={() => setActiveDate(point.month.date)} onFocus={() => setActiveDate(point.month.date)}
       onClick={() => setActiveDate(point.month.date)}
       onKeyDown={event => {
        if(event.key!=='Enter' && event.key!==' ') return;
        event.preventDefault();
        setActiveDate(point.month.date);
       }}/>
     </g>)}
    </svg>
    <div className="growth-period" aria-hidden="true">
     <span>{shortDate.format(new Date(points[0].month.date))}</span>
     {points.length>1 && <span>{shortDate.format(new Date(points[points.length-1].month.date))}</span>}
    </div>
   </div>
   <p className="growth-scale">{t('Escala visual: altas têm peso 5×. Uma alta de +3 e uma queda de −15 têm a mesma amplitude na curva.')}</p>
   <details className="growth-values">
    <summary>{t('Ver valores por data')}</summary>
    <table>
     <thead><tr><th scope="col">{t('Data')}</th><th scope="col">{t('Seguidores + inscritos')}</th><th scope="col">{t('Variação')}</th></tr></thead>
     <tbody>{readings.map(point => <tr key={point.month.date}>
      <th scope="row">{formatDate(point.month.date)}{!point.month.complete && <small> · {t('parcial')}</small>}</th>
      <td>{number.format(point.value)}</td><td>{formatChange(point.change)}</td>
     </tr>)}</tbody>
    </table>
   </details>
  </> : <p>{t('Nenhum registro de seguidores disponível.')}</p>}
 </section>;
}
