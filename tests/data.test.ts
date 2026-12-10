import {test} from 'node:test';import assert from 'node:assert/strict';import {fixtures,total,growth,percent,networks,comparable,canEdit,featuredContents,validate} from '../lib/data';
test('fechamentos e crescimento',()=>{const d=fixtures();assert.equal(total(d.months[2]),48200);assert.equal(growth(d.months[2],d.months[1]),1240);assert.equal(total(d.months[0]),44890);assert.deepEqual(networks,['Facebook','Instagram','YouTube','TikTok']);validate(d)});
test('ausências e períodos incomparáveis',()=>{const d=fixtures();assert.equal(percent(10,0),null);assert.equal(growth(d.months[2],d.months[0]),null);d.months[2].complete=false;assert.equal(growth(d.months[2],d.months[1]),null);d.months[2].competitors[0].followers.Facebook=null;assert.equal(comparable(d.months[2]).length,1)});
test('somente administrador edita',()=>{assert.equal(canEdit('viewer'),false);assert.equal(canEdit(null),false);assert.equal(canEdit('admin'),true)});
test('validação rejeita negativos',()=>{const d=fixtures();d.months[0].metrics.Facebook.followers=-1;assert.throws(()=>validate(d))});
import {importedData,refreshImportedData,refreshNovemberUpdate} from '../lib/imported';
import observations from '../lib/observations.json';
test('planilha real preserva períodos, totais e concorrentes',()=>{const d=importedData();validate(d);const november=d.months.find(m=>m.month==='2026-11')!;assert.equal(d.months.length,5);assert.equal(total(november),16249);assert.equal(november.metrics.Instagram.followers,1497);assert.equal(november.complete,false);assert.equal(november.highlight.views,394783);assert.equal(observations.length,179);const latest=observations.find(row=>row.date==='2026-11-16')!;assert.equal(latest.values['TikTok · Views'],91300);assert.equal(latest.values['Instagram · Views'],243800);assert.equal(november.metrics.Facebook.interactions,37655);assert.equal(november.metrics.Instagram.reach,37100);assert.equal(november.posts.reduce((sum,p)=>sum+(p.totalLikes??0),0),4104);assert.equal(november.posts.reduce((sum,p)=>sum+(p.totalComments??0),0),800);assert.equal(november.competitors.length,15);const uppertech=november.competitors.find(c=>c.name==='Uppertech')!;assert.deepEqual([uppertech.followers.Instagram,uppertech.followers.Facebook,uppertech.followers.TikTok,uppertech.followers.YouTube,uppertech.total],[65000,0,619,57,65676]);const asx=november.competitors.find(c=>c.name==='ASX')!;assert.deepEqual([asx.followers.Instagram,asx.followers.Facebook,asx.followers.TikTok,asx.followers.YouTube,asx.total,asx.color],[68000,0,0,0,68000,'#F5F5F5']);const code=november.competitors.find(c=>c.name==='Code Automotive')!;assert.deepEqual([code.followers.Instagram,code.followers.Facebook,code.followers.TikTok,code.followers.YouTube,code.total],[7629,679,2260,811,11379])});
test('destaque preserva todas as reações informadas',()=>{const november=importedData().months.find(m=>m.month==='2026-11')!;assert.deepEqual([november.highlight.views,november.highlight.likes,november.highlight.comments,november.highlight.shares],[394783,3485,711,98])});
test('reações históricas incluem todos os posts desde julho',()=>{const data=importedData();assert.deepEqual([data.allTimePostLikes,data.allTimePostComments],[15412,3073])});
test('visualizações históricas somam todos os posts e todas as redes',()=>{const data=importedData();assert.equal(data.allTimePostViews,2211917)});
test('conteúdos em destaque preservam os números publicados e os comentários da planilha',()=>{assert.deepEqual(featuredContents.map(post=>[post.views,post.likes,post.comments]),[[235714,34,12],[833314,9001,1828],[43284,510,63]])});
import update from '../lib/update-2026-11-16.json';
import update18 from '../lib/update-2026-11-18.json';
import update20 from '../lib/update-2026-11-20.json';
import update25 from '../lib/update-2026-11-25.json';
import collected24 from '../lib/competitors-2026-11-24.json';
import competitors24 from '../lib/competitors-2026-11-24-restored.json';
import baseline25 from '../lib/baseline-before-2026-11-25.json';
import {Data} from '../lib/data';
import posts17 from '../lib/update-posts-2026-11-17.json';
test('zeros preservam a última contagem positiva sem impedir quedas reais',()=>{
 const month=importedData().months.find(m=>m.month==='2026-11')!;
 const fp=month.competitors.find(c=>c.name==='FP Import')!;
 assert.equal(fp.followers.TikTok,3844);
 assert.equal(fp.followerDates?.TikTok,'2026-11-13');
 assert.equal(fp.total,9668);
 assert.equal(month.competitors.find(c=>c.name==='Code Automotive')!.followers.Instagram,7629);
 assert.equal(month.competitors.find(c=>c.name==='Tiger Auto')!.followers.TikTok,0);
 assert.equal(month.metrics.TikTok.interactions,1375);
 assert.equal(month.metrics.Instagram.views,257000);
 assert.equal(month.metrics.YouTube.views,334540);
 const saved=structuredClone(baseline25) as Data;
 const updated=refreshNovemberUpdate(saved);
 assert.equal(updated.months.at(-1)!.competitors.find(c=>c.name==='FP Import')!.followers.TikTok,3844);
 assert.deepEqual(refreshNovemberUpdate(updated),updated);
 assert.equal(saved.months.at(-1)!.competitors.find(c=>c.name==='FP Import')!.followers.TikTok,0);
});
test('atualização de 27/11 aplica as medições e preserva o destaque',()=>{
 const data=importedData(),month=data.months.find(m=>m.month==='2026-11')!;
 assert.equal(month.date,'2026-11-27');assert.equal(month.updatedAt,'2026-11-27T12:00:00Z');
 assert.equal(month.metrics.Facebook.followers,12583);
 assert.equal(month.metrics.Facebook.views,1738159);
 assert.equal(month.metrics.Facebook.interactions,37655);
 for(const network of ['Instagram','TikTok','YouTube'] as const){
  assert.ok(month.metrics[network].followers>0);
 }
 assert.deepEqual(observations.find(r=>r.date===update.referenceDate),update.observation);
 for(const expected of [...update18.observations,...update20.observations]){
  const row=observations.find(r=>r.date===expected.date)!;
  assert.equal(row.values['Facebook · Seguidores'],null);
  for(const [key,value] of Object.entries(expected.values)) assert.equal(row.values[key as keyof typeof row.values],value);
 }
 assert.equal(observations.find(row=>row.date==='2026-11-23')!.values['Facebook · Views'],1726159);
 assert.equal(observations.find(row=>row.date==='2026-11-24')!.values['Facebook · Seguidores'],12896);
 assert.equal(observations.find(row=>row.date==='2026-11-25')!.values['Facebook · Seguidores'],12649);
 for(const metric of ['views','likes','comments'] as const) assert.equal(month.highlight[metric],Object.values(update.highlightNetworks).reduce((sum,n)=>sum+n[metric],0));
 assert.equal(data.allTimePostViews,1673328+month.highlight.views!+2158+2935+8111+2597+1047+1434+1300+599+4415+436+115340+3434);
 assert.equal(data.allTimePostLikes,11344+month.highlight.likes!+19+41+116+24+21+22+20+33+63+14+126+84);
 assert.equal(data.allTimePostComments,2275+month.highlight.comments!+8+7+29+1+1+2+3+4+22+10);
 assert.equal(month.competitors.find(c=>c.name==='E Tech')!.followers.Instagram,1392);
 for(const c of month.competitors){assert.equal(c.date,'2026-11-25');assert.equal(c.total,Object.values(c.followers).includes(null)?null:Object.values(c.followers).reduce<number>((sum,v)=>sum+(v??0),0));}
 assert.equal(month.competitors.find(c=>c.name==='Somma Films Wintech')!.followers.Facebook,679);
 assert.equal(month.competitors.find(c=>c.name==='Shock Light')!.followers.Facebook,2668);
});

