import {snapshotLibrary,mergeBackupDocument,storageMessage} from './library.js?v=sync-121a545';
import {linkedIds} from './role-sync.js?v=sync-121a545';
import {snapshotCharacters,validateBackupCharacters,mergeBackupCharacters} from './characters.js?v=roles-cf4faad';
import {readView} from './preferences.js';

const MAGIC='BUNNY-DOLL-BACKUP-1\n';
const MAGIC2='BUNNY-DOLL-BACKUP-2\n';
const MAX_RECORD=64*1024*1024;
const MAX_HEADER=16*1024*1024;
const CHUNK=2*1024*1024;
const MAX_COUNT=20000;
const TYPE='application/octet-stream';
const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const wait=()=>new Promise(resolve=>setTimeout(resolve,0));
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
function requireCrypto(){if(!globalThis.crypto?.subtle?.digest)throw new Error('当前浏览器不支持备份完整性检查，请使用 HTTPS 网页');}
async function digest(blob){return hex(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));}
async function integrity(blob,progress){
 requireCrypto();
 const hashes=[];
 for(let start=0;start<blob.size;start+=CHUNK){
  hashes.push(await digest(blob.slice(start,Math.min(start+CHUNK,blob.size))));
  progress?.(Math.min(100,Math.round((start+CHUNK)/blob.size*100)));
  if(hashes.length%8===0)await wait();
 }
 return digest(new Blob(['BunnyDoll-v1:',String(blob.size),':',hashes.join('')]));
}
function frame(value,limit=MAX_RECORD){
 const part=new Blob([JSON.stringify(value)],{type:'application/json'});
 if(!part.size||part.size>limit)throw new Error('单条工程或历史记录过大，暂时无法打包，请保留原作品');
 return new Blob([String(part.size).padStart(10,'0'),part]);
}
async function readFrame(blob,offset,limit=MAX_RECORD){
 if(offset+10>blob.size)throw new Error('备份文件不完整');
 const raw=await blob.slice(offset,offset+10).text();
 if(!/^\d{10}$/.test(raw))throw new Error('备份记录长度异常');
 const length=Number(raw);const start=offset+10;const end=start+length;
 if(!length||length>limit||end>blob.size)throw new Error('备份文件存在缺失或过大的记录');
 const part=blob.slice(start,end);
 let value;
 try{value=JSON.parse(await part.text());}catch{throw new Error('备份内容无法解析');}
 return {value,end,part};
}
function checkTree(value,level=0){
 if(level>36)throw new Error('备份内容层级异常');
 if(typeof value==='number'&&!Number.isFinite(value))throw new Error('备份包含无效数值');
 if(!value||typeof value!=='object')return;
 for(const [key,item] of Object.entries(value)){
  if(['__proto__','constructor','prototype'].includes(key))throw new Error('备份包含不允许的字段');
  if(typeof item==='string'){
   if(/^data:/i.test(item)&&!/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(item))throw new Error('备份含有不支持的嵌入资源');
   if(/html$/i.test(key)&&item){
    const t=document.createElement('template');t.innerHTML=item;
    if(t.content.querySelector('script,style,iframe,object,embed,svg,math,link,meta,base,form,input,button,video,audio,source,template'))throw new Error('富文本包含不支持的元素');
    for(const node of t.content.querySelectorAll('*')){
     for(const attr of node.attributes){
      const name=attr.name.toLowerCase();const text=attr.value;
      if(name.startsWith('on')||['href','xlink:href','srcset','srcdoc','formaction','action','poster','background','ping'].includes(name))throw new Error('富文本包含不安全的属性');
      if(name==='src'&&(node.tagName!=='IMG'||!/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(text)))throw new Error('正文图片不是有效的本地图片');
      if(name==='style'&&/(?:url\s*\(|expression\s*\(|@import|javascript:|\\)/i.test(text))throw new Error('富文本样式包含外部资源');
     }
    }
   }
  }else if(item&&typeof item==='object')checkTree(item,level+1);
 }
}
function validId(id){return typeof id==='string'&&!!id&&id.length<=256&&!['__proto__','constructor','prototype'].includes(id);}
function validateDocument(doc,templates,verify,history=false){
 if(!plain(doc)||!validId(doc.id)||!templates.has(doc.template)||!plain(doc.data)||typeof doc.name!=='string'||!doc.name.trim()||doc.name.length>100)throw new Error('备份中的作品资料不完整');
 if(typeof doc.draft!=='boolean'||(history&&doc.draft))throw new Error('备份中的草稿标识异常');
 if(doc.draft?doc.id!=='draft:'+doc.template:doc.id.startsWith('draft:'))throw new Error('备份中的作品编号异常');
 if(!Number.isFinite(doc.updatedAt)||doc.updatedAt<0||doc.updatedAt>8640000000000000)throw new Error('作品时间异常');
 for(const key of ['favorite','trashed'])if(doc[key]!==undefined&&typeof doc[key]!=='boolean')throw new Error('收藏或回收站标识异常');
 checkTree(doc.data);
 const entry=verify({format:'BunnyDollWork',version:1,template:doc.template,name:doc.name,data:doc.data},templates);
 if(!plain(entry.data))throw new Error('模板无法识别这份工程');
 return {...doc,name:entry.name,data:entry.data};
}
function remapRoles(value,mapping){
 if(!value||typeof value!=='object')return value;
 let result=value;
 if(typeof value.roleId==='string'&&value.roleId&&!mapping.has(value.roleId)&&value.roleSync){result={...value,roleId:'',roleSync:''};}
 for(const [key,item] of Object.entries(value)){
  const next=key==='roleId'&&typeof item==='string'&&mapping.has(item)?mapping.get(item):item&&typeof item==='object'?remapRoles(item,mapping):item;
  if(next!==item){if(result===value)result=Array.isArray(value)?value.slice():{...value};result[key]=next;}
 }
 return result;
}
function validateHeader(header,templates){
 if(!plain(header)||header.format!=='BunnyDollBackup'||![1,2].includes(header.version)||!Number.isInteger(header.count)||header.count<0||header.count>MAX_COUNT||!Number.isFinite(header.createdAt)||header.createdAt<0||header.createdAt>8640000000000000)throw new Error('备份版本或文件信息不正确');
 if(!Array.isArray(header.sessions)||header.sessions.length>templates.size||!plain(header.views))throw new Error('备份的编辑记录异常');
 if(header.version===2&&(!Number.isInteger(header.roleCount)||header.roleCount<0||header.roleCount>5000||!Array.isArray(header.characters)||header.characters.length))throw new Error('角色备份记录信息异常');
 const seen=new Set();
 for(const row of header.sessions){
  if(!plain(row)||!templates.has(row.id)||seen.has(row.id)||typeof row.work!=='string'||(row.work&&!validId(row.work)))throw new Error('模板编辑记录异常');
  seen.add(row.id);
 }
 if(header.last&&!templates.has(header.last))throw new Error('备份包含暂不支持的模板');
 checkTree(header.views);
 const views={};
 for(const [id,raw] of Object.entries(header.views)){
  if(!templates.has(id)||!plain(raw))throw new Error('工作室偏好格式异常');
  const clean={};
  for(const [key,min,max] of [['zoom',.5,1.5],['top',0,10000000],['left',0,100000],['inner',0,10000000],['tab',0,30],['height',0,1600]]){
   const n=raw[key];if(!Number.isFinite(n)||n<min||n>max)throw new Error('工作室视图参数异常');clean[key]=n;
  }
  views[id]=clean;
 }
 return {...header,views,characters:validateBackupCharacters(header.characters)};
}
export async function buildBackup(api,report){
 requireCrypto();
 if(!await api.flush())throw new Error('当前编辑内容尚未保存，请先使用「紧急导出当前内容」');
 if(api.storageReady&&!api.storageReady())throw new Error('当前正在使用旧版草稿，请先紧急导出当前内容');
 api.saveView?.();
 report('正在整理作品与草稿…');
 const ids=Array.from(api.templates.keys());
 const roleParts=[];
 report('正在整理公共角色库…');
 const roleCount=await snapshotCharacters(item=>{roleParts.push(frame(item));if(roleParts.length%10===0)report('正在整理第 '+roleParts.length+' 个角色…');});
 const views=Object.fromEntries(ids.map(id=>[id,readView(id)]));
 const parts=[];const stats={works:0,drafts:0,trash:0,history:0,favorites:0,roles:roleCount};
 const sessions=await snapshotLibrary(ids,(doc,previous)=>{
  if(!api.templates.has(doc.template))throw new Error('存在当前版本尚未注册的模板，已暂停备份');
  if(!doc.data)throw new Error('存在无法读取的工程，已暂停备份');
  if(parts.length>=MAX_COUNT)throw new Error('作品数量超过当前备份上限');
  const main=frame({doc,history:!!previous});
  const block=previous?new Blob([main,frame(previous)]):main;
  parts.push(block);
  if(doc.draft)stats.drafts++;else if(doc.trashed)stats.trash++;else stats.works++;
  if(doc.favorite)stats.favorites++;
  if(previous)stats.history++;
  if(parts.length%8===0)report('正在整理第 '+parts.length+' 份内容…');
 });
 const header={format:'BunnyDollBackup',version:2,createdAt:Date.now(),count:parts.length,characters:[],roleCount,sessions,views,last:api.template().id};
 validateHeader(header,api.templates);
 const body=new Blob([MAGIC2,frame(header,MAX_HEADER),...roleParts,...parts],{type:TYPE});
 roleParts.length=0;parts.length=0;
 const sum=await integrity(body,n=>report('正在生成完整性校验 · '+n+'%'));
 const blob=new Blob([body,sum],{type:TYPE});
 const date=new Date();
 const stamp=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')+'-'+String(date.getHours()).padStart(2,'0')+String(date.getMinutes()).padStart(2,'0');
 return {blob,name:'BunnyDoll-'+stamp+'.bunny',stats};
}
async function* records(archive,api,verify){
 const {body,header}=archive;let offset=archive.start;const ids=new Set();
 for(let i=0;i<header.count;i++){
  const start=offset;const record=await readFrame(body,offset);offset=record.end;
  if(!plain(record.value)||typeof record.value.history!=='boolean')throw new Error('作品记录格式错误');
  const doc=validateDocument(record.value.doc,api.templates,verify);
  if(ids.has(doc.id))throw new Error('备份中存在重复的作品编号');ids.add(doc.id);
  let previous=null;
  if(record.value.history){
   if(doc.draft)throw new Error('草稿历史记录异常');
   const old=await readFrame(body,offset);offset=old.end;
   previous=validateDocument(old.value,api.templates,verify,true);
   if(previous.id!==doc.id||previous.template!==doc.template)throw new Error('历史版本与作品不匹配');
  }
  yield {doc,previous,index:i+1,part:body.slice(start,offset)};
 }
 if(offset!==body.size)throw new Error('备份文件含有多余或无效记录');
}
export async function inspectBackup(file,api,verify,report){
 requireCrypto();
 if(!file||file.size<MAGIC.length+74)throw new Error('这不是完整的 Bunny Doll 备份');
 const magic=await file.slice(0,MAGIC.length).text();
 if(magic!==MAGIC&&magic!==MAGIC2)throw new Error('请选择 .bunny 完整备份。单份 JSON 请使用作品库的「导入」');
 const body=file.slice(0,file.size-64);const expected=await file.slice(-64).text();
 if(!/^[0-9a-f]{64}$/.test(expected))throw new Error('备份文件缺少完整性信息');
 const actual=await integrity(body,n=>report('正在检查文件完整性 · '+n+'%'));
 if(actual!==expected)throw new Error('备份文件已损坏或不完整，未写入本机');
 const first=await readFrame(body,MAGIC.length,MAX_HEADER);
 const header=validateHeader(first.value,api.templates);
 if((magic===MAGIC2?2:1)!==header.version)throw new Error('备份版本标识不一致');
 let start=first.end;
 if(header.version===2){
  const ids=new Set();
  for(let i=0;i<header.roleCount;i++){
   const role=await readFrame(body,start);start=role.end;
   const item=validateBackupCharacters([role.value])[0];
   if(ids.has(item.id))throw new Error('备份中存在重复的角色编号');
   ids.add(item.id);
   if(i%8===0){report('正在检查角色 · '+(i+1)+' / '+header.roleCount);await wait();}
  }
 }
 const archive={body,header,start,rolesStart:first.end};
 const stats={works:0,drafts:0,trash:0,history:0,favorites:0,roles:header.version===2?header.roleCount:header.characters.length};
 for await(const {doc,previous,index} of records(archive,api,verify)){
  if(doc.draft)stats.drafts++;else if(doc.trashed)stats.trash++;else stats.works++;
  if(doc.favorite)stats.favorites++;if(previous)stats.history++;
  report('正在检查工程 · '+index+' / '+header.count);
  if(index%4===0)await wait();
 }
 return {archive,stats};
}
export async function restoreBackup(archive,api,verify,report,preferences=false){
 if(!await api.flush())throw new Error('当前作品尚未保存，已暂停恢复');
 if(api.storageReady&&!api.storageReady())throw new Error('本机作品库暂不可用，已暂停恢复');
 const result={added:0,copy:0,draft:0,skipped:0,roles:0,roleSkipped:0,roleConflicts:0,views:0,viewFailed:0,processed:0,sessions:[]};
 try{
  report('正在合并角色资料…');
  const roles={mapping:new Map()};
  const mergeRoles=async entries=>{
   const part=await mergeBackupCharacters(entries);
   result.roles+=part.added;result.roleSkipped+=part.skipped;result.roleConflicts+=part.conflicts;
   for(const [from,to] of part.mapping)roles.mapping.set(from,to);
  };
  if(archive.header.version===1){await mergeRoles(archive.header.characters);}
  else{
   let offset=archive.rolesStart;
   for(let i=0;i<archive.header.roleCount;i++){
    const r=await readFrame(archive.body,offset);offset=r.end;
    await mergeRoles([r.value]);
    if(i%5===0){report('正在恢复角色 · '+(i+1)+' / '+archive.header.roleCount);await wait();}
   }
   if(offset!==archive.start)throw new Error('角色备份边界异常');
  }
  const map=new Map();
  for await(const {doc,previous,index,part} of records(archive,api,verify)){
   report('正在恢复作品 · '+index+' / '+archive.header.count);
   const ids=new Set([...linkedIds(doc.template,doc.data),...linkedIds(doc.template,previous?.data)]);
   const changedIds=Array.from(ids).filter(id=>roles.mapping.get(id)!==id).sort().map(id=>[id,roles.mapping.get(id)||'']);
   const marker='backup:v1:'+await integrity(changedIds.length?new Blob([part,JSON.stringify(changedIds)]):part);
   const source={...doc,data:remapRoles(doc.data,roles.mapping)};
   if(source.draft)source.name=api.templates.get(source.template).name;
   const history=previous?{...previous,data:remapRoles(previous.data,roles.mapping)}:null;
   const outcome=await mergeBackupDocument(source,history,marker);
   result[outcome.kind]++;result.processed++;
   if(!source.trashed)map.set(source.id,{id:outcome.id,template:source.template});
   if(index%3===0)await wait();
  }
  for(const row of archive.header.sessions){
   const linked=map.get(row.work||'draft:'+row.id);
   if(linked&&linked.template===row.id)result.sessions.push(linked);
  }
  result.sessions.sort((a,b)=>Number(b.template===archive.header.last)-Number(a.template===archive.header.last));
  if(preferences){
   for(const [id,view] of Object.entries(archive.header.views)){
    try{
     const key='rabbitLabWorkspace:view:v1:'+id;
     if(localStorage.getItem(key)!==null)continue;
     localStorage.setItem(key,JSON.stringify(view));result.views++;
    }catch{result.viewFailed++;}
   }
  }
  return result;
 }catch(error){
  const detail=storageMessage(error);
  throw new Error('恢复已暂停：'+detail+'。已处理 '+result.processed+' 份内容，新增 '+result.roles+' 个角色。原有作品没有被覆盖，可保留备份后重试。');
 }
}
export function backupSize(bytes){
 if(bytes<1024)return bytes+' B';
 if(bytes<1024*1024)return (bytes/1024).toFixed(1)+' KB';
 return (bytes/1024/1024).toFixed(2)+' MB';
}
