import {icon} from '../icons.js';
import {listWorks,getDocument,getPrevious,createWork,updateWork,eraseWork,updateThumbnail,storageMessage} from '../core/library.js';
import {migrateLegacyWiki} from '../../templates/wiki/entries.js';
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
export function openLibrary(api,filter='all'){
 if(document.getElementById('bd-library'))return;
 const dialog=el('dialog');dialog.id='bd-library';dialog.setAttribute('aria-label','作品库');
 const wrap=el('div','bd-wrap');const head=el('header','bd-head');
 const title=el('strong','','作品库');title.tabIndex=-1;
 const tabs=el('div','bd-tabs');const controls=el('div','bd-controls');
 const search=el('input','bd-search');search.type='search';search.placeholder='搜索作品';search.setAttribute('aria-label','搜索作品');
 const picker =el('input');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;
 const body=el('div','bd-body');const grid=el('div','bd-grid');const status=el('div','bd-status');status.setAttribute('role','status');
 const footer=el('footer','bd-footer');const current=el('div','bd-current');const options=el('div','bd-options');options.hidden=true;
 let items=[],busy=false,closed=false,serial=0,activeFilter=filter,notice='';
 function message(text){status.textContent=text||'';}
 function close(){if(busy)return;closed=true;serial++;if(dialog.open)dialog.close();dialog.remove();}
 function closeOptions(){options.hidden=true;options.replaceChildren();}
 function running(value){busy=value;dialog.setAttribute('aria-busy',String(value));wrap.classList.toggle('bd-busy',value);}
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
 function showActions(item){
  if(busy)return;closeOptions();options.hidden=false;
  const head=el('div','bd-option-head');head.append(el('strong','',item.name),symbol('close','关闭操作菜单',closeOptions));options.append(head);
  const list=el('div','bd-option-grid');options.append(list);
  const act=(label,fn,danger=false)=>list.append(button(label,()=>guarded(fn),danger?'bd-action bd-danger':'bd-action'));
  if(item.trashed){
   act('恢复作品',async()=>{await updateWork(item.id,{trashed:false});closeOptions();await refresh();message('作品已恢复');});
   act('永久删除',async()=>{if(!confirm('永久删除“'+item.name+'”？删除后无法恢复。'))return;await eraseWork(item.id);closeOptions();await refresh();message('已永久删除');},true);
   return;
  }
  list.append(button('重命名',()=>editName(item.name,'重命名作品',async name=>{const updated=await updateWork(item.id,{name});api.metadata(updated);closeOptions();await refresh();message('名称已更新');})));
  act(item.favorite?'取消收藏':'收藏作品',async()=>{const updated=await updateWork(item.id,{favorite:!item.favorite});api.metadata(updated);closeOptions();await refresh();});
  act('复制作品',async()=>{
   const doc=await getDocument(item.id);if(!doc)throw new Error('作品不存在');
   await createWork(doc.template,doc.name+' · 副本',doc.data);closeOptions();activeFilter='all';search.value='';await refresh();body.scrollTop=0;message('已创建独立副本');
  });
  act('导出工程备份',async()=>{const doc=await getDocument(item.id);if(!doc)throw new Error('作品不存在');download(doc);closeOptions();message('已请求下载工程文件，请保存到“文件”或 iCloud。');});
  act('恢复上个版本',async()=>{
   const previous=await getPrevious(item.id);if(!previous?.data)throw new Error('暂时没有可恢复的历史版本');
   if(!confirm('将上一个版本恢复为一份独立作品？当前版本会保留。'))return;
   await createWork(previous.template,item.name+' · 恢复版',previous.data);closeOptions();activeFilter='all';search.value='';await refresh();body.scrollTop=0;message('上个版本已另存为新作品');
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
  const filtered=items.filter(item=>{
   if(activeFilter==='trash'){if(!item.trashed)return false;}
   else{if(item.trashed)return false;if(activeFilter==='favorite'&&!item.favorite)return false;if(!['all','favorite'].includes(activeFilter)&&item.template!==activeFilter)return false;}
   return !q||(item.name+' '+item.summary+' '+(api.templates.get(item.template)?.name||'')).toLowerCase().includes(q);
  });
  grid.replaceChildren();
  for(const item of filtered)grid.append(makeCard(item));
  if(!filtered.length){const empty=el('div','bd-empty');const art=el('span');art.innerHTML=icon('folder');empty.append(art,el('strong','',q?'没有找到相关作品':activeFilter==='trash'?'回收站是空的':activeFilter==='favorite'?'还没有收藏作品':'还没有保存的作品'),el('p','',q?'试试其他关键词':activeFilter==='trash'?'移入回收站的作品可以在这里恢复。':'保存后，文字、图片和排版都可以再次编辑。'));grid.append(empty);}
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.filter===activeFilter));
  renderCurrent();
 }
 function renderCurrent(){
  current.replaceChildren();footer.replaceChildren(current);
  const editing=items.find(x=>x.id===api.currentId()&&!x.trashed);
  current.append(el('span','',editing?'正在编辑 · '+editing.name:'当前草稿 · '+api.template().name));
  if(editing)current.append(button('返回草稿',()=>guarded(async()=>{if(!await api.returnDraft())throw new Error('当前作品尚未成功保存');running(false);close();api.toast('已返回独立草稿');}),'bd-text-button'));
  const save=button(editing?'另存为新作品':'保存当前作品',saveDialog,'bd-primary');
  const buttons=el('div','bd-footer-actions');buttons.append(save,button('新建',()=>guarded(async()=>{
   if(!confirm('新建一份'+api.template().name+'作品？当前内容将保留。'))return;
   const template=api.template();const blank=api.blank(template);
   const name='新建'+template.name+' · '+new Date().toLocaleDateString();
   const doc=await createWork(template.id,name,blank);await useDocument(doc);
  }),'bd-action'));
  footer.append(buttons);
 }
 async function refresh(){
  const token=++serial;const records=await listWorks();if(closed||token!==serial)return;
  items=records;render();
  const selected=tabs.querySelector('[aria-pressed=true]');
  if(selected){const a=selected.getBoundingClientRect(),b=tabs.getBoundingClientRect();if(a.left<b.left||a.right>b.right)tabs.scrollLeft+=a.left-b.left-(b.width-a.width)/2;}
 }
 const filters=[['all','全部'],['favorite','收藏'],...Array.from(api.templates.values(),t=>[t.id,t.name]),['trash','回收站']];
 for(const [key,label] of filters){const b=button(label,()=>{if(busy)return;closeOptions();activeFilter=key;body.scrollTop=0;render();},'bd-tab');b.dataset.filter=key;tabs.append(b);}
 search.oninput=()=>{body.scrollTop=0;render();};
 const importButton=button('导入',()=>picker.click(),'bd-import');
 picker.onchange=()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  guarded(async()=>{
   if(file.size>32*1024*1024)throw new Error('工程文件超过 32MB，请先保留原文件');
   let payload;try{payload=JSON.parse(await file.text());}catch{throw new Error('无法读取工程文件');}
   const entry=verifyImport(payload,api.templates);
   if(!confirm('导入“'+entry.name+'”为一份新作品？不会覆盖现有作品。'))return;
   await createWork(entry.template,entry.name,entry.data);activeFilter='all';search.value='';await refresh();body.scrollTop=0;message('工程已导入，不会覆盖原作品');
  });
 };
 head.append(symbol('close','关闭作品库',close),title,symbol('plus','保存当前作品',saveDialog));
 controls.append(search,importButton,picker);body.append(grid);
 wrap.append(head,tabs,controls,body,status,footer,options);dialog.append(wrap);document.body.append(dialog);
 dialog.oncancel=e=>{e.preventDefault();if(!options.hidden&&!busy)closeOptions();else close();};
 dialog.onclose=()=>{closed=true;dialog.remove();};
 dialog.onclick=e=>{if(e.target===dialog)close();};
 try{dialog.showModal();title.focus({preventScroll:true});}catch{dialog.remove();api.toast('当前浏览器无法打开作品库');return;}
 message('正在读取本机作品…');
 guarded(async()=>{
  if(!await api.flush())throw new Error('当前内容尚未保存，请先检查储存空间');
  try{const count=await migrateLegacyWiki();if(count)notice='已兼容导入 '+count+' 份旧维基词条';}catch{notice='旧词条暂未完成导入，原始数据仍保留';}
  const editing=api.currentId();
  if(editing){try{await updateThumbnail(editing);}catch{}}
  await refresh();message(notice);
 });
}