test('planilha soma as redes dos dezenove posts sem duplicar o destaque',()=>{
 const data=importedData(),posts=data.months.find(m=>m.month==='2026-11')!.posts;
 assert.equal(posts.length,19);
 assert.equal(new Set(posts.map(p=>p.id)).size,19);
 assert.deepEqual(posts.map(p=>[p.totalViews,p.totalLikes,p.totalComments]),[
  [4849,51,4],[310,11,0],[953,20,0],[2562,38,8],[394783,3485,711],[2158,19,8],[2935,41,7],[1047,21,1],[8111,116,29],[2597,24,1],[1434,22,2],[1300,20,0],[599,33,3],[4415,63,4],[436,14,0],[1472,42,9],[399,14,0],[1290,27,1],[112179,43,12]
 ]);
 const blackFriday=posts.find(p=>p.title==='Black Friday Small')!;
 assert.equal(blackFriday.date,'2026-11-10');
 assert.equal(blackFriday.views,1649);assert.equal(blackFriday.likes,2);
 assert.equal(data.allTimePostViews,2068111+509+1649+2935+8111+2597+1047+1434+1300+599+4415+436+115340+3434);
 assert.equal(data.allTimePostLikes,14829+17+2+41+116+24+21+22+20+33+63+14+126+84);
 assert.equal(data.allTimePostComments,2986+0+8+7+29+1+1+2+3+4+22+10);
});

