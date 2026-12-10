import imported from './imported-data.json';
import baseline25 from './baseline-before-2026-11-25.json';
import update27 from './update-2026-11-27.json';
import decemberBaseline from './update-2026-12-01.json';
import decemberUpdate from './update-2026-12-07.json';
import december10 from './update-2026-12-10.json';
import previousUpdate from './update-2026-11-16.json';
import previousPosts from './update-posts-2026-11-17.json';
import novemberUpdate from './update-2026-11-18.json';
import latestUpdate from './update-2026-11-20.json';
import postsUpdate from './update-posts-2026-11-24.json';
import networkUpdate from './update-2026-11-25.json';
import previousCompetitors from './competitors-2026-11-23.json';
import collectedCompetitors from './competitors-2026-11-24.json';
import competitorUpdate from './competitors-2026-11-24-restored.json';
import {Data,Metrics,Month,Network,Post,networks} from './data';
export function importedData():Data {
 return refreshImportedData(structuredClone(imported) as Data);
}

// Preenche somente o destaque vazio da importação, preservando edições locais.
export function refreshImportedHighlight(data:Data):Data {
 if(data.source==='spreadsheet') {
  if(!data.logo) data.logo='/rayx-logo.png';
  const month=data.months.find(m=>m.month==='2026-11');
  if(month && !month.highlight.src) month.highlight.src='/destaque-led.png';
 }
 return data;
}


const normalizeTitle=(title:string)=>title.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const postContributions={
 allTimePostViews: novemberUpdate.post.totalViews,
 allTimePostLikes: novemberUpdate.post.totalLikes,
 allTimePostComments: novemberUpdate.post.totalComments,
};

type NetworkMetrics = Partial<Record<Network, Partial<Metrics>>>;
const publishedNovember18Metrics: NetworkMetrics = {
 ...previousUpdate.metrics,
 Instagram: {followers:1472, views:249800, reach:37600, interactions:8100, visits:6900},
 TikTok: {followers:746, views:92300, profileViews:1200, interactions:1376, likes:1660},
 YouTube: {followers:1395, views:333425, watchTime48h:376, watchTime:4600},
};

function mergeMetrics(month:Data['months'][number], incoming:NetworkMetrics, ...baselines:NetworkMetrics[]){
 for(const [network,metrics] of Object.entries(incoming)){
  const name=network as Network;
  for(const [key,value] of Object.entries(metrics)){
   const field=key as keyof Metrics;
   if(!baselines.some(baseline=>month.metrics[name][field]===baseline[name]?.[field])) continue;
   if(field==='followers'){
    if(typeof value==='number') month.metrics[name].followers=value;
   }else{
    month.metrics[name][field]=value;
   }
  }
 }
}

function findPost(month:Data['months'][number], post:Post){
 return month.posts.find(item=>item.id===post.id ||
  (item.date===post.date && normalizeTitle(item.title)===normalizeTitle(post.title)));
}

function appendMissingPost(month:Data['months'][number], post:Post){
 if(!findPost(month,post)) month.posts.push(structuredClone(post));
}

function importMeasuredPosts(data:Data, month:Month, posts:Post[]) {
 for(const post of posts){
  const existing=findPost(month,post);
  if(existing){
   existing.measuredAt??=post.measuredAt;
   existing.networkMetrics??=structuredClone(post.networkMetrics);
   continue;
  }
  month.posts.push(structuredClone(post));
  if(data.allTimePostViews!=null) data.allTimePostViews+=post.totalViews??0;
  if(data.allTimePostLikes!=null) data.allTimePostLikes+=post.totalLikes??0;
  if(data.allTimePostComments!=null) data.allTimePostComments+=post.totalComments??0;
 }
 month.posts.sort((a,b)=>a.date.localeCompare(b.date));
}

const decemberCompetitorCorrections:Record<string,Partial<Record<Network,number>>> = {
 Uppertech:{Instagram:64700},
 Cinoy:{Facebook:391},
};

