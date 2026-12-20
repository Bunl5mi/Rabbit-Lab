import {isLocalImage} from '../../studio/core/images.js';
import {fontOptions} from '../../studio/core/fonts.js';
import {wereadRanks,wereadBadges} from './assets.js';

export const uid=()=>globalThis.crypto?.randomUUID?.()||'wr_'+Date.now()+'_'+Math.random().toString(36).slice(2);
export const str=v=>typeof v==='string'?v:typeof v==='number'&&Number.isFinite(v)?String(v):'';
export const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
export function numberText(value,integer=true,max=1000000000){
 const text=str(value).trim().replace(/[,，\s]/g,'');if(!text)return '';
 const n=Number(text);if(!Number.isFinite(n))return '';
 return String(Math.min(max,Math.max(0,integer?Math.floor(n):n)));
}
export function month(){const n=new Date();return n.getFullYear()+'年'+(n.getMonth()+1)+'月出版';}
export function newReview(){return {id:uid(),roleId:'',roleSync:'',avatar:'',name:'',status:'',body:'',bodyHtml:'',like:'',comment:''};}
export function newTag(){return {id:uid(),name:'',count:''};}
export function rating(d){
 const counts=[d.good,d.average,d.bad].map(v=>Number(numberText(v))||0);
 const total=counts.reduce((a,b)=>a+b,0);
 return {counts,total,score:total?(counts[0]/total*100).toFixed(1):''};
}
export function rollTag(tag,total){
 if(!total||!tag.name.trim())return tag;
 const max=Math.max(1,Math.min(60,Math.floor(total*.04)));
 return {...tag,count:String(1+Math.floor(Math.random()*Math.random()*max))};
}
export function rollRating(d){
 const total=80+Math.floor(Math.random()*1721);
 const rate=.82+Math.random()*.17;
 const good=Math.min(total,Math.ceil(total*rate));
 const rest=total-good;
 const limit=Math.min(rest,Math.floor(total*.008));
 const bad=Math.floor(Math.random()*Math.random()*(limit+1));
 return {good:String(good),average:String(rest-bad),bad:String(bad),tags:d.tags.map(t=>rollTag(t,total))};
}
export function readingTime(d){
 const h=numberText(d.hours),m=numberText(d.minutes);
 const time=h===''&&m===''?35:(Number(h)||0)*60+(Number(m)||0);
 return {hours:Math.floor(time/60),minutes:time%60};
}
export const defaults={
 title:'钟塔里住着昨天',author:'[莓]兔丽叶',translator:'栗栗',description:'兔子误入一座没有入口的钟塔，发现里面收藏着无数个“昨天”。昨天的雨停在半空，昨天的花还没有凋谢。',
 cover:'',rank:'飙升榜',todayReading:'536',readers:'10.3',friends:'1 个朋友在读',hours:'2',minutes:'26',progress:'45',words:'19.8',publish:'',publishSync:true,publisher:'兔兔小屋',
 showRating:true,badge:'好评如潮',good:'101',average:'13',bad:'0',
 tags:[{id:'tag1',name:'治愈',count:'1'},{id:'tag2',name:'感人',count:'1'},{id:'tag3',name:'推理',count:'2'},{id:'tag4',name:'想当兔兔侠',count:'1'}],
 reviews:[{id:'review1',roleId:'',roleSync:'',avatar:'',name:'兔兔',status:'',like:'5',comment:'',body:'我最喜欢的，是小兔子并非一个天生勇敢的勇士。它也喜欢这里的莓果派，舍不得温暖的小屋，更害怕失去那些真心对它好、却又参与了这一切的人。对它而言，视而不见并不需要做什么坏事，只需要回家，关好门，像昨天一样生活。可它已经知道，自己的“像昨天一样”，意味着另一些人的苦难也要像昨天一样。',bodyHtml:''}],
 font:'system',bookFont:'original',numberFont:'independent',size:13,weight:'400',line:1.55,gap:.4,tracking:0,align:'left',autoHeight:true,height:932
};
function normalizeList(list,review){
 const seen=new Set();if(!Array.isArray(list))return [];
 return list.filter(item=>item&&typeof item==='object').map(item=>{
  const result=review?newReview():newTag();
  for(const key of Object.keys(result)){if(typeof item[key]==='string')result[key]=item[key];}
  if(!/^[a-zA-Z0-9_-]{1,100}$/.test(result.id)||seen.has(result.id))result.id=uid();
  seen.add(result.id);
  if(review){
   result.avatar=isLocalImage(result.avatar)?result.avatar:'';
   result.like=numberText(result.like);result.comment=numberText(result.comment);
  }else result.count=numberText(result.count);
  return result;
 });
}
export function normalize(data){
 const d={...data};
 d.cover=isLocalImage(d.cover)?d.cover:'';
 d.rank=Object.hasOwn(wereadRanks,d.rank)?d.rank:'飙升榜';
 d.badge=Object.hasOwn(wereadBadges,d.badge)?d.badge:'神作';
 for(const key of ['todayReading','hours','minutes','good','average','bad'])d[key]=numberText(d[key]);
 for(const key of ['readers','words'])d[key]=numberText(d[key],false);
 d.progress=numberText(d.progress,false,100);
 d.reviews=normalizeList(d.reviews,true);d.tags=normalizeList(d.tags,false);
 d.font=fontOptions.some(([key])=>key===d.font)?d.font:'system';
 d.bookFont=d.bookFont==='follow'?'follow':'original';
 d.numberFont=d.numberFont==='follow'?'follow':'independent';
 d.size=clamp(d.size,8,30,13);d.line=clamp(d.line,1,3,1.55);d.gap=clamp(d.gap,0,3,.4);
 d.tracking=clamp(d.tracking,-1,5,0);d.height=clamp(d.height,320,1600,932);
 if(!['left','center','right','justify'].includes(d.align))d.align='left';
 return d;
}