test('atualiza dados salvos sem sobrescrever edições nem duplicar o post',()=>{
 const saved=structuredClone(baseline25) as Data;
 const month=saved.months.at(-1)!;
 Object.assign(saved,posts17.historical,{logo:'/meu-logo.png'});
 month.date=update.referenceDate;
 month.metrics=structuredClone(update.metrics);
 month.metrics.Instagram.views=123456;
 month.highlight.src='/meu-destaque.png';
 month.competitors=structuredClone(update.competitors);
 month.competitors[0].profile='meu perfil';
 month.competitors[1].followers.Facebook=3333;
 month.posts[6].id='id-personalizado';
 month.posts[6].media='/minha-miniatura.png';
 const result=refreshNovemberUpdate(saved);
 const november=result.months.at(-1)!;
 assert.equal(november.metrics.Instagram.followers,1497);
 assert.equal(november.metrics.Instagram.views,123456);
 assert.equal(november.competitors[0].followers.TikTok,619);
 assert.equal(november.competitors[0].date,'2026-11-25');
 assert.equal(november.competitors[0].followerDates?.TikTok,'2026-11-23');
 assert.equal(november.competitors[0].profile,'meu perfil');
 assert.deepEqual(november.competitors[1],month.competitors[1]);
 assert.equal(november.posts.length,12);
 assert.equal(november.posts[6].media,'/minha-miniatura.png');
 assert.equal(november.highlight.src,'/meu-destaque.png');
 assert.equal(result.logo,'/meu-logo.png');
 assert.equal(result.allTimePostViews,2087693);
 assert.equal(saved.allTimePostViews,2070269);
 assert.deepEqual(refreshNovemberUpdate(result),result);
});

test('atualiza dados publicados em 18/11 e preserva ajustes e seguidores do Facebook',()=>{
 const saved=structuredClone(baseline25) as Data;
 const month=saved.months.at(-1)!;
 month.date='2026-11-18';
 month.posts.splice(7);
 month.metrics.Facebook.followers=12999;
 month.metrics.Instagram.followers=1472;
 month.metrics.Instagram.views=123456;
 month.metrics.TikTok.likes=1660;
 month.metrics.YouTube.watchTime48h=376;

 const result=refreshNovemberUpdate(saved);
 const november=result.months.at(-1)!;
 assert.equal(november.metrics.Instagram.followers,1497);
 assert.equal(november.metrics.Instagram.views,123456);
 assert.equal(november.metrics.Facebook.followers,12999);
 assert.equal(november.posts.length,12);
 assert.equal(november.metrics.TikTok.likes,1713);
 assert.equal(november.metrics.YouTube.watchTime48h,401);
 assert.equal(month.metrics.Instagram.followers,1472);
 assert.deepEqual(refreshNovemberUpdate(result),result);
});

test('atualiza concorrentes em dados já publicados e mantém contagens indisponíveis',()=>{
 const saved=structuredClone(baseline25) as Data;
 const month=saved.months.at(-1)!;
 month.competitors=structuredClone(collected24.competitors);
 month.competitors[0].profile='perfil personalizado';
 month.competitors[1].followers.Facebook=3333;

 const result=refreshNovemberUpdate(saved);
 const november=result.months.at(-1)!;
 assert.equal(november.date,'2026-11-27');
 assert.equal(november.metrics.Facebook.followers,12583);
 assert.equal(november.competitors[0].profile,'perfil personalizado');
 assert.deepEqual(november.competitors[1],month.competitors[1]);
 const cinoy=november.competitors.find(item=>item.name==='Cinoy')!;
 const shockLight=november.competitors.find(item=>item.name==='Shock Light')!;
 assert.deepEqual([cinoy.followers.Facebook,cinoy.total,shockLight.followers.TikTok,shockLight.total],[392,16472,11,24939]);
 assert.equal(month.competitors[0].date,collected24.referenceDate);
 assert.deepEqual(refreshNovemberUpdate(result),result);
});