function refreshDecemberCompetitors(month:Month, previous:Month) {
 for(const snapshot of december10.competitors){
  const current=month.competitors.find(item=>item.name===snapshot.name);
  const baseline=previous.competitors.find(item=>item.name===snapshot.name);
  if(!current || !baseline || current.date>december10.referenceDate) continue;
  if(current.date===baseline.date && current.total===baseline.total &&
    networks.every(network=>current.followers[network]===baseline.followers[network])){
   current.followers={...snapshot.followers};
   current.date=december10.referenceDate;
   current.total=competitorTotal(snapshot.followers);
   current.followerDates=Object.fromEntries(networks.filter(network=>current.followers[network]!=null)
    .map(network=>[network,december10.referenceDate]));
  }
  if(current.date!==december10.referenceDate) continue;
  const carriedFollowers:Month["competitors"][number]["followers"]={...snapshot.followers};
  for(const network of networks) carriedFollowers[network]??=baseline.followers[network];
  const matchesPublished=[snapshot.followers,carriedFollowers].some(followers=>
   current.total===competitorTotal(followers) && networks.every(network=>current.followers[network]===followers[network]));
  if(!matchesPublished) continue;

  const corrections=decemberCompetitorCorrections[snapshot.name];
  for(const network of networks){
   const corrected=corrections?.[network];
   if(corrected!==undefined){
    current.followers[network]=corrected;
    current.followerDates={...current.followerDates,[network]:december10.referenceDate};
   }else if(current.followers[network]===null && carriedFollowers[network]!==null){
    current.followers[network]=carriedFollowers[network];
    current.followerDates={...current.followerDates,[network]:baseline.followerDates?.[network]??baseline.date};
   }
  }
  current.total=competitorTotal(current.followers);
 }
}

function competitorTotal(followers:Month['competitors'][number]['followers']) {
 const values=Object.values(followers);
 return values.some(value=>value===null) ? null : values.reduce<number>((sum,value)=>sum+(value??0),0);
}

export function refreshImportedData(data:Data):Data {
 const refreshed=refreshNovemberUpdate(data);
 if(!refreshed.months.some(month=>month.month==='2026-11')) return refreshed;

 const result=structuredClone(refreshed);
 const november=result.months.find(month=>month.month==='2026-11')!;
 importMeasuredPosts(result,november,[...decemberBaseline.posts,...decemberUpdate.posts] as Post[]);
 let december=result.months.find(month=>month.month===decemberBaseline.month.month);
 if(!december){
  december=structuredClone(decemberBaseline.month) as Month;
  december.competitors=structuredClone(november.competitors);
  result.months.push(december);
 }
 if(december.date===decemberBaseline.month.date && !december.complete){
  mergeMetrics(december,decemberUpdate.metrics,decemberBaseline.month.metrics);
  december.date=decemberUpdate.referenceDate;
  const updatedAt=decemberUpdate.referenceDate+'T12:00:00Z';
  if(december.updatedAt<updatedAt) december.updatedAt=updatedAt;
 }
 if(december.date===decemberUpdate.referenceDate && !december.complete){
  mergeMetrics(december,december10.metrics,decemberUpdate.metrics);
  december.date=december10.referenceDate;
  const updatedAt=december10.referenceDate+'T12:00:00Z';
  if(december.updatedAt<updatedAt) december.updatedAt=updatedAt;
 }
 refreshDecemberCompetitors(december,november);
 importMeasuredPosts(result,december,december10.posts as Post[]);
 return result;
}

