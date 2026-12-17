export function createState(id,defaults,onStatus){
 const key='rabbitLabDraft:v1:'+id;
 let data={...defaults},past=[],future=[],lastKey='',lastTime=0,timer=null;
 let blocked=false;
 try{
  const raw=localStorage.getItem(key);
  if(raw){
   const saved=JSON.parse(raw);
   for(const k of Object.keys(defaults)){if(typeof saved?.[k]===typeof defaults[k])data[k]=saved[k];}
   onStatus('测试草稿已恢复');
  }
 }catch(e){blocked=true;onStatus('草稿读取失败 · 暂存内存');}
 function save(){
  clearTimeout(timer);timer=null;
  if(blocked)return;
  try{localStorage.setItem(key,JSON.stringify(data));onStatus('测试草稿已保存');}
  catch(e){onStatus('未能保存 · 请勿关闭');}
 }
 function queue(){
  if(blocked)return;
  clearTimeout(timer);onStatus('正在保存…');timer=setTimeout(save,300);
 }
 function set(k,v,merge=false){
  if(!Object.hasOwn(defaults,k)||Object.is(data[k],v))return;
  const now=Date.now();
  const gesture=typeof merge==='symbol';
  const group=gesture?merge:merge?k:'';
  if(!group||lastKey!==group||(!gesture&&now-lastTime>700)){past.push({...data});if(past.length>40)past.shift();}
  lastKey=group;lastTime=now;future=[];data={...data,[k]:v};queue();
 }
 function patch(values){
  const changes={};
  for(const [k,v] of Object.entries(values)){
   if(!Object.hasOwn(defaults,k)||typeof v!==typeof defaults[k]||Object.is(data[k],v))continue;
   changes[k]=v;
  }
  if(!Object.keys(changes).length)return false;
  past.push({...data});if(past.length>40)past.shift();
  data={...data,...changes};future=[];lastKey='';lastTime=0;queue();return true;
 }
 function setBody(body,bodyHtml,merge=false){
  if(!Object.hasOwn(defaults,'bodyHtml'))return;
  if(data.body===body&&data.bodyHtml===bodyHtml)return;
  const now=Date.now();
  if(!merge||lastKey!=='__body'||now-lastTime>700){past.push({...data});if(past.length>40)past.shift();}
  data={...data,body,bodyHtml};future=[];lastKey=merge?'__body':'';lastTime=now;queue();
 }
 function move(from,to){
  if(!from.length)return;
  to.push({...data});data=from.pop();lastKey='';queue();
 }
 return {get data(){return data;},set,patch,setBody,undo:()=>move(past,future),redo:()=>move(future,past),get canUndo(){return past.length>0;},get canRedo(){return future.length>0;},flush(){if(timer!==null)save();}};
}