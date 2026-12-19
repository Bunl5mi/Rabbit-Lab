import {isLocalImage} from './images.js';

const KEY='rabbitLabCharacters:v1';

function profile(data){
 return {
  name:typeof data.name==='string'?data.name.trim():'',
  handle:typeof data.handle==='string'?data.handle.trim().replace(/^@+/,''):'',
  avatar:isLocalImage(data.avatar)?data.avatar:'',
  verified:data.verified===true
 };
}

export function getCharacters(){
 const raw=localStorage.getItem(KEY);
 if(!raw)return [];
 const entries=JSON.parse(raw);
 if(!Array.isArray(entries)||entries.some(item=>!item||typeof item.id!=='string'||!item.id||typeof item.name!=='string'))throw new Error('角色库数据异常');
 return entries.map(item=>({id:item.id,...profile(item),updatedAt:Number(item.updatedAt)||0})).sort((a,b)=>b.updatedAt-a.updatedAt);
}

function writeCharacters(list){
 localStorage.setItem(KEY,JSON.stringify(list));
}

export function saveCharacter(data,id=''){
 const list=getCharacters();
 const value=profile(data);
 if(!value.name)throw new Error('请先填写用户名');
 const index=list.findIndex(item=>item.id===id);
 if(id&&index<0)throw new Error('角色已不存在');
 const entry={...value,id:id||(globalThis.crypto?.randomUUID?.()||'role_'+Date.now()+'_'+Math.random().toString(36).slice(2)),updatedAt:Date.now()};
 if(index>=0)list[index]=entry;else list.unshift(entry);
 writeCharacters(list);return entry;
}

export function deleteCharacter(id){
 const list=getCharacters();
 if(!list.some(item=>item.id===id))throw new Error('角色已不存在');
 writeCharacters(list.filter(item=>item.id!==id));
}

export function validateBackupCharacters(entries){
 if(!Array.isArray(entries)||entries.length>5000)throw new Error('角色备份格式异常');
 const ids=new Set();
 return entries.map(item=>{
  if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.id!=='string'||!item.id||item.id.length>256||ids.has(item.id)||typeof item.name!=='string'||!item.name.trim())throw new Error('角色资料无效或重复');
  if(typeof item.handle!=='string'||typeof item.avatar!=='string'||typeof item.verified!=='boolean')throw new Error('角色字段不完整');
  if(item.avatar&&!isLocalImage(item.avatar))throw new Error('角色头像不是有效的本地图片');
  ids.add(item.id);
  return {id:item.id,...profile(item),updatedAt:Number.isFinite(item.updatedAt)?item.updatedAt:0};
 });
}
export function mergeBackupCharacters(entries){
 const incoming=validateBackupCharacters(entries);
 const list=getCharacters();const mapping=new Map();let added=0,skipped=0,conflicts=0;
 const same=(a,b)=>a.name===b.name&&a.handle===b.handle&&a.avatar===b.avatar&&a.verified===b.verified;
 for(const entry of incoming){
  const old=list.find(item=>item.id===entry.id);
  if(old&&same(old,entry)){mapping.set(entry.id,old.id);skipped++;continue;}
  if(old){
   const matching=list.find(item=>same(item,entry));
   if(matching){mapping.set(entry.id,matching.id);skipped++;continue;}
  }
  let id=entry.id;
  if(old){
   do{id=globalThis.crypto?.randomUUID?.()||'role_'+Date.now()+'_'+Math.random().toString(36).slice(2);}while(list.some(item=>item.id===id));
   conflicts++;
  }
  list.push({...entry,id});mapping.set(entry.id,id);added++;
 }
 if(added)writeCharacters(list);
 return {mapping,added,skipped,conflicts};
}
export function characterValues(entry){
 return {roleId:entry.id,...profile(entry)};
}