function refreshNovemberPosts(data:Data):Data {
 const month=data.months.find(item=>item.month==='2026-11');
 if(!month) return data;
 const posts:Post[]=postsUpdate.posts as Post[];
 const missing=posts.filter(post=>!findPost(month,post));
 const totals={...data};
 const fields={allTimePostViews:'totalViews',allTimePostLikes:'totalLikes',allTimePostComments:'totalComments'} as const;
 for(const key of Object.keys(fields) as (keyof typeof fields)[]){
  if(data[key]!==postsUpdate.historicalBaseline[key]) continue;
  const field=fields[key];
  totals[key]=postsUpdate.historicalBaseline[key]+posts.reduce((sum,post)=>sum+(findPost(month,post)?.[field]??post[field]??0),0);
 }
 if(missing.length>0){
  const updated={...month,posts:[...month.posts,...structuredClone(missing)].sort((a,b)=>a.date.localeCompare(b.date))};
  totals.months=data.months.map(item=>item===month?updated:item);
 }
 return totals;
}

// Merge only fields that still match the published baseline. The read does not
// write to browser storage or Supabase. An explicit admin save retains the merge.
export function refreshNovemberUpdate(data:Data):Data {
 const refreshed=refreshNovember25(refreshEarlierNovemberUpdate(data));
 const original=refreshed.months.find(m=>m.month==='2026-11');
 if(!original || original.date>=update27.referenceDate) return refreshed;
 const result=structuredClone(refreshed);
 const month=result.months.find(m=>m.month==='2026-11')!;
 mergeMetrics(month,update27.metrics,update27.baseline);
 month.date=update27.referenceDate;
 month.updatedAt=update27.referenceDate+'T12:00:00Z';
 return result;
}

function refreshNovember25(data:Data):Data {
 const baseline=baseline25.months.find(m=>m.month==='2026-11')!;
 const incoming=(imported as Data).months.find(m=>m.month==='2026-11')!;
 const original=data.months.find(m=>m.month==='2026-11');
 if(!original || original.date>incoming.date) return data;
 const result=structuredClone(data);
 const month=result.months.find(m=>m.month==='2026-11')!;
 mergeMetrics(month,update27.baseline,baseline.metrics);
 for(const competitor of month.competitors){
  const before=baseline.competitors.find(c=>c.name===competitor.name);
  const after=incoming.competitors.find(c=>c.name===competitor.name);
  if(!before || !after || competitor.date!==before.date) continue;
  if(!networks.every(n=>competitor.followers[n]===before.followers[n])) continue;
  Object.assign(competitor,{date:after.date,followers:{...after.followers},followerDates:{...after.followerDates},total:after.total});
 }
 for(const post of incoming.posts){
  if(baseline.posts.some(p=>p.id===post.id) || findPost(month,post as Post)) continue;
  appendMissingPost(month,post as Post);
  for(const [key,field] of Object.entries({allTimePostViews:'totalViews',allTimePostLikes:'totalLikes',allTimePostComments:'totalComments'} as const)){
   const totalKey=key as keyof typeof postContributions;
   if(result[totalKey]!=null) result[totalKey]!+=post[field]??0;
  }
 }
 month.posts.sort((a,b)=>a.date.localeCompare(b.date));
 return result;
}

function refreshEarlierNovemberUpdate(data:Data):Data {
 let refreshed=refreshNovemberMetricsAndPosts(data);
 const published=refreshed.months.find(item=>item.month==='2026-11');
 if(published?.date===latestUpdate.referenceDate || published?.date===networkUpdate.observations[0].date){
  const baseline:NetworkMetrics=published.date===latestUpdate.referenceDate
   ? {...latestUpdate.metrics,Facebook:{...latestUpdate.metrics.Facebook,followers:previousUpdate.metrics.Facebook.followers}}
   : {...latestUpdate.metrics,Facebook:{...latestUpdate.metrics.Facebook,followers:networkUpdate.observations[0].values['Facebook · Seguidores']}};
  refreshed=structuredClone(refreshed);
  const november=refreshed.months.find(item=>item.month===published.month)!;
  november.date=networkUpdate.referenceDate;
  const updatedAt=networkUpdate.referenceDate+'T12:00:00Z';
  if(november.updatedAt<updatedAt) november.updatedAt=updatedAt;
  mergeMetrics(november,networkUpdate.metrics,baseline);
 }
 refreshed=refreshNovemberPosts(refreshed);
 const month=refreshed.months.find(item=>item.month==='2026-11');
 if(!month) return refreshed;

 let changed=false;
 const competitors=month.competitors.map(competitor=>{
  const baseline=[novemberUpdate,previousCompetitors,collectedCompetitors].find(snapshot=>snapshot.referenceDate===competitor.date)
   ?.competitors.find(item=>item.name===competitor.name);
  const incoming=competitorUpdate.competitors.find(item=>item.name===competitor.name);
  if(!baseline || !incoming || competitor.date!==baseline.date) return competitor;
  if(baseline.date===incoming.date && baseline.followers.TikTok===incoming.followers.TikTok) return competitor;
  if(!networks.every(network=>competitor.followers[network]===baseline.followers[network])) return competitor;
  if(competitor.total!=null && competitor.total!==baseline.total) return competitor;

  changed=true;
  return {...competitor,date:incoming.date,followers:{...incoming.followers},total:incoming.total,followerDates:incoming.followerDates};
 });
 return changed ? {...refreshed,months:refreshed.months.map(item=>item===month ? {...item,competitors} : item)} : refreshed;
}