import update27 from '../lib/update-2026-11-27.json';
test('migra a versão de 25/11 preservando edições e incluindo os dois novos registros',()=>{
 const saved=importedData(), month=saved.months.find(m=>m.month==='2026-11')!;
 month.date='2026-11-25';month.updatedAt='2026-11-25T12:00:00Z';
 month.metrics=structuredClone(update27.baseline);
 month.metrics.Instagram.views=123456;
 const result=refreshNovemberUpdate(saved), updated=result.months.find(m=>m.month==='2026-11')!;
 assert.equal(updated.date,'2026-11-27');
 assert.equal(updated.metrics.Facebook.followers,12583);
 assert.equal(updated.metrics.Instagram.views,123456);
 assert.equal(updated.metrics.Instagram.reach,37100);
 assert.deepEqual(updated.posts,month.posts);
 assert.deepEqual(updated.competitors,month.competitors);
 assert.deepEqual(refreshNovemberUpdate(result),result);
 assert.equal(month.metrics.Facebook.followers,12649);
 for(const row of update27.observations) assert.deepEqual(observations.find(r=>r.date===row.date),row);
 assert.deepEqual(refreshNovemberUpdate(importedData()),importedData());
});

test('registra dezembro e aplica as medições de novembro a dados existentes uma só vez',()=>{
 const saved=structuredClone(baseline25) as Data;
 const november=saved.months.find(month=>month.month==='2026-11')!;
 november.posts[0].media='/minha-miniatura.png';
 const result=refreshImportedData(saved);
 const december=result.months.find(month=>month.month==='2026-12')!;
 const posts=result.months.find(month=>month.month==='2026-11')!.posts;
 assert.equal(december.date,'2026-12-10');
 assert.equal(december.complete,false);
 assert.deepEqual(networks.map(network=>december.metrics[network].followers),[12505,1533,1401,829]);
 assert.equal(total(december),16268);
 assert.equal(posts.length,19);
 assert.equal(posts[0].media,'/minha-miniatura.png');
 assert.equal(posts[0].networkMetrics?.Instagram?.reach,593);
 assert.equal(posts.at(-1)!.measuredAt,'2026-12-07');
 assert.equal(result.allTimePostViews,2211917);
 assert.deepEqual(december.posts.map(post=>[post.totalViews,post.totalLikes,post.totalComments]),[[1175,33,4],[1600,38,6],[659,13,0]]);
 assert.equal(december.competitors.length,15);
 const uppertech=december.competitors.find(item=>item.name==='Uppertech')!;
 assert.deepEqual(uppertech.followers,{Instagram:64700,Facebook:0,TikTok:622,YouTube:59});
 assert.equal(uppertech.total,65381);
 assert.equal(uppertech.followerDates?.Instagram,'2026-12-10');
 const cinoy=december.competitors.find(item=>item.name==='Cinoy')!;
 assert.equal(cinoy.followers.Facebook,391);
 assert.equal(cinoy.total,16571);
 assert.equal(cinoy.followerDates?.Facebook,'2026-12-10');
 const shock=december.competitors.find(item=>item.name==='Shock Light')!;
 assert.equal(shock.followers.YouTube,1260);
 assert.equal(shock.total,24571);
 assert.equal(shock.followerDates?.YouTube,'2026-11-25');
 const savedDecember=structuredClone(result);
 const savedUppertech=savedDecember.months.at(-1)!.competitors.find(item=>item.name==='Uppertech')!;
 savedUppertech.followers.Instagram=null;
 savedUppertech.total=null;
 delete savedUppertech.followerDates?.Instagram;
 assert.deepEqual(refreshImportedData(savedDecember),result);
 savedUppertech.followers.Instagram=65000;
 savedUppertech.total=65681;
 savedUppertech.followerDates!.Instagram='2026-11-25';
 assert.deepEqual(refreshImportedData(savedDecember),result);
 assert.equal(december.competitors.find(item=>item.name==='ASX')!.total,67900);
 assert.deepEqual(refreshImportedData(result),result);
 assert.equal(observations.at(-1)!.values['TikTok · Views'],108500);
});
