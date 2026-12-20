import {icon,cameraIcon} from '../icons.js';
import {compressLocalImage} from '../core/images.js';
import {getCharacters,getCharacter,saveCharacter,changeCharacter,deleteCharacter,eraseCharacter,characterError} from '../core/characters.js?v=roles-cf4faad';
import {roleSelection,roleMask} from '../core/role-sync.js?v=sync-121a545';

function el(tag,cls='',text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,fn,cls='cr-action'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function symbol(key,label,fn){const b=button('',fn,'cr-icon');b.innerHTML=icon(key);b.setAttribute('aria-label',label);b.title=label;return b;}
function portrait(item,large=false){
 const n=el('span','cr-face'+(large?' cr-large':''));
 if(item.avatar){const img=el('img');img.src=item.avatar;img.alt='';img.draggable=false;img.loading='lazy';n.append(img);}
 else n.textContent=Array.from(item.name?.trim()||'兔')[0];
 return n;
}
export function characterPicker(api,{read=api.read,apply,account=false,label='从公共角色库选择角色',className='cr-choose'}={}){
 const control=button('',()=>{
  if(control.disabled||!api.current())return;
  document.activeElement?.blur();
  if(!api.current())return;
  const current=read();if(!current)return;
  const seed={name:typeof current.name==='string'?current.name:'',avatar:typeof current.avatar==='string'?current.avatar:''};
  if(account){seed.handle=typeof current.handle==='string'?current.handle:'';seed.verified=current.verified===true;}
  openCharacters({
   selected:roleMask(current)?current.roleId:'',seed,account,toast:api.toast,
   detach:roleMask(current)?()=>{
    if(!api.current()||!read())return;
    apply({roleId:'',roleSync:''});api.toast('已解除同步，当前资料已保留');
   }:null,
   pick:role=>{
    if(!api.current()||!read())return;
    apply(roleSelection(role,account));
    api.toast(current.roleId===role.id&&roleMask(current)?'已恢复角色资料同步':'已使用角色资料');
   }
  });
 },className);
 control.setAttribute('aria-label',label);
 control.setAttribute('aria-haspopup','dialog');
 const caption=el('span','','从角色库选择');
 control.append(caption);control.insertAdjacentHTML('beforeend',icon('next'));
 let sequence=0;
 control.refreshRoleLabel=async()=>{
  const request=++sequence;
  const current=read();const id=roleMask(current)?current.roleId:'';
  control.classList.remove('cr-linked');caption.textContent='从角色库选择';
  control.setAttribute('aria-label',label);
  if(!id)return;
  try{
   const role=await getCharacter(id);
   if(!api.current()||request!==sequence||read()?.roleId!==id||control.disabled)return;
   if(!role||role.trashed)return;
   caption.textContent=role.name;control.classList.add('cr-linked');
   control.setAttribute('aria-label',label+'，当前角色：'+role.name);
  }catch{}
 };
 control.refreshRoleLabel();
 return control;
}

export function openCharacters({pick=null,selected='',toast=()=>{},onClose=null,seed=null,detach=null,onRoleChange=null,beforeErase=null,account=false}={}){
 if(document.getElementById('bd-characters')||document.querySelector('dialog[open]'))return;
 const dialog=el('dialog');dialog.id='bd-characters';dialog.setAttribute('aria-label',pick?'选择角色':'角色库');
 const wrap=el('div','cr-wrap');const head=el('header','cr-head');const tools=el('div','cr-tools');
 const body=el('div','cr-body');const status=el('div','cr-status');status.setAttribute('role','status');const footer=el('footer','cr-footer');
 wrap.append(head,tools,body,status,footer);dialog.append(wrap);document.body.append(dialog);
 let list=[],mode='list',filter='all',query='',busy=false,closed=false,modified=false,version=0,scroll=0,composing=false;
 const say=text=>{status.textContent=text||'';};
 function viewport(){
  if(closed)return;
  const vv=window.visualViewport;
  if(!vv||Math.abs(vv.scale-1)>.02)return;
  const height=Math.max(120,Math.min(vv.height-6,window.innerHeight*.86,790));
  dialog.style.height=height+'px';dialog.style.top=Math.max(0,vv.offsetTop+vv.height-height)+'px';
  const active=document.activeElement;
  if(active&&body.contains(active)&&active.matches('input,textarea'))requestAnimationFrame(()=>{
   if(!active.isConnected)return;
   const a=active.getBoundingClientRect(),b=body.getBoundingClientRect();
   if(a.bottom>b.bottom-10)body.scrollTop+=a.bottom-b.bottom+10;
   else if(a.top<b.top+10)body.scrollTop+=a.top-b.top-10;
  });
 }
 function cleanup(){
  if(closed)return;closed=true;version++;
  window.visualViewport?.removeEventListener('resize',viewport);window.visualViewport?.removeEventListener('scroll',viewport);window.removeEventListener('resize',viewport);
  dialog.remove();onClose?.();
 }
 function close(force=false){
  if(closed||(!force&&busy))return;
  if(!force&&modified&&!confirm('放弃尚未保存的角色资料？'))return;
  if(dialog.open)dialog.close();cleanup();
 }
 function back(){
  if(busy||composing)return;
  if(mode==='list'){close();return;}
  if(modified&&!confirm('放弃尚未保存的角色资料？'))return;
  modified=false;showList();
 }
 function lock(value){busy=value;wrap.classList.toggle('cr-busy',value);dialog.setAttribute('aria-busy',String(value));}
 async function task(fn){
  if(busy||closed)return;
  lock(true);say('');
  try{await fn();}catch(e){if(!closed)say(characterError(e));}finally{if(!closed)lock(false);}
 }
 function reset(title,left,right){
  version++;composing=false;modified=false;
  head.replaceChildren(left,el('strong','',title),right||el('span'));
  tools.replaceChildren();body.replaceChildren();footer.replaceChildren();say('');body.scrollTop=0;
 }
 function updateEntry(item){
  const i=list.findIndex(x=>x.id===item.id);if(i<0)list.push(item);else list[i]=item;
  list.sort((a,b)=>Number(b.favorite)-Number(a.favorite)||b.updatedAt-a.updatedAt);
 }
 function choose(item){
  if(busy||closed||item.trashed)return;
  if(!pick){edit(item);return;}
  close(true);pick(item);
 }
 function showList(){
  mode='list';
  reset(pick?'选择角色':'角色库',symbol('close',pick?'关闭角色选择':'关闭角色库',()=>close()),pick?null:symbol('plus','新建角色',()=>edit()));
  const tabs=el('div','cr-tabs');const search=el('input','cr-search');search.type='search';search.placeholder='搜索角色';search.setAttribute('aria-label','搜索角色');search.value=query;search.autocomplete='off';
  const labels=[['all','全部'],['favorite','收藏']];
  if(!pick)labels.push(['trash','回收站']);
  for(const [id,label] of labels){
   const b=button(label,()=>{filter=id;query='';search.value='';scroll=0;render();},'cr-tab');b.dataset.filter=id;tabs.append(b);
  }
  if(pick&&selected&&detach){
   const unlink=button('解除同步',()=>{if(busy||closed)return;close(true);detach();},'cr-link cr-unlink');
   unlink.setAttribute('aria-label','解除同步并保留当前资料');tabs.append(unlink);
  }
  tools.append(tabs,search);
  search.oninput=e=>{if(e.isComposing)return;query=search.value;scroll=0;render();};
  search.oncompositionend=()=>{query=search.value;scroll=0;render();};
  function render(){
   body.replaceChildren();say('');
   const q=query.trim().toLowerCase();
   const rows=list.filter(item=>{
    if(filter==='trash'?!item.trashed:item.trashed)return false;
    if(filter==='favorite'&&!item.favorite)return false;
    return !q||[item.name,item.english,item.handle,'@'+item.handle,item.note].join(' ').toLowerCase().includes(q);
   });
   for(const b of tabs.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
   const heading=head.querySelector('strong');heading.textContent=pick?'选择角色':'角色库';if(rows.length)heading.append(el('small','',String(rows.length)));
   for(const item of rows){
    const row=el('div','cr-row');
    const main=button('',()=>{scroll=body.scrollTop;if(item.trashed)actions(item);else choose(item);},'cr-person');
    const details=el('span','cr-detail');const line=el('span','cr-name');line.append(el('strong','',item.name));
    if(pick&&item.id===selected){
     const mark=el('i','cr-selected');mark.setAttribute('aria-hidden','true');line.append(mark);
     main.setAttribute('aria-current','true');
    }
    details.append(line);
    const note=(item.note||'').trim().replace(/\s+/g,' ');
    const handle=item.handle?'@'+item.handle.replace(/^@+/,''):'';
    const english=(item.english||'').trim();
    const sub=account?(handle||note||english):pick?(note||english||handle):(note||handle||english);
    if(sub)details.append(el('small','',sub));
    main.append(portrait(item),details);row.append(main);
    if(!item.trashed){
     const fav=symbol('star',item.favorite?'取消收藏':'收藏角色',()=>task(async()=>{
      const top=body.scrollTop;const next=await changeCharacter(item.id,{favorite:!item.favorite},item.revision);
      if(closed)return;updateEntry(next);scroll=top;render();
     }));fav.classList.add('cr-star');fav.setAttribute('aria-pressed',String(item.favorite));row.append(fav);
    }
    if(!pick){
     const more=symbol('more','管理角色 '+item.name,()=>{scroll=body.scrollTop;actions(item);});more.classList.add('cr-more');row.append(more);
    }
    body.append(row);
   }
   if(!rows.length){
    const empty=el('div','cr-empty');const art=el('span');art.innerHTML=icon(filter==='favorite'?'star':'profile');
    const title=q?'没有找到相关角色':filter==='trash'?'回收站是空的':filter==='favorite'?'还没有收藏角色':'还没有保存的角色';
    empty.append(art,el('strong','',title));
    if(!q&&filter==='all')empty.append(el('p','','填写一个名字，就可以保存常用角色。'));
    if(q||filter!=='all')empty.append(button('查看全部角色',()=>{filter='all';query='';search.value='';scroll=0;render();},'cr-link'));
    body.append(empty);
   }
   footer.replaceChildren();
   if(filter!=='trash'){
    if(pick&&seed)footer.append(button('另存当前资料',()=>edit(null,seed),'cr-action'));
    footer.append(button('＋ 新建角色',()=>edit(),'cr-primary'));
   }else footer.append(el('p','cr-hint','移入回收站不会改变已经制作的作品。'));
   body.scrollTop=scroll;
  }
  render();
 }
 function actions(item){
  mode='actions';reset('角色资料',symbol('back','返回角色库',back),symbol('close','关闭',()=>close()));
  const intro=el('div','cr-intro');intro.append(portrait(item,true),el('strong','',item.name));
  if(item.handle)intro.append(el('small','','@'+item.handle));body.append(intro);
  for(const [label,value] of [['备注',item.note],['英文名',item.english],['蓝 V 认证',item.verified?'已开启':'']])if(value){const row=el('div','cr-info');row.append(el('span','',label),el('p','',value));body.append(row);}
  const menu=el('div','cr-menu');body.append(menu);
  if(item.trashed){
   menu.append(button('恢复角色',()=>task(async()=>{const next=await changeCharacter(item.id,{trashed:false},item.revision);onRoleChange?.(next);if(closed)return;updateEntry(next);filter='all';query='';scroll=0;showList();say('角色已恢复');}),'cr-primary'));
   menu.append(button('永久删除',()=>{
    if(!confirm('永久删除「'+item.name+'」？关联作品将保留当前人物资料并解除同步，角色无法恢复。'))return;
    task(async()=>{
     if(!beforeErase)throw new Error('请从顶部角色库执行永久删除');
     say('正在保留关联作品资料…');
     const latest=await getCharacter(item.id);
     if(!latest?.trashed||latest.revision!==item.revision)throw new Error('角色状态已变化，请重新打开');
     await beforeErase(latest);
     try{await eraseCharacter(item.id,item.revision);}
     catch(error){throw new Error('关联资料已保留，角色删除未完成，请重新打开角色库检查。');}
     if(closed)return;list=list.filter(x=>x.id!==item.id);showList();say('角色已永久删除');
    });
   },'cr-action cr-danger'));
   return;
  }
  menu.append(button('编辑资料',()=>edit(item)),button('复制为新角色',()=>edit(null,{...item,name:item.name+' · 副本',favorite:false})),button('移入回收站',()=>{
   if(!confirm('将「'+item.name+'」移入回收站？已有作品不受影响。'))return;
   task(async()=>{const next=await deleteCharacter(item.id,item.revision);onRoleChange?.(next);if(closed)return;updateEntry(next);showList();say('已移入回收站');});
  },'cr-action cr-danger'));
 }
 function edit(item=null,initial=null){
  if(busy)return;
  if(mode==='list')scroll=body.scrollTop;
  mode='edit';
  const fromTemplate=!!pick&&!!seed&&initial===seed&&!item;
  const source=item||initial||{};
  const value={name:source.name||'',english:source.english||'',handle:(source.handle||'').replace(/^@+/,''),avatar:source.avatar||'',verified:!!source.verified,note:source.note||'',favorite:!!source.favorite};
  const save=button('保存',()=>{
   if(busy||composing)return;
   document.activeElement?.blur();
   value.name=name.value;
   value.english=english.input.value;
   value.handle=social.input.value.trim().replace(/^[@＠]+/,'');
   value.note=note.input.value;
   if(!value.name.trim()){say('请先填写角色名称');name.focus();return;}
   task(async()=>{
    const next=await saveCharacter(value,item?.id||'',item?.revision??null);
    if(item)onRoleChange?.(next);
    if(closed)return;
    modified=false;updateEntry(next);filter='all';query='';scroll=0;
    if(pick&&!item){
     if(fromTemplate){close(true);toast('已另存为新角色，当前作品未改变');}
     else{close(true);pick(next);}
     return;
    }
    showList();say(item?'角色资料已更新':'新角色已保存');
   });
  },'cr-link');
  reset(item?'编辑角色':fromTemplate?'另存新角色':'新建角色',symbol('back','返回',back),save);
  if(pick&&!item&&!fromTemplate)save.textContent='使用';
  const token=version;
  const intro=el('div','cr-intro');const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
  const avatar=button('',()=>picker.click(),'cr-avatar-button');avatar.setAttribute('aria-label','上传角色头像');
  const caption=button('',()=>picker.click(),'cr-link');
  const remove=button('移除头像',()=>{value.avatar='';modified=true;paint();},'cr-link cr-danger');
  const avatarTools=el('div','cr-avatar-tools');avatarTools.append(caption,remove);
  function paint(){
   avatar.replaceChildren(portrait(value,true));
   if(!value.avatar){const camera=el('span','cr-camera');camera.innerHTML=cameraIcon;avatar.append(camera);}
   caption.textContent=value.avatar?'更换头像':'上传头像';remove.hidden=!value.avatar;
  }
  paint();intro.append(avatar,avatarTools,picker);body.append(intro);
  picker.onchange=()=>{
   const file=picker.files?.[0];picker.value='';if(!file||busy)return;
   task(async()=>{
    say('正在处理头像…');const src=await compressLocalImage(file,{maxSize:400,quality:.88,square:true});
    if(closed||token!==version)return;value.avatar=src;modified=true;paint();say('');
   });
  };
  function field(key,label,placeholder,multi=false){
   const group=el('label','cr-field');
   const title=el('span','cr-field-title',label);group.append(title);
   const input=el(multi?'textarea':'input');if(!multi)input.type='text';
   input.value=value[key];input.placeholder=placeholder;input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;
   if(!multi)input.enterKeyHint='done';
   const commit=()=>{
    if(key==='handle'){
     const clean=input.value.replace(/^\s*[@＠]+/,'');
     if(clean!==input.value)input.value=clean;
    }
    value[key]=input.value;modified=true;
    if(key==='name'){
     if(!value.avatar)paint();
     if(value.name.trim()&&status.textContent==='请先填写角色名称')say('');
    }
    if(key==='handle'||key==='english')updateSummary();
   };
   input.addEventListener('input',e=>{if(!e.isComposing)commit();});
   input.addEventListener('compositionend',commit);
   input.addEventListener('blur',()=>{if(input.value!==value[key])commit();});
   if(!multi)input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!composing){e.preventDefault();input.blur();}});
   group.append(input);return {group,input,title};
  }
  function toggle(key,label){
   const row=el('label','cr-toggle');const input=el('input','switch');
   input.type='checkbox';input.checked=value[key];
   input.onchange=()=>{value[key]=input.checked;modified=true;if(key==='verified')updateSummary();};
   row.append(el('span','',label),input);return row;
  }
  const first=field('name','角色名称','填写角色名称');const name=first.input;
  name.required=true;name.setAttribute('aria-required','true');
  body.append(first.group);
  if(!item){
   const help=el('p','cr-field-help','只需填写名称即可保存，其他资料均为选填。');
   help.id='cr-name-help';name.setAttribute('aria-describedby',help.id);body.append(help);
  }
  const note=field('note','备注','方便自己辨认角色',true);
  note.title.append(el('small','cr-optional','选填'));
  note.input.rows=2;note.input.classList.add('cr-note');
  body.append(note.group,toggle('favorite','收藏角色'));
  const extra=el('details','cr-extra');extra.open=!!pick&&account;
  const summary=el('summary','cr-extra-summary');
  const labels=el('span','cr-extra-labels');
  const heading=el('span','cr-extra-title','更多资料');
  heading.append(el('small','cr-optional','选填'));
  const description=el('small','cr-extra-description');
  const arrow=el('span','cr-extra-arrow');arrow.innerHTML=icon('next');arrow.setAttribute('aria-hidden','true');
  labels.append(heading,description);summary.append(labels,arrow);
  const inside=el('div','cr-extra-body');
  const english=field('english','英文名','例如：Rabbit');
  const social=field('handle','社交账号','例如：rabbit');
  const prefix=el('span','cr-handle-prefix','@');prefix.setAttribute('aria-hidden','true');
  const handleBox=el('div','cr-handle-box');handleBox.append(prefix,social.input);social.group.append(handleBox);
  social.input.setAttribute('aria-label','社交账号，无需填写 @');
  social.input.setAttribute('autocorrect','off');
  const verified=toggle('verified','蓝 V 认证');
  const explanation=el('p','cr-extra-help','社交账号与认证仅用于支持这些资料的模板。');
  inside.append(english.group,social.group,verified,explanation);
  extra.append(summary,inside);body.append(extra);
  function updateSummary(){
   const parts=[value.english.trim(),value.handle.trim()?'@'+value.handle.trim().replace(/^[@＠]+/,''):'',value.verified?'蓝 V 认证':''].filter(Boolean);
   description.textContent=parts.length?parts.join(' · '):'英文名、社交账号与认证';
  }
  updateSummary();
  extra.addEventListener('toggle',()=>{
   if(closed||token!==version||!extra.isConnected)return;
   updateSummary();
   if(!extra.open)return;
   requestAnimationFrame(()=>{
    if(closed||token!==version||!extra.isConnected||!extra.open)return;
    const bounds=body.getBoundingClientRect();
    const rect=extra.getBoundingClientRect();
    const offset=Math.min(Math.max(0,rect.bottom-bounds.bottom+12),Math.max(0,rect.top-bounds.top-8));
    if(offset>0&&body.scrollTop>0)body.scrollTop+=offset;
   });
  });
  if(fromTemplate)body.append(el('p','cr-hint','保存为独立的新角色，不会覆盖已有角色或修改当前作品。'));
  if(item)body.append(el('p','cr-hint','修改后，关联作品中的对应资料会同步更新。'));
  footer.append(button(item?'保存修改':fromTemplate?'另存为新角色':pick?'保存并使用':'保存角色',()=>save.click(),'cr-primary'));
 }
 dialog.addEventListener('click',e=>{if(busy||composing){e.preventDefault();e.stopImmediatePropagation();}},true);
 dialog.addEventListener('compositionstart',()=>{composing=true;});dialog.addEventListener('compositionend',()=>{composing=false;});
 dialog.addEventListener('focusin',()=>requestAnimationFrame(viewport));
 dialog.oncancel=e=>{e.preventDefault();back();};dialog.onclose=cleanup;
 dialog.onclick=e=>{if(e.target===dialog&&!busy)back();};
 head.tabIndex=-1;head.setAttribute('aria-label',pick?'选择角色':'角色库');
 head.setAttribute('autofocus','');
 try{dialog.showModal();}catch{cleanup();toast('当前浏览器无法打开角色库');return;}
 try{head.focus({preventScroll:true});}catch{head.focus();}
 window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);viewport();
 head.append(symbol('close','关闭',()=>close()),el('strong','',pick?'选择角色':'角色库'),el('span'));
 task(async()=>{
  say('正在读取本机角色…');
  try{list=await getCharacters(!pick);if(!closed)showList();}
  catch(e){if(!closed){say(characterError(e));footer.append(button('关闭',()=>close()));}}
 });
}
