export function createState(id,defaults,onStatus,normalize){
 function immutable(value){
  if(!value||typeof value!=='object'||Object.isFrozen(value))return value;
  const copy=Array.isArray(value)?value.map(immutable):Object.fromEntries(Object.entries(value).map(([k,v])=>[k,immutable(v)]));
  return Object.freeze(copy);
 }
 function matches(k,v){return Object.hasOwn(defaults,k)&&(Array.isArray(defaults[k])?Array.isArray(v):typeof v===typeof defaults[k]);}
 const key='rabbitLabDraft:v1:'+id;
 let data=Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,immutable(v)])),past=[],future=[],lastKey='',lastTime=0,timer=null;
 let blocked=false;
 try{
  const raw=localStorage.getItem(key);
  if(raw){
   const saved=JSON.parse(raw);
   const restored={...data};
   for(const k of Object.keys(defaults)){if(matches(k,saved?.[k]))restored[k]=saved[k];}
   const clean=typeof normalize==='function'?normalize(restored):restored;
   data=immutable(clean);
   onStatus('本机草稿已恢复');
  }
 }catch(e){blocked=true;onStatus('草稿读取失败 · 暂存内存');}
 function save(){
  clearTimeout(timer);timer=null;
  if(blocked)return;
  try{localStorage.setItem(key,JSON.stringify(data));onStatus('本机草稿已保存');}
  catch(e){onStatus('未能保存 · 请勿关闭');}
 }
 function queue(){
  if(blocked)return;
  clearTimeout(timer);onStatus('正在保存…');timer=setTimeout(save,300);
 }
 function set(k,v,merge=false,mergeKey=''){
  if(!matches(k,v)||Object.is(data[k],v))return;
  v=immutable(v);
  const now=Date.now();
  const gesture=typeof merge==='symbol';
  const group=gesture?merge:merge?(mergeKey||k):'';
  if(!group||lastKey!==group||(!gesture&&now-lastTime>700)){past.push({...data});if(past.length>40)past.shift();}
  lastKey=group;lastTime=now;future=[];data={...data,[k]:v};queue();
 }
 function patch(values){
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
 function move(from,to){
  if(!from.length)return;
  to.push({...data});data=from.pop();lastKey='';queue();
 }
 return {get data(){return data;},set,patch,setBody,undo:()=>move(past,future),redo:()=>move(future,past),get canUndo(){return past.length>0;},get canRedo(){return future.length>0;},flush(){if(timer!==null)save();}};
}