import {isLocalImage} from './images.js';

const LEGACY='rabbitLabCharacters:v1';
const DB='rabbitLabCharacterLibrary';
const LIMIT=5000;
let opening=null;
const uid=()=>globalThis.crypto?.randomUUID?.()||'role_'+Date.now()+'_'+Math.random().toString(36).slice(2);
const text=v=>typeof v==='string'?v.trim():'';
function profile(data){
 return {name:text(data?.name),english:text(data?.english),handle:text(data?.handle).replace(/^@+/,''),avatar:isLocalImage(data?.avatar)?data.avatar:'',verified:data?.verified===true,note:text(data?.note)};
}
function validId(id){return typeof id==='string'&&!!id&&id.length<=256&&!['__proto__','constructor','prototype'].includes(id);}
function normalize(item){
 return {id:item.id,...profile(item),favorite:item.favorite===true,trashed:item.trashed===true,updatedAt:Number.isFinite(item.updatedAt)?item.updatedAt:0,revision:Number.isSafeInteger(item.revision)&&item.revision>0?item.revision:1};
}
function transact(db,mode,run){
 return new Promise((resolve,reject)=>{
  let value,error;
  const tx=db.transaction(['characters','meta'],mode);
  const store=tx.objectStore('characters'),meta=tx.objectStore('meta');
  const fail=e=>{error=e;try{tx.abort();}catch{}};
  const guard=fn=>()=>{try{fn();}catch(e){fail(e);}};
  tx.oncomplete=()=>resolve(value);
  tx.onabort=()=>reject(error||tx.error||new Error('角色储存未完成'));
  tx.onerror=()=>{};
  try{run(store,meta,v=>{value=v;},guard,fail);}catch(e){fail(e);}
 });
}
async function migrate(db){
 return transact(db,'readwrite',(store,meta,done,guard)=>{
  const check=meta.get('legacy:v1');
  check.onsuccess=guard(()=>{
   if(check.result){done(true);return;}
   const raw=localStorage.getItem(LEGACY);
   const old=raw?JSON.parse(raw):[];
   if(!Array.isArray(old)||old.length>LIMIT)throw new Error('旧角色库格式异常，原资料已保留');
   const seen=new Set();
   for(const item of old){
    if(!item||!validId(item.id)||seen.has(item.id)||!text(item.name)||(item.avatar&&!isLocalImage(item.avatar)))throw new Error('旧角色资料异常，原资料已保留');
    seen.add(item.id);
    const entry=normalize(item);
    const existing=store.get(entry.id);
    existing.onsuccess=guard(()=>{if(!existing.result)store.add(entry);});
   }
   meta.put({id:'legacy:v1',count:old.length,at:Date.now()});done(true);
  });
 });
}
function connect(){
 if(opening)return opening;
 opening=new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB,1);
  request.onupgradeneeded=()=>{
   const db=request.result;
   if(!db.objectStoreNames.contains('characters'))db.createObjectStore('characters',{keyPath:'id'});
   if(!db.objectStoreNames.contains('meta'))db.createObjectStore('meta',{keyPath:'id'});
  };
  request.onerror=()=>reject(request.error||new Error('角色库打开失败'));
  request.onblocked=()=>reject(new Error('请关闭其他工作室页面后重试'));
  request.onsuccess=async()=>{
   const db=request.result;db.onversionchange=()=>{db.close();opening=null;};
   try{await migrate(db);resolve(db);}catch(e){db.close();reject(e);}
  };
 }).catch(e=>{opening=null;throw e;});
 return opening;
}
export function characterError(e){
 if(e?.name==='QuotaExceededError')return '本机储存空间不足，角色未保存';
 if(e?.name==='SecurityError')return '浏览器暂时不允许使用本机储存';
 return e?.message||'角色库操作失败，请稍后重试';
}
export async function getCharacters(includeTrash=false){
 const db=await connect();
 const all=await transact(db,'readonly',(store,meta,done,guard)=>{
  const r=store.getAll();r.onsuccess=guard(()=>done(r.result));
 });
 return all.filter(x=>includeTrash||!x.trashed).sort((a,b)=>Number(b.favorite)-Number(a.favorite)||b.updatedAt-a.updatedAt);
}
export async function getCharacter(id){
 if(!validId(id))return null;
 const db=await connect();
 return transact(db,'readonly',(store,meta,done,guard)=>{const r=store.get(id);r.onsuccess=guard(()=>done(r.result||null));});
}
export async function saveCharacter(data,id='',revision=null){
 const db=await connect();
 return transact(db,'readwrite',(store,meta,done,guard)=>{
  const commit=old=>{
   if(id&&(!old||old.trashed))throw new Error('角色已不存在或已移入回收站');
   if(old&&revision!==null&&old.revision!==revision)throw new Error('角色资料已在其他页面更新，请重新打开');
   const merged={...(old||{}),...data};
   if(merged.avatar&&!isLocalImage(merged.avatar))throw new Error('请使用手机本地头像');
   const value=profile(merged);
   if(!value.name)throw new Error('请先填写角色名称');
   const entry={id:id||uid(),...value,favorite:merged.favorite===true,trashed:false,updatedAt:Date.now(),revision:(old?.revision||0)+1};
   if(old)store.put(entry);else store.add(entry);done(entry);
  };
  if(id){const r=store.get(id);r.onsuccess=guard(()=>commit(r.result));}
  else{const r=store.count();r.onsuccess=guard(()=>{if(r.result>=LIMIT)throw new Error('角色数量已达上限');commit(null);});}
 });
}
export async function changeCharacter(id,patch,revision=null){
 const db=await connect();
 return transact(db,'readwrite',(store,meta,done,guard)=>{
  const r=store.get(id);r.onsuccess=guard(()=>{
   const old=r.result;if(!old)throw new Error('找不到这个角色');
   if(revision!==null&&old.revision!==revision)throw new Error('角色资料已更新，请重新打开');
   const next={...old,revision:old.revision+1,updatedAt:Date.now()};
   if(typeof patch.favorite==='boolean')next.favorite=patch.favorite;
   if(typeof patch.trashed==='boolean')next.trashed=patch.trashed;
   store.put(next);done(next);
  });
 });
}
export const deleteCharacter=(id,revision=null)=>changeCharacter(id,{trashed:true},revision);
export async function eraseCharacter(id,revision){
 const db=await connect();
 return transact(db,'readwrite',(store,meta,done,guard)=>{
  const r=store.get(id);r.onsuccess=guard(()=>{
   if(!r.result?.trashed||r.result.revision!==revision)throw new Error('角色状态已变化，请重新打开');
   store.delete(id);done(true);
  });
 });
}
export function characterValues(entry){
 const p=profile(entry);return {roleId:entry.id,name:p.name,handle:p.handle,avatar:p.avatar,verified:p.verified};
}
export function validateBackupCharacters(entries){
 if(!Array.isArray(entries)||entries.length>LIMIT)throw new Error('角色备份数量异常');
 const ids=new Set();
 return entries.map(item=>{
  if(!item||typeof item!=='object'||Array.isArray(item)||!validId(item.id)||ids.has(item.id)||!text(item.name))throw new Error('角色资料无效或重复');
  if(typeof item.handle!=='string'||typeof item.avatar!=='string'||typeof item.verified!=='boolean')throw new Error('角色字段不完整');
  if(item.avatar&&!isLocalImage(item.avatar))throw new Error('角色头像不是有效的本地图片');
  for(const key of ['english','note'])if(item[key]!==undefined&&typeof item[key]!=='string')throw new Error('角色文字资料格式异常');
  for(const key of ['favorite','trashed'])if(item[key]!==undefined&&typeof item[key]!=='boolean')throw new Error('角色状态格式异常');
  ids.add(item.id);return normalize(item);
 });
}
export async function snapshotCharacters(append){
 const db=await connect();
 return transact(db,'readonly',(store,meta,done,guard)=>{
  let count=0;const cursor=store.openCursor();
  cursor.onsuccess=guard(()=>{
   const c=cursor.result;if(!c){done(count);return;}
   if(++count>LIMIT)throw new Error('角色数量超过备份上限');
   append(validateBackupCharacters([c.value])[0]);c.continue();
  });
 });
}
export async function mergeBackupCharacters(entries){
 const incoming=validateBackupCharacters(entries);
 const db=await connect();
 return transact(db,'readwrite',(store,meta,done,guard)=>{
  const mapping=new Map();let added=0,skipped=0,conflicts=0,index=0;
  const same=(a,b)=>['name','english','handle','avatar','verified','note','favorite','trashed'].every(k=>a[k]===b[k]);
  const counter=store.count();
  counter.onsuccess=guard(()=>{
   const total=counter.result;
   const next=()=>{
    if(index>=incoming.length){done({mapping,added,skipped,conflicts});return;}
    const item=incoming[index++];const r=store.get(item.id);
    r.onsuccess=guard(()=>{
     const old=r.result;
     const add=id=>{
      if(total+added>=LIMIT)throw new Error('合并后的角色数量超过上限');
      store.add({...item,id,revision:1});mapping.set(item.id,id);added++;next();
     };
     if(!old){add(item.id);return;}
     if(same(old,item)){mapping.set(item.id,old.id);skipped++;next();return;}
     const cursor=store.openCursor();
     cursor.onsuccess=guard(()=>{
      const c=cursor.result;
      if(!c){conflicts++;add(uid());return;}
      if(same(c.value,item)){mapping.set(item.id,c.value.id);skipped++;next();return;}
      c.continue();
     });
    });
   };
   next();
  });
 });
}