function refreshNovemberMetricsAndPosts(data:Data):Data {
 const month=data.months.find(item=>item.month==='2026-11');
 if(!month || (month.date!==previousUpdate.referenceDate && month.date!==novemberUpdate.referenceDate)) return data;

 data=structuredClone(data);
 const november=data.months.find(item=>item.month===month.month)!;
 if(month.date===previousUpdate.referenceDate){
  applyNovember18(data,november);
 }
 november.date=latestUpdate.referenceDate;
 const updatedAt=latestUpdate.referenceDate+'T12:00:00Z';
 if(november.updatedAt<updatedAt) november.updatedAt=updatedAt;
 mergeMetrics(november,latestUpdate.metrics,publishedNovember18Metrics,novemberUpdate.metrics);
 for(const post of latestUpdate.posts) appendMissingPost(november,post as Post);
 for(const [key,field] of Object.entries({allTimePostViews:'totalViews',allTimePostLikes:'totalLikes',allTimePostComments:'totalComments'} as const)){
  const historicalKey=key as keyof typeof postContributions;
  const baseline=previousPosts.historical[historicalKey]+postContributions[historicalKey];
  if(data[historicalKey]===baseline) data[historicalKey]=baseline+latestUpdate.posts.reduce((sum,post)=>sum+post[field],0);
 }
 return data;
}

function applyNovember18(data:Data, november:Data['months'][number]){
 mergeMetrics(november,novemberUpdate.metrics,previousUpdate.metrics);

 for(const competitor of november.competitors){
  const original=previousUpdate.competitors.find(item=>item.name===competitor.name);
  const incoming=novemberUpdate.competitors.find(item=>item.name===competitor.name);
  if(!original || !incoming || competitor.date!==original.date) continue;
  // A manually edited observation keeps its own values and reference date.
  const unchanged=Object.keys(original.followers).every(key=>{
   const network=key as Network;
   return competitor.followers[network]===original.followers[network];
  });
  if(!unchanged || (competitor.total!=null && competitor.total!==original.total)) continue;
  Object.assign(competitor,{date:incoming.date,total:incoming.total,followerDates:{...competitor.followerDates,...incoming.followerDates},followers:{...incoming.followers}});
 }

 const historicalKeys=Object.keys(postContributions) as (keyof typeof postContributions)[];
 const olderSpreadsheet=data.source==='spreadsheet' &&
  historicalKeys.every(key=>data[key]===previousUpdate.historical[key]);
 if(olderSpreadsheet) previousPosts.posts.forEach(post=>appendMissingPost(november,post as Post));
 appendMissingPost(november,novemberUpdate.post as Post);
 for(const key of historicalKeys){
  const baseline=previousPosts.historical[key];
  if(olderSpreadsheet || data[key]===baseline) data[key]=baseline+postContributions[key];
 }
}
