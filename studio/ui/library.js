import {icon} from '../icons.js';
import {listWorks,getDocument,getPrevious,createWork,updateWork,eraseWork,updateThumbnail,storageMessage} from '../core/library.js?v=sync-121a545';
import {resolveRoles,unlinkAllRoles} from '../core/role-sync.js?v=sync-121a545';
import {migrateLegacyWiki} from '../../templates/wiki/entries.js';
let legacyChecked=false;
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function button(text,fn,cls='bd-action'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function symbol(name,label,fn){const b=button('',fn,'bd-icon');b.innerHTML=icon(name);b.setAttribute('aria-label',label);b.title=label;return b;}
function defaultName(template,data){
 const value=[data.notesTitle,data.title,data.sourceText,data.body].find(v=>typeof v==='string'&&v.trim());
 return value?value.trim().split('\n')[0].slice(0,26):template.name+' · '+new Date().toLocaleDateString();
}
function dateLabel(timestamp){
 const date=new Date(timestamp);const now=new Date();
 if(date.toDateString()===now.toDateString())return '今天 '+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0');
 return (date.getMonth()+1)+'月'+date.getDate()+'日';
}
function download(doc){
 const payload={format:'BunnyDollWork',version:1,template:doc.template,name:doc.name,data:doc.data};
 const blob=new Blob([JSON.stringify(payload)],{type:'application/json'});const url=URL.createObjectURL(blob);
 const a=el('a');a.href=url;a.download='BunnyDoll-'+doc.template+'-'+Date.now()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function verifyImport(value,templates){
 if(!value||value.format!=='BunnyDollWork'||value.version!==1||!templates.has(value.template)||!value.data||typeof value.data!=='object'||Array.isArray(value.data))throw new Error('这不是有效的 Bunny Doll 工程备份');
 const template=templates.get(value.template);const data={...template.defaults};let count=0;
 for(const key of Object.keys(template.defaults)){
  const v=value.data[key],expected=template.defaults[key];
  if(v===undefined)continue;
  if(v===null||typeof expected!==typeof v||Array.isArray(v)!==Array.isArray(expected))throw new Error('工程内容格式不正确');
  data[key]=v;count++;
 }
 if(!count)throw new Error('工程内容为空');
 const check=(obj,depth=0)=>{
  if(depth>30)throw new Error('工程内容层级异常');
  if(!obj||typeof obj!=='object')return;
  for(const [key,v] of Object.entries(obj)){
   if(['__proto__','constructor','prototype'].includes(key))throw new Error('工程字段无效');
   if(typeof v==='string'&&['src','image','avatar','cover','icon','customTexture'].includes(key)&&v&&!/^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(v))throw new Error('备份含有非本地图片，请使用自己的工程文件');
   if(v&&typeof v==='object')check(v,depth+1);
  }
 };
 check(data);
 if(value.template==='wiki')data.entryId='';
 const normalized=template.normalize?template.normalize(data):data;
 return {template:value.template,data:normalized,name:typeof value.name==='string'&&value.name.trim()?value.name.trim().slice(0,100):'导入的作品'};
}
export function openLibrary(api,filter=api.template().id){
 if(document.getElementById('bd-library'))return;
 const dialog=el('dialog');dialog.id='bd-library';dialog.setAttribute('aria-label','作品库');
 const wrap=el('div','bd-wrap');const head=el('header','bd-head');
 const title=el('strong','','作品库');title.tabIndex=-1;
 const titleCount=el('span','bd-title-count');title.append(titleCount);
 const tabs=el('div','bd-tabs');const controls=el('div','bd-controls');
 const search=el('input','bd-search');search.type='search';search.placeholder='搜索作品';search.setAttribute('aria-label','搜索作品');
 const picker =el('input');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;
 const body=el('div','bd-body');const grid=el('div','bd-grid');const status=el('div','bd-status');status.setAttribute('role','status');
 const footer=el('footer','bd-footer');const current=el('div','bd-current');const options=el('div','bd-options');options.hidden=true;
 let items=[],busy=false,closed=false,serial=0,activeFilter=api.templates.has(filter)||['all','favorite','trash'].includes(filter)?filter:api.template().id,notice='';
 let tabFrame=0;
 let backupUrl='';
 let backupTask=0;
 let backupModule=null;
 function releaseBackup(){if(backupUrl){URL.revokeObjectURL(backupUrl);backupUrl='';}}
 async function getBackupModule(){
  if(backupModule)return backupModule;
  try{
   const mod=await import('../core/backup.js?v=sync-121a545');
   if(typeof mod.buildBackup!=='function'||typeof mod.inspectBackup!=='function'||typeof mod.restoreBackup!=='function')throw new Error('备份模块不完整');
   backupModule=mod;return mod;
  }catch(error){
   console.error('Bunny Doll backup module',error);
   throw new Error('备份功能暂未加载成功，请检查网络并刷新工作室后重试。原有作品已保留。');
  }
 }
 function categoryTemplate(){return api.templates.get(activeFilter)||api.template();}
 function categoryName(){
  if(activeFilter==='all')return '全部作品';
  if(activeFilter==='favorite')return '收藏作品';
  if(activeFilter==='trash')return '回收站';
  return (api.templates.get(activeFilter)?.name||'')+'作品';
 }
 function updateTabEdges(){
  if(!tabs.isConnected)return;
  const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
  tabs.classList.toggle('bd-left-fade',max>3&&tabs.scrollLeft>3);
  tabs.classList.toggle('bd-right-fade',max>3&&tabs.scrollLeft<max-3);
 }
 function centerTab(smooth=false){
  if(tabFrame)cancelAnimationFrame(tabFrame);
  tabFrame=requestAnimationFrame(()=>{
   tabFrame=0;
   if(closed||!tabs.isConnected)return;
   const selected=Array.from(tabs.children).find(b=>b.dataset.filter===activeFilter);
   if(!selected)return;
   const a=selected.getBoundingClientRect(),b=tabs.getBoundingClientRect();
   const max=Math.max(0,tabs.scrollWidth-tabs.clientWidth);
   const target=Math.max(0,Math.min(max,tabs.scrollLeft+a.left-b.left-(b.width-a.width)/2));
   const animate=smooth&&!window.matchMedia('(prefers-reduced-motion:reduce)').matches;
   if(typeof tabs.scrollTo==='function')tabs.scrollTo({left:target,behavior:animate?'smooth':'auto'});
   else tabs.scrollLeft=target;
   updateTabEdges();
  });
 }
 function changeFilter(key,smooth=true){
  if(busy||closed)return;
  if(!api.templates.has(key)&&!['all','favorite','trash'].includes(key))return;
  closeOptions();activeFilter=key;search.value='';body.scrollTop=0;message('');render();centerTab(smooth);
 }
 tabs.addEventListener('scroll',updateTabEdges,{passive:true});
 const tabObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>centerTab(false)):null;
 tabObserver?.observe(tabs);
 function message(text){status.textContent=text||'';}
 function cleanup(){
  closed=true;serial++;backupTask++;releaseBackup();
  if(tabFrame)cancelAnimationFrame(tabFrame);
  tabFrame=0;tabObserver?.disconnect();
 }
 function close(){if(busy)return;cleanup();if(dialog.open)dialog.close();dialog.remove();}
 function closeOptions(){backupTask++;releaseBackup();options.hidden=true;options.replaceChildren();options.classList.remove('bd-backup');}
 function running(value){busy=value;dialog.setAttribute('aria-busy',String(value));wrap.classList.toggle('bd-busy',value);}
 dialog.addEventListener('click',event=>{
  if(busy&&event.target.closest('button,a,input,label')){event.preventDefault();event.stopImmediatePropagation();return;}
  if(!options.hidden&&options.classList.contains('bd-backup')&&!options.contains(event.target)&&event.target!==backupPicker){
   event.preventDefault();event.stopImmediatePropagation();
   if(!busy)closeOptions();
  }
 },true);
 async function guarded(fn){
  if(busy||closed)return;
  running(true);message('');
  try{await fn();}catch(error){if(!closed)message(storageMessage(error));}
  finally{running(false);}
 }
 async function useDocument(doc){
  if(!doc||doc.trashed)throw new Error('这份作品暂时无法打开');
  const ok=await api.open(doc);
  if(!ok)throw new Error('当前内容尚未保存，暂时无法切换');
  running(false);close();api.toast('已打开作品');
 }
 function editName(initial,label,callback){
  closeOptions();options.hidden=false;
  const header=el('div','bd-option-head');header.append(el('strong','',label),symbol('close','关闭',closeOptions));
  const input=el('input','bd-name');input.type='text';input.maxLength=100;input.placeholder='填写作品名称';input.value=initial;
  const confirm=button('确定',()=>{const name=input.value.trim();if(!name){input.focus();return;}guarded(()=>callback(name));},'bd-primary');
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();confirm.click();}};
  options.append(header,input,confirm);
  try{input.focus({preventScroll:true});input.select();}catch{}
 }
 async function saveCurrent(name){
  if(!await api.flush())throw new Error('当前内容尚未保存，请检查本机空间');
  const doc=await createWork(api.template().id,name,api.data());
  await useDocument(doc);
 }
 function saveDialog(){editName(defaultName(api.template(),api.data()),api.currentId()?'另存为新作品':'保存当前作品',saveCurrent);}
 function backupPanel(label='备份与恢复'){
  closeOptions();options.hidden=false;options.classList.add('bd-backup');
  const header=el('div','bd-option-head');
  header.append(el('strong','',label),symbol('close','关闭备份面板',()=>{if(!busy)closeOptions();}));
  const main=el('div','bd-backup-main');
  const note=el('div','bd-backup-message');note.setAttribute('role','status');note.setAttribute('aria-live','polite');
  options.append(header,main,note);options.scrollTop=0;
  return {main,note,token:backupTask};
 }
 function backupText(text){return el('p','bd-backup-text',text);}
 function backupStats(stats){
  const group=el('div','bd-backup-stats');
  for(const [key,label] of [['works','作品'],['drafts','草稿'],['roles','角色'],['trash','回收站'],['history','历史版本'],['favorites','收藏']]){
   const row=el('div','bd-backup-count');row.append(el('strong','',String(stats[key]||0)),el('span','',label));group.append(row);
  }
  return group;
 }
 function backupAction(text,fn,primary=false){return button(text,()=>{if(!busy&&!closed)fn();},primary?'bd-primary':'bd-action');}
 function backupLink(blob,name,label){
  releaseBackup();backupUrl=URL.createObjectURL(blob);
  const link=el('a','bd-primary bd-backup-link',label);link.href=backupUrl;link.download=name;
  link.onclick=()=>{
   const old=backupUrl;backupUrl='';
   setTimeout(()=>URL.revokeObjectURL(old),120000);
   setTimeout(()=>{if(link.isConnected&&!backupUrl){backupUrl=URL.createObjectURL(blob);link.href=backupUrl;}},500);
  };
  return link;
 }
 function shareBackup(main,note,blob,name){
  if(!navigator.share||!navigator.canShare||typeof File!=='function')return;
  let file;
  try{file=new File([blob],name,{type:blob.type||'application/octet-stream'});if(!navigator.canShare({files:[file]}))return;}catch{return;}
  main.append(backupAction('系统分享 · 存储到文件',async()=>{
   try{await navigator.share({files:[file],title:'Bunny Doll 备份'});note.textContent='分享操作已结束，请确认文件已经保存。';}
   catch(error){if(error?.name!=='AbortError')note.textContent='系统分享暂不可用，请使用上方的保存按钮。';}
  }));
 }
 function emergencyBackup(){
  const {main,note}=backupPanel('紧急导出当前内容');
  try{
   const template=api.template();const data=api.data();
   const name=api.currentName?.()||defaultName(template,data);
   const value={format:'BunnyDollWork',version:1,template:template.id,name,data:unlinkAllRoles(template.id,data)};
   const blob=new Blob([JSON.stringify(value)],{type:'application/json'});
   const filename='BunnyDoll-Emergency-'+template.id+'-'+Date.now()+'.json';
   main.append(backupText('已从当前编辑内容生成独立工程，不依赖本机自动保存。此文件不包含其他作品和角色库。'));
   main.append(backupLink(blob,filename,'保存当前工程 JSON'));
   shareBackup(main,note,blob,filename);
   main.append(backupAction('返回备份与恢复',showBackup));
   note.textContent=blob.size>32*1024*1024?'文件超过现有单份工程导入上限，请务必保留原文件。':'之后可以使用作品库的「导入」恢复为新作品。';
  }catch{note.textContent='无法生成紧急工程，请保持页面开启，暂时不要刷新。';main.append(backupAction('返回',showBackup));}
 }
 function showBackup(){
  if(busy||closed)return;
  document.activeElement?.blur();message('');
  const {main}=backupPanel();
  const intro=el('div','bd-backup-intro');const art=el('span','bd-backup-art');art.innerHTML=icon('folder');
  intro.append(art,backupText('作品、草稿、角色与本地图片保存在当前浏览器。建议定期备份至「文件」或 iCloud 云盘。'));
  main.append(intro,backupAction('创建完整备份',createBackup,true),backupAction('从备份文件恢复',()=>backupPicker.click()),button('紧急导出当前内容',()=>{if(!busy)emergencyBackup();},'bd-text-button'));
  main.append(backupText('备份在本机生成，不上传服务器。备份文件未加密，请妥善保管。'));
 }
 function createBackup(){
  if(busy||closed)return;
  const {main,note,token}=backupPanel('创建完整备份');
  main.append(backupText('正在读取本机内容，请保持页面开启，暂时不要切换到其他应用。'));
  const report=text=>{if(!closed&&token===backupTask)note.textContent=text;};
  guarded(async()=>{
   try{
    const service=await getBackupModule();
    if(!legacyChecked){
     report('正在检查旧维基词条…');
     try{await migrateLegacyWiki();legacyChecked=true;}catch{throw new Error('旧维基词条暂时无法读取，已暂停完整备份。请稍后重试');}
    }
    const {blob,name,stats}=await service.buildBackup(api,report);
    if(closed||token!==backupTask)return;
    main.replaceChildren();
    main.append(backupStats(stats),backupText('文件已生成 · '+service.backupSize(blob.size)+'。请点击保存，并在「文件」中确认备份存在。'));
    main.append(backupLink(blob,name,'保存完整备份'));
    shareBackup(main,note,blob,name);
    main.append(backupAction('返回备份与恢复',showBackup));
    report('已生成完整性校验 · 尚需保存到手机');
   }catch(error){
    if(closed||token!==backupTask)return;
    main.replaceChildren(backupAction('重新创建备份',createBackup,true),backupAction('紧急导出当前内容',emergencyBackup),backupAction('返回',showBackup));
    report(storageMessage(error));
   }
  });
 }
 function inspectFile(file){
  if(busy||closed)return;
  const {main,note,token}=backupPanel('检查备份');
  const report=text=>{if(!closed&&token===backupTask)note.textContent=text;};
  main.append(backupText('正在检查文件与工程结构，此步骤不会写入作品库。'));
  guarded(async()=>{
   try{
    const service=await getBackupModule();
    const {archive,stats}=await service.inspectBackup(file,api,verifyImport,report);
    if(closed||token!==backupTask)return;
    const date=new Date(archive.header.createdAt).toLocaleString();
    const check=el('label','bd-backup-check');const pref=el('input');pref.type='checkbox';pref.checked=false;
    check.append(pref,el('span','','补充本机尚未设置的画布偏好'));
    main.replaceChildren(backupText('备份时间：'+date+' · '+service.backupSize(file.size)),backupStats(stats),backupText('相同内容将尽量跳过。冲突作品和不同的草稿恢复为独立作品，原有作品与角色不会被覆盖。'),check);
    main.append(backupAction('确认合并恢复',()=>restoreFile(archive,pref.checked),true),backupAction('取消',showBackup));
    report('文件完整性检查通过。请仅恢复自己信任的备份。');
   }catch(error){
    if(closed||token!==backupTask)return;
    main.replaceChildren(backupAction('重新选择备份',()=>backupPicker.click(),true),backupAction('返回',showBackup));
    report(storageMessage(error));
   }
  });
 }
 function restoreFile(archive,preferences){
  if(busy||closed)return;
  if(!confirm('确认合并这份备份？不会清空当前作品库。请保持网页开启直至恢复结束。'))return;
  const {main,note,token}=backupPanel('恢复备份');
  const report=text=>{if(!closed&&token===backupTask)note.textContent=text;};
  main.append(backupText('正在逐份恢复，请勿刷新网页。当前正在编辑的作品不会被替换。'));
  guarded(async()=>{
   try{
    const service=await getBackupModule();
    const result=await service.restoreBackup(archive,api,verifyImport,report,preferences);
    if(closed||token!==backupTask)return;
    main.replaceChildren();
    main.append(backupText('新增作品 '+result.added+' 份 · 冲突副本 '+result.copy+' 份 · 恢复草稿 '+result.draft+' 份 · 跳过 '+result.skipped+' 份。'));
    main.append(backupText('新增角色 '+result.roles+' 个 · 已有角色 '+result.roleSkipped+' 个'+(result.roleConflicts?' · 保留同编号角色 '+result.roleConflicts+' 个':'')+'。'));
    if(preferences)main.append(backupText('补充画布偏好 '+result.views+' 项。'+(result.viewFailed?'部分偏好未能写入。':'')));
    if(result.sessions.length){
     main.append(backupText('继续备份时的编辑记录（可选）'));
     const links=el('div','bd-option-grid');
     for(const entry of result.sessions){
      links.append(backupAction(api.templates.get(entry.template).name,()=>guarded(async()=>{
       try{
        const doc=await getDocument(entry.id);
        if(!doc||doc.trashed||doc.template!==entry.template){report('这份记录暂时无法打开，请到作品库中查看。');return;}
        await useDocument(doc);
       }catch(error){report(storageMessage(error));}
      })));
     }
     main.append(links);
    }
    main.append(backupAction('查看全部作品',()=>{closeOptions();changeFilter('all');},true),backupAction('完成',()=>closeOptions()));
    report('合并已完成，本机原有作品已保留。');
    try{await refresh();}catch{report('合并已完成，作品列表暂未刷新，请重新打开作品库。');}
   }catch(error){
    if(closed||token!==backupTask)return;
    main.replaceChildren(backupAction('重新选择备份',()=>backupPicker.click(),true),backupAction('返回',showBackup));
    report(storageMessage(error));
    try{await refresh();}catch{}
   }
  });
 }
 function showActions(item){
  if(busy)return;closeOptions();options.hidden=false;
  const head=el('div','bd-option-head');head.append(el('strong','',item.name),symbol('close','关闭操作菜单',closeOptions));options.append(head);
  const list=el('div','bd-option-grid');options.append(list);
  const act=(label,fn,danger=false)=>list.append(button(label,()=>guarded(fn),danger?'bd-action bd-danger':'bd-action'));
  if(item.trashed){
   act('恢复作品',async()=>{await updateWork(item.id,{trashed:false});closeOptions();activeFilter=item.template;search.value='';await refresh();body.scrollTop=0;message('作品已恢复到'+categoryName());});
   act('永久删除',async()=>{if(!confirm('永久删除“'+item.name+'”？删除后无法恢复。'))return;await eraseWork(item.id);closeOptions();await refresh();message('已永久删除');},true);
   return;
  }
  list.append(button('重命名',()=>editName(item.name,'重命名作品',async name=>{const updated=await updateWork(item.id,{name});api.metadata(updated);closeOptions();await refresh();message('名称已更新');})));
  act(item.favorite?'取消收藏':'收藏作品',async()=>{const updated=await updateWork(item.id,{favorite:!item.favorite});api.metadata(updated);closeOptions();await refresh();});
  act('复制作品',async()=>{
   const doc=await getDocument(item.id);if(!doc)throw new Error('作品不存在');
   const data=await resolveRoles(doc.template,doc.data);
   await createWork(doc.template,doc.name+' · 副本',data);
   closeOptions();
   if(activeFilter==='favorite'||activeFilter==='trash')activeFilter=doc.template;
   search.value='';await refresh();body.scrollTop=0;message('已创建独立副本');
  });
  act('导出工程备份',async()=>{
   const doc=await getDocument(item.id);if(!doc)throw new Error('作品不存在');
   const data=await resolveRoles(doc.template,doc.data);
   download({...doc,data:unlinkAllRoles(doc.template,data)});
   closeOptions();message('已请求下载独立工程，人物资料已包含在文件中。');
  });
  act('恢复上个版本',async()=>{
   const previous=await getPrevious(item.id);if(!previous?.data)throw new Error('暂时没有可恢复的历史版本');
   if(!confirm('将上一个版本恢复为一份独立作品？当前版本会保留。'))return;
   await createWork(previous.template,item.name+' · 恢复版',previous.data);closeOptions();activeFilter=previous.template;search.value='';await refresh();body.scrollTop=0;message('上个版本已另存为新作品');
  });
  act('移入回收站',async()=>{
   if(!confirm('将“'+item.name+'”移入回收站？之后可以恢复。'))return;
   if(api.currentId()===item.id){const ok=await api.returnDraft();if(!ok)throw new Error('暂时无法离开当前作品');}
   await updateWork(item.id,{trashed:true});closeOptions();await refresh();message('已移入回收站');
  },true);
 }
 function makeCard(item){
  const card=el('article','bd-card');const selected=api.currentId()===item.id&&!item.trashed;
  if(selected)card.classList.add('bd-selected');
  const preview=button('',()=>{if(item.trashed){showActions(item);return;}guarded(async()=>{if(selected){running(false);close();return;}await useDocument(await getDocument(item.id));});},'bd-preview');
  preview.setAttribute('aria-label','打开作品 '+item.name);
  const template=api.templates.get(item.template);const tag=el('span','bd-tag',template?.name||item.template);
  if(item.thumb){const img=el('img');img.src=item.thumb;img.alt='';img.loading='lazy';img.draggable=false;preview.append(img);}
  else{const summary=el('div','bd-summary',item.summary||item.name);preview.append(summary);}
  preview.append(tag);
  if(item.favorite){const star=el('span','bd-star');star.innerHTML=icon('star');preview.append(star);}
  const line=el('div','bd-card-line');const name=button(item.name,()=>preview.click(),'bd-card-name');const more=symbol('more','管理作品 '+item.name,()=>showActions(item));
  line.append(name,more);const meta=el('div','bd-meta',(selected?'编辑中 · ':'')+dateLabel(item.updatedAt));
  card.append(preview,line,meta);return card;
 }
 function render(){
  if(closed)return;
  const q=search.value.trim().toLowerCase();
  const category=categoryName();
  search.placeholder=activeFilter==='all'?'搜索全部作品':'搜索'+category;
  search.setAttribute('aria-label',search.placeholder);
  const filtered=items.filter(item=>{
   if(activeFilter==='trash'){if(!item.trashed)return false;}
   else{if(item.trashed)return false;if(activeFilter==='favorite'&&!item.favorite)return false;if(!['all','favorite'].includes(activeFilter)&&item.template!==activeFilter)return false;}
   return !q||(item.name+' '+item.summary+' '+(api.templates.get(item.template)?.name||'')).toLowerCase().includes(q);
  });
  if(!q&&api.templates.has(activeFilter)){
   const currentId=api.currentId();
   const position=filtered.findIndex(item=>item.id===currentId);
   if(position>0){const selected=filtered.splice(position,1)[0];filtered.unshift(selected);}
  }
  titleCount.textContent=filtered.length?' '+filtered.length:'';
  titleCount.setAttribute('aria-label','共 '+filtered.length+' 份作品');
  grid.replaceChildren();
  for(const item of filtered)grid.append(makeCard(item));
  if(!filtered.length){
   const empty=el('div','bd-empty');const art=el('span');
   art.innerHTML=icon(activeFilter==='favorite'?'star':'folder');
   let headline='还没有保存的作品';
   let description='保存后，文字、图片和排版都可以再次编辑。';
   if(api.templates.has(activeFilter)){
    headline='还没有保存的'+category;
    description=activeFilter===api.template().id?'可以保存当前内容，也可以新建一份作品。':'点击下方「新建」，开始制作'+category+'。';
   }
   if(activeFilter==='favorite'){headline='还没有收藏作品';description='点击作品右下角的更多按钮，即可收藏。';}
   if(activeFilter==='trash'){headline='回收站是空的';description='移入回收站的作品可以在这里恢复。';}
   if(q){headline='没有找到相关作品';description='试试其他关键词，或切换到全部作品。';}
   empty.append(art,el('strong','',headline),el('p','',description));
   if(activeFilter!=='all')empty.append(button('查看全部作品',()=>changeFilter('all'),'bd-text-button'));
   grid.append(empty);
  }
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.filter===activeFilter));
  renderCurrent();
 }
 function renderCurrent(){
  current.replaceChildren();footer.replaceChildren(current);
  const editing=items.find(x=>x.id===api.currentId()&&!x.trashed);
  current.append(el('span','',editing?'正在编辑 · '+editing.name:'当前草稿 · '+api.template().name));
  if(editing)current.append(button('返回草稿',()=>guarded(async()=>{if(!await api.returnDraft())throw new Error('当前作品尚未成功保存');running(false);close();api.toast('已返回独立草稿');}),'bd-text-button'));
  const target=categoryTemplate();
  const crossTemplate=api.templates.has(activeFilter)&&target.id!==api.template().id;
  const saveLabel=crossTemplate?(editing?'另存当前':'保存当前')+api.template().name+'作品':editing?'另存为新作品':'保存当前作品';
  const save=button(saveLabel,saveDialog,'bd-primary');
  const buttons=el('div','bd-footer-actions');
  const create=button('新建',()=>guarded(async()=>{
   const template=categoryTemplate();
   if(!confirm('新建一份'+template.name+'作品？当前编辑内容将保留。'))return;
   if(!await api.flush())throw new Error('当前内容未能保存，请暂时不要切换');
   const blank=api.blank(template);
   const name='新建'+template.name+' · '+new Date().toLocaleDateString();
   const doc=await createWork(template.id,name,blank);await useDocument(doc);
  }),'bd-action');
  create.setAttribute('aria-label','新建'+target.name+'作品');
  create.title='新建'+target.name+'作品';
  buttons.append(save,create);
  if(activeFilter!=='trash')footer.append(buttons);
 }
 async function refresh(){
  const token=++serial;const records=await listWorks();if(closed||token!==serial)return;
  items=records;render();
  centerTab(false);
 }
 const filters=[['all','全部'],['favorite','收藏'],...Array.from(api.templates.values(),t=>[t.id,t.name]),['trash','回收站']];
 for(const [key,label] of filters){
  const b=button(label,()=>changeFilter(key),'bd-tab');
  b.dataset.filter=key;b.setAttribute('aria-pressed',String(key===activeFilter));tabs.append(b);
 }
 search.oninput=()=>{body.scrollTop=0;render();};
 const importButton=button('导入',()=>picker.click(),'bd-import');
 const backupPicker=el('input');backupPicker.type='file';backupPicker.hidden=true;
 const backupButton=button('备份',showBackup,'bd-import bd-backup-entry');
 backupButton.setAttribute('aria-label','全局备份与恢复');
 backupPicker.onchange=()=>{const file=backupPicker.files?.[0];backupPicker.value='';if(file)inspectFile(file);};
 picker.onchange=()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  guarded(async()=>{
   if(file.size>32*1024*1024)throw new Error('工程文件超过 32MB，请先保留原文件');
   let payload;try{payload=JSON.parse(await file.text());}catch{throw new Error('无法读取工程文件');}
   const entry=verifyImport(payload,api.templates);
   entry.data=unlinkAllRoles(entry.template,entry.data);
   if(!confirm('导入“'+entry.name+'”为一份新作品？不会覆盖现有作品。'))return;
   await createWork(entry.template,entry.name,entry.data);activeFilter=entry.template;search.value='';await refresh();body.scrollTop=0;message('工程已导入到'+categoryName()+'，原作品已保留');
  });
 };
 head.append(symbol('close','关闭作品库',close),title,symbol('plus','保存当前作品',saveDialog));
 controls.append(search,importButton,backupButton,picker,backupPicker);body.append(grid);
 wrap.append(head,tabs,controls,body,status,footer,options);dialog.append(wrap);document.body.append(dialog);
 dialog.oncancel=e=>{e.preventDefault();if(!options.hidden&&!busy)closeOptions();else close();};
 dialog.onclose=()=>{cleanup();dialog.remove();};
 dialog.onclick=e=>{if(e.target===dialog)close();};
 try{dialog.showModal();title.focus({preventScroll:true});centerTab(false);}catch{cleanup();dialog.remove();api.toast('当前浏览器无法打开作品库');return;}
 message('正在读取本机作品…');
 guarded(async()=>{
  if(!await api.flush())throw new Error('当前内容尚未保存，请先检查储存空间');
  message('正在读取本机作品…');
  if(!legacyChecked){
   try{
    const count=await migrateLegacyWiki();legacyChecked=true;
    if(count)notice='已导入 '+count+' 份旧维基词条';
   }catch{notice='旧词条暂未完成导入，原始数据仍保留';}
  }
  await refresh();
  const editing=api.currentId();
  const active=items.find(item=>item.id===editing&&!item.trashed);
  if(active&&!active.thumb){
   try{await updateThumbnail(editing);await refresh();}catch{}
  }
  message(notice);
 });
}
