import {localRoleEdit} from './role-sync.js?v=sync-121a545';

export function createState(id,defaults,onStatus,normalize,storage=null){
 function immutable(value){
  if(!value||typeof value!=='object'||Object.isFrozen(value))return value;
  const copy=Array.isArray(value)?value.map(immutable):Object.fromEntries(Object.entries(value).map(([k,v])=>[k,immutable(v)]));
  return Object.freeze(copy);
 }
 function matches(k,v){return Object.hasOwn(defaults,k)&&(Array.isArray(defaults[k])?Array.isArray(v):typeof v===typeof defaults[k]);}
 const key='rabbitLabDraft:v1:'+id;
 let data=Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,immutable(v)])),past=[],future=[],lastKey='',lastTime=0,timer=null;
 let blocked=false;
 let dirty=false,writing=null,serial=0;
 function restore(saved){
  const restored={...data};
  for(const k of Object.keys(defaults)){if(matches(k,saved?.[k]))restored[k]=saved[k];}
  const clean=typeof normalize==='function'?normalize(restored):restored;
  data=immutable(clean);
 }
 if(storage){
  if(storage.data){restore(storage.data);onStatus('本机草稿已恢复');}
 }else{
  try{const raw=localStorage.getItem(key);if(raw){restore(JSON.parse(raw));onStatus('本机草稿已恢复');}}
  catch{blocked=true;onStatus('草稿读取失败 · 暂存内存');}
 }
 function save(){
  clearTimeout(timer);timer=null;
  if(blocked)return Promise.resolve(false);
  if(writing)return writing.then(ok=>ok&&dirty?save():ok);
  if(!dirty)return Promise.resolve(true);
  const snapshot=data,version=serial;
  if(!storage){
   try{localStorage.setItem(key,JSON.stringify(snapshot));dirty=false;onStatus('本机草稿已保存');return Promise.resolve(true);}
   catch{onStatus('未能保存 · 请勿关闭');return Promise.resolve(false);}
  }
  writing=Promise.resolve().then(()=>storage.save(snapshot)).then(()=>{
   if(serial===version){dirty=false;onStatus(storage.work?'作品已保存':'本机草稿已保存');}
   return true;
  }).catch(error=>{
   onStatus('未能保存 · '+(error?.message||'请勿关闭'));return false;
  }).finally(()=>{writing=null;});
  return writing;
 }
 async function flush(){
  clearTimeout(timer);timer=null;
  if(blocked)return false;
  while(writing||dirty){if(!await save())return false;}
  return true;
 }
 function queue(){
  if(blocked)return;
  serial++;dirty=true;
  clearTimeout(timer);onStatus('正在保存…');timer=setTimeout(save,300);
 }
 function set(k,v,merge=false,mergeKey=''){
  if(!matches(k,v)||Object.is(data[k],v))return;
  v=immutable(v);
  const now=Date.now();
  const gesture=typeof merge==='symbol';
  const group=gesture?merge:merge?(mergeKey||k):'';
  if(!group||lastKey!==group||(!gesture&&now-lastTime>700)){past.push({...data});if(past.length>40)past.shift();}
  const values=['tweet','douban'].includes(id)?localRoleEdit(data,{[k]:v}):{[k]:v};
  lastKey=group;lastTime=now;future=[];data={...data,...values};queue();
 }
 function patch(values){
  if(['tweet','douban'].includes(id))values=localRoleEdit(data,values);
  const changes={};
  for(const [k,v] of Object.entries(values)){
   if(!matches(k,v)||Object.is(data[k],v))continue;
   changes[k]=immutable(v);
  }
  if(!Object.keys(changes).length)return false;
  past.push({...data});if(past.length>40)past.shift();
  data={...data,...changes};future=[];lastKey='';lastTime=0;queue();return true;
 }
 function setBody(body,bodyHtml,merge=false,textKey='body',htmlKey='bodyHtml'){
  if(textKey&&typeof textKey==='object'){
   const {list,id}=textKey;
   if(typeof list!=='string'||!Object.hasOwn(defaults,list)||!Array.isArray(data[list])||typeof id!=='string'||!id)return;
   if(typeof body!=='string'||typeof bodyHtml!=='string')return;
   const index=data[list].findIndex(item=>item&&item.id===id);
   if(index<0)return;
   const item=data[list][index];
   if(item.body===body&&item.bodyHtml===bodyHtml)return;
   const next=data[list].slice();next[index]={...item,body,bodyHtml};
   set(list,next,merge,'__rich_list__'+list+'__'+id);
   return;
  }
  if(textKey===htmlKey||!matches(textKey,body)||!matches(htmlKey,bodyHtml))return;
  if(data[textKey]===body&&data[htmlKey]===bodyHtml)return;
  const now=Date.now();
  const group='__rich__'+textKey+'__'+htmlKey;
  if(!merge||lastKey!==group||now-lastTime>700){past.push({...data});if(past.length>40)past.shift();}
  data={...data,[textKey]:body,[htmlKey]:bodyHtml};future=[];lastKey=group;lastTime=now;queue();
 }
 function rebase(transform,persist=false){
  if(typeof transform!=='function')return false;
  const convert=snapshot=>{
   const next=transform(snapshot);
   return next===snapshot?snapshot:immutable(next);
  };
  const next=convert(data);
  past=past.map(convert);future=future.map(convert);
  const changed=next!==data;
  if(changed){
   data=next;lastKey='';lastTime=0;
   if(persist||dirty||writing)queue();
  }
  return changed;
 }
 function move(from,to){
  if(!from.length)return;
  to.push({...data});data=from.pop();lastKey='';queue();
 }
 return {get data(){return data;},set,patch,setBody,rebase,undo:()=>move(past,future),redo:()=>move(future,past),get canUndo(){return past.length>0;},get canRedo(){return future.length>0;},flush,get dirty(){return dirty;}};
}