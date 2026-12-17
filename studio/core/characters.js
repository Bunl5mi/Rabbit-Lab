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

export function characterValues(entry){
 return {roleId:entry.id,...profile(entry)};
}
