import {el,btn,actions,hint} from './common.js';
import {initial,normalize,uid} from './model.js';
function connect(){return new Promise((resolve,reject)=>{
 const request=indexedDB.open('rabbitLabWikiEntries',1);
 request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('entries'))db.createObjectStore('entries',{keyPath:'id'});};
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('请关闭其他工作室页面后再试'));
});}
async function transaction(mode,action){
 const db=await connect();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('entries',mode);const store=tx.objectStore('entries');let result;
  const request=action(store);request.onsuccess=()=>{result=request.result;};
  tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('储存操作已取消'));
 });}finally{db.close();}
}
export function entriesPanel(root,api){
 root.className='wk-editor';const list=el('div');let busy=false;
 const save=async copy=>{
  if(busy||!api.current())return;const d=api.read();if(!d.title.trim()){api.toast('请先填写词条标题');api.open('basic','title');return;}
  busy=true;const id=copy?uid('entry'):d.entryId||uid('entry');
  try{const snapshot={...d,entryId:id};await transaction('readwrite',store=>store.put({id,name:d.title.trim(),updatedAt:Date.now(),data:snapshot}));
   if(api.current()){api.change('entryId',id,false);api.toast('词条已独立保存');await draw();}
  }catch{if(api.current())api.toast('词条保存失败，请检查本机储存空间');}finally{busy=false;}
 };
 root.append(el('div','wk-subhead','当前词条 · '+(api.read().title||'未命名')),actions(btn('保存词条',()=>save(false),'wk-btn wk-primary'),btn('另存为新词条',()=>save(true))),btn('＋ 新建空白词条',()=>{
  if(busy||!confirm('新建空白词条？当前未独立保存的修改将离开编辑区，请先保存重要内容。'))return;
  api.patch(initial());api.toast('已新建空白词条，可撤回');
 }),hint('词条独立保存在此浏览器本机，不会上传到 GitHub。自动草稿与独立保存的词条互不替代。'),list);
 async function draw(){
  try{const entries=await transaction('readonly',store=>store.getAll());if(!api.current())return;
   list.replaceChildren(el('div','wk-subhead','已保存 · '+entries.length+' 个词条'));
   entries.sort((a,b)=>b.updatedAt-a.updatedAt);
   for(const entry of entries){
    const card=el('section','wk-subcard');const current=api.read().entryId===entry.id;
    card.append(el('strong','',entry.name+(current?' · 当前':'')),hint(new Date(entry.updatedAt).toLocaleString()));
    card.append(actions(btn('打开词条',()=>{if(busy||!confirm('打开“'+entry.name+'”？当前未独立保存的修改会被替换。'))return;api.patch({...normalize(entry.data),entryId:entry.id});api.toast('词条已打开');}),btn('删除存档',async()=>{
     if(busy||!confirm('永久删除“'+entry.name+'”的独立存档？不会清空当前编辑内容。'))return;busy=true;
     try{await transaction('readwrite',store=>store.delete(entry.id));if(api.current()){if(api.read().entryId===entry.id)api.change('entryId','',false);await draw();api.toast('独立存档已删除');}}
     catch{if(api.current())api.toast('删除失败');}finally{busy=false;}
    },'wk-btn wk-danger')));list.append(card);
   }
  }catch{if(api.current())list.replaceChildren(hint('当前浏览器无法访问独立词条储存，请检查浏览器权限。'));}
 }
 draw();
}
