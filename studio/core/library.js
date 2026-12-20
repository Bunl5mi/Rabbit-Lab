import {syncRole} from './role-sync.js?v=sync-121a545';

const DB='rabbitLabWorkLibrary';
const VERSION=1;
let opening=null;
export const draftKey=id=>'draft:'+id;
export const makeWorkId=()=>globalThis.crypto?.randomUUID?.()||'work_'+Date.now()+'_'+Math.random().toString(36).slice(2);
function connect(){
 if(opening)return opening;
 opening=new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB,VERSION);
  request.onupgradeneeded=()=>{
   const db=request.result;
   for(const name of ['documents','catalog','sessions','previous','migration'])if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:'id'});
  };
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
  request.onerror=()=>reject(request.error||new Error('本机数据库打开失败'));
  request.onblocked=()=>reject(new Error('请关闭其他工作室页面后重试'));
 }).catch(error=>{opening=null;throw error;});
 return opening;
}
async function transact(names,mode,run){
 const db=await connect();
 return new Promise((resolve,reject)=>{
  let result,failure=null;
  const tx=db.transaction(names,mode);
  const stores=Object.fromEntries(names.map(name=>[name,tx.objectStore(name)]));
  const done=value=>{result=value;};
  const fail=error=>{failure=error;try{tx.abort();}catch{}};
  tx.oncomplete=()=>resolve(result);
  tx.onabort=()=>reject(failure||tx.error||new Error('储存操作未完成'));
  tx.onerror=()=>{};
  try{run(stores,done,fail);}catch(error){fail(error);}
 });
}
function get(store,id){return transact([store],'readonly',(s,done)=>{const r=s[store].get(id);r.onsuccess=()=>done(r.result||null);});}
export const getDocument=id=>get('documents',id);
export const getPrevious=id=>get('previous',id);
export async function listWorks(){
 const items=await transact(['catalog'],'readonly',(s,done)=>{const r=s.catalog.getAll();r.onsuccess=()=>done(r.result);});
 return items.sort((a,b)=>b.updatedAt-a.updatedAt);
}
function description(data){
 const pieces=[data.notesTitle,data.title,data.sourceText,data.body,data.description,data.name];
 if(Array.isArray(data.blocks))for(const b of data.blocks.slice(0,4))pieces.push(b.body,b.text,b.title);
 return pieces.filter(x=>typeof x==='string'&&x.trim()).join(' · ').replace(/\s+/g,' ').slice(0,110);
}
function localImage(data){
 const values=[data.image,data.cover,data.media?.[0]?.src,data.avatar];
 if(Array.isArray(data.blocks))for(const b of data.blocks.slice(0,12))values.push(b.src,b.image,b.icon,b.items?.[0]?.image);
 return values.find(v=>typeof v==='string'&&/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(v))||'';
}
export async function thumbnail(data){
 const src=localImage(data);if(!src)return '';
 const canvas=document.createElement('canvas');
 try{
  const img=new Image();img.src=src;
  await new Promise((resolve,reject)=>{if(img.complete){if(img.naturalWidth)resolve();else reject();return;}img.onload=resolve;img.onerror=reject;});
  if(!img.naturalWidth||!img.naturalHeight)return '';
  const scale=Math.min(1,320/img.naturalWidth,240/img.naturalHeight);
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');if(!ctx)return '';
  ctx.fillStyle='#f6f5f6';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',.72);
 }catch{return '';}finally{canvas.width=1;canvas.height=1;}
}
function metadata(doc,thumb=''){
 return {id:doc.id,template:doc.template,name:doc.name,updatedAt:doc.updatedAt,favorite:!!doc.favorite,trashed:!!doc.trashed,summary:description(doc.data),thumb};
}
export async function readSession(template){
 const session=await get('sessions',template);
 if(session?.work){const doc=await getDocument(session.work);if(doc&&!doc.trashed&&doc.template===template)return doc;}
 return readDraft(template);
}
export async function readDraft(template){
 const id=draftKey(template);const existing=await getDocument(id);if(existing)return existing;
 const raw=localStorage.getItem('rabbitLabDraft:v1:'+template);
 let data=null;
 if(raw){data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('旧草稿格式异常');}
 const doc={id,template,name:'自动草稿',draft:true,revision:0,updatedAt:Date.now(),data};
 if(data){
  await transact(['documents'],'readwrite',(s,done)=>{const r=s.documents.get(id);r.onsuccess=()=>{if(!r.result)s.documents.add(doc);done(true);};});
  return await getDocument(id);
 }
 return doc;
}
export function selectDocument(doc){
 return transact(['sessions'],'readwrite',(s,done)=>{s.sessions.put({id:doc.template,work:doc.draft?'':doc.id});done(true);});
}
export async function createWork(template,name,data,options={}){
 if(!name.trim())throw new Error('请输入作品名称');
 const doc={id:makeWorkId(),template,name:name.trim().slice(0,100),data,draft:false,revision:1,updatedAt:Date.now(),favorite:false,trashed:false};
 const thumb=await thumbnail(data);
 await transact(['documents','catalog'],'readwrite',(s,done)=>{s.documents.add(doc);s.catalog.add(metadata(doc,thumb));done(true);});
 return doc;
}
export function writeDocument(doc,data,keepPrevious=false){
 return transact(['documents','catalog','previous'],'readwrite',(s,done,fail)=>{
  const r=s.documents.get(doc.id);
  r.onsuccess=()=>{
   try{
    const old=r.result;
    if(!old&&!doc.draft){fail(new Error('作品不存在，请先另存'));return;}
    if(old?.trashed){fail(new Error('作品已移入回收站'));return;}
    if((old?.revision||0)!==(doc.revision||0)){fail(new Error('作品已在其他页面更新'));return;}
    if(keepPrevious&&old?.data&&!doc.draft)s.previous.put({...old});
    const next={...(old||doc),data,revision:(old?.revision||0)+1,updatedAt:Date.now()};
    s.documents.put(next);
    if(!next.draft){const c=s.catalog.get(next.id);c.onsuccess=()=>{const thumb=localImage(old?.data||{})===localImage(data)?c.result?.thumb||'':'';s.catalog.put(metadata(next,thumb));};}
    done(next);
   }catch(error){fail(error);}
  };
 });
}
export async function updateThumbnail(id){
 const doc=await getDocument(id);if(!doc||doc.draft||doc.trashed)return;
 const thumb=await thumbnail(doc.data);if(!thumb)return;
 await transact(['catalog','documents'],'readwrite',(s,done)=>{const r=s.documents.get(id);r.onsuccess=()=>{if(r.result&&r.result.revision===doc.revision)s.catalog.put(metadata(r.result,thumb));done(true);};});
}
export function updateWork(id,patch){
 return transact(['documents','catalog','sessions'],'readwrite',(s,done,fail)=>{
  const r=s.documents.get(id);r.onsuccess=()=>{
   const old=r.result;if(!old||old.draft){fail(new Error('找不到作品'));return;}
   const next={...old};
   if(typeof patch.name==='string'&&patch.name.trim())next.name=patch.name.trim().slice(0,100);
   if(typeof patch.favorite==='boolean')next.favorite=patch.favorite;
   if(typeof patch.trashed==='boolean')next.trashed=patch.trashed;
   s.documents.put(next);
   const c=s.catalog.get(id);c.onsuccess=()=>s.catalog.put(metadata(next,c.result?.thumb||''));
   if(next.trashed){const a=s.sessions.get(next.template);a.onsuccess=()=>{if(a.result?.work===id)s.sessions.put({id:next.template,work:''});};}
   done(next);
  };
 });
}
export function eraseWork(id){
 return transact(['documents','catalog','previous'],'readwrite',(s,done,fail)=>{
  const r=s.documents.get(id);r.onsuccess=()=>{
   if(!r.result?.trashed||r.result.draft){fail(new Error('仅可清除回收站作品'));return;}
   s.documents.delete(id);s.catalog.delete(id);s.previous.delete(id);done(true);
  };
 });
}
export async function importWikiEntries(entries){
 let count=0;
 for(const old of entries){
  if(!old?.id||!old.data||typeof old.data!=='object')continue;
  const key='wiki:'+old.id;
  if(await get('migration',key))continue;
  const doc={id:makeWorkId(),template:'wiki',name:String(old.name||old.data.title||'未命名词条').slice(0,100),data:{...old.data,entryId:''},draft:false,revision:1,updatedAt:Number(old.updatedAt)||Date.now(),favorite:false,trashed:false};
  const thumb=await thumbnail(doc.data);
  const added=await transact(['documents','catalog','migration'],'readwrite',(s,done)=>{
   const r=s.migration.get(key);r.onsuccess=()=>{if(r.result){done(false);return;}s.documents.add(doc);s.catalog.add(metadata(doc,thumb));s.migration.add({id:key,work:doc.id});done(true);};
  });if(added)count++;
 }
 return count;
}
export function snapshotLibrary(templateIds,append){
 return transact(['documents','previous','sessions'],'readonly',(s,done,fail)=>{
  const drafts=new Set();
  const sessions=s.sessions.getAll();
  sessions.onsuccess=()=>{
   const cursor=s.documents.openCursor();
   cursor.onsuccess=()=>{
    try{
     const c=cursor.result;
     if(!c){
      for(const template of templateIds){
       if(drafts.has(template))continue;
       const raw=localStorage.getItem('rabbitLabDraft:v1:'+template);
       if(!raw)continue;
       const data=JSON.parse(raw);
       if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('旧草稿格式异常：'+template);
       append({id:draftKey(template),template,name:'自动草稿',draft:true,revision:0,updatedAt:0,data},null);
      }
      done(sessions.result);return;
     }
     const doc=c.value;
     if(doc.draft){drafts.add(doc.template);append(doc,null);c.continue();return;}
     const history=s.previous.get(doc.id);
     history.onsuccess=()=>{
      try{append(doc,history.result||null);c.continue();}catch(error){fail(error);}
     };
    }catch(error){fail(error);}
   };
  };
 });
}
function sameBackupDocument(a,b){
 if(!a||!b||a.template!==b.template)return false;
 if(!b.draft&&(a.name!==b.name||!!a.favorite!==!!b.favorite||!!a.trashed!==!!b.trashed))return false;
 return JSON.stringify(a.data)===JSON.stringify(b.data);
}
export function mergeBackupDocument(source,previous,marker){
 return transact(['documents','catalog','previous','migration'],'readwrite',(s,done,fail)=>{
  const protectedRun=fn=>()=>{try{fn();}catch(error){fail(error);}};
  const checked=s.migration.get(marker);
  checked.onsuccess=protectedRun(()=>{
   const linked=checked.result?.work;
   const inspectOriginal=()=>{
    const r=s.documents.get(source.id);
    r.onsuccess=protectedRun(()=>{
     const old=r.result;
     const add=()=>{
      const conflict=!!old||source.draft;
      const id=conflict?makeWorkId():source.id;
      const suffix=source.draft?' · 恢复草稿':conflict?' · 恢复副本':'';
      const name=source.name.slice(0,100-suffix.length)+suffix;
      const doc={id,template:source.template,name,data:source.data,draft:false,revision:1,updatedAt:source.updatedAt||Date.now(),favorite:!!source.favorite,trashed:!!source.trashed};
      s.documents.add(doc);s.catalog.add(metadata(doc));
      if(previous)s.previous.add({id,template:doc.template,name:previous.name||name,data:previous.data,draft:false,revision:1,updatedAt:previous.updatedAt||doc.updatedAt,favorite:!!previous.favorite,trashed:!!previous.trashed});
      s.migration.put({id:marker,work:id});
      done({id,kind:source.draft?'draft':conflict?'copy':'added'});
     };
     if(!sameBackupDocument(old,source)){add();return;}
     if(!previous){done({id:old.id,kind:'skipped'});return;}
     const h=s.previous.get(old.id);
     h.onsuccess=protectedRun(()=>{
      if(sameBackupDocument(h.result,previous)){done({id:old.id,kind:'skipped'});return;}
      add();
     });
    });
   };
   if(!linked){inspectOriginal();return;}
   const existing=s.documents.get(linked);
   existing.onsuccess=protectedRun(()=>{
    if(existing.result){done({id:linked,kind:'skipped'});return;}
    inspectOriginal();
   });
  });
 });
}
export async function preserveRoleBeforeErase(role,active=null){
 if(!role?.id||!role.trashed)throw new Error('角色状态不正确');
 for(const template of ['tweet','weread','douban','wiki']){
  const existing=await getDocument(draftKey(template));
  if(!existing&&localStorage.getItem('rabbitLabDraft:v1:'+template))await readDraft(template);
 }
 return transact(['documents','previous','catalog'],'readwrite',(s,done,fail)=>{
  let current=null,count=0;
  const visit=(store,history,finish)=>{
   const request=store.openCursor();
   request.onsuccess=()=>{
    try{
     const cursor=request.result;
     if(!cursor){finish();return;}
     const doc=cursor.value;
     const isCurrent=!history&&active&&doc.id===active.id;
     if(isCurrent&&(doc.revision||0)!==(active.revision||0))throw new Error('当前作品已在其他页面更新，请重新打开后再删除角色');
     if(!['tweet','weread','douban','wiki'].includes(doc.template)||!doc.data){cursor.continue();return;}
     const data=syncRole(doc.template,doc.data,role,true);
     if(data===doc.data){cursor.continue();return;}
     const next={...doc,data,revision:(doc.revision||0)+1};
     cursor.update(next);
     if(isCurrent)current=next;
     if(!history){
      count++;
      if(!doc.draft){
       const c=s.catalog.get(doc.id);
       c.onsuccess=()=>{
        try{const thumb=localImage(doc.data)===localImage(data)?c.result?.thumb||'':'';s.catalog.put(metadata(next,thumb));}
        catch(error){fail(error);}
       };
      }
     }
     cursor.continue();
    }catch(error){fail(error);}
   };
  };
  visit(s.documents,false,()=>visit(s.previous,true,()=>done({current,count})));
 });
}
export function storageMessage(error){
 if(error?.name==='QuotaExceededError')return '本机空间不足，未能保存';
 if(error?.name==='SecurityError')return '浏览器不允许本机储存';
 return error?.message||'本机储存失败';
}
