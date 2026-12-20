import {renderFields} from '../../studio/ui/fields.js';
import {compressLocalImage} from '../../studio/core/images.js';
import {getCharacter,saveCharacter,characterError} from '../../studio/core/characters.js?v=roles-cf4faad';
import {openCharacters} from '../../studio/ui/characters.js?v=review-b75ddcf';
import {icon} from '../../studio/icons.js';
import {wereadRanks,wereadBadges} from './assets.js';
import {rating,rollTag,rollRating,newTag,newReview,numberText,month} from './model.js';

function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function btn(label,fn,cls='wr-button'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
function hint(root,text){root.append(el('p','hint',text));}
function fields(root,items,data,change,open){const box=el('div');root.append(box);renderFields(box,items,data,change,open);return box;}
function numeric(root,key,label,value,change,options={}){
 const row=el('div','field'),title=el('label','field-title',label),input=el('input');
 input.type='text';input.inputMode=options.decimal?'decimal':'numeric';input.id='field-'+key;title.htmlFor=input.id;
 input.value=value;input.placeholder=options.placeholder||'';input.autocomplete='off';
 const clean=()=>numberText(input.value,!options.decimal,options.max??1000000000);
 input.oninput=()=>{if(!input.value.trim()||Number.isFinite(Number(input.value.replace(/[,，\s]/g,''))))change(clean(),true);};
 input.onblur=()=>{input.value=clean();change(input.value,true);};
 input.onkeydown=e=>{if(e.key==='Enter')input.blur();};
 row.append(title,input);root.append(row);return input;
}
function upload(root,api,source,avatar,apply){
 const wrap=el('div','wr-upload');const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const preview=btn('',()=>picker.click(),'wr-upload-preview'+(avatar?' avatar':''));preview.setAttribute('aria-label',avatar?'更换头像':'更换封面');
 if(source){const image=el('img');image.alt='';image.src=source;preview.append(image);}else preview.innerHTML=icon('picture');
 const actions=el('div','wr-upload-actions');
 const select=btn((source?'更换':'选择')+(avatar?'头像':'书籍封面'),()=>picker.click(),'wr-button primary');
 const remove=btn('移除图片',()=>apply(''));remove.hidden=!source;
 actions.append(select,remove);wrap.append(preview,actions,picker);root.append(wrap);
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  preview.disabled=select.disabled=remove.disabled=true;select.textContent='正在处理…';
  try{
   const src=await compressLocalImage(file,{maxSize:avatar?260:1100,quality:.9,square:avatar});
   if(!api.current())return;
   if(src.length>(avatar?350000:1700000))throw new Error('图片过大，请选择较小的图片');
   apply(src);api.toast(avatar?'头像已更新':'封面已更新');
  }catch(error){if(api.current()){api.toast(error.message||'图片处理失败');api.refresh();}}
 };
}
export function coverPanel(root,api){
 root.className='wr-editor';upload(root,api,api.read().cover,false,src=>api.patch({cover:src}));
 hint(root,'封面按原版 3:4 比例居中显示。');
}
export function readersPanel(root,api){
 root.className='wr-editor';const d=api.read();
 numeric(root,'todayReading','今日在读人数',d.todayReading,(v,m)=>api.change('todayReading',v,m),{placeholder:'249'});
 numeric(root,'readers','阅读人数 · 万人',d.readers,(v,m)=>api.change('readers',v,m),{decimal:true,placeholder:'5.8'});
 const box=fields(root,[{type:'text',key:'friends',label:'朋友在读'}],d,api.change,api.open);
 box.querySelector('input').placeholder='1 个朋友在读';
}
export function timePanel(root,api){
 root.className='wr-editor';const d=api.read();
 const pair=el('div','wr-pair');root.append(pair);
 numeric(pair,'hours','阅读小时',d.hours,(v,m)=>api.change('hours',v,m));
 numeric(pair,'minutes','阅读分钟',d.minutes,(v,m)=>api.change('minutes',v,m));
 numeric(root,'progress','阅读进度 · %',d.progress,(v,m)=>api.change('progress',v,m),{decimal:true,max:100,placeholder:'35'});
 hint(root,'分钟自动进位。小时和分钟均留空时显示 35 分钟。');
}
export function publishPanel(root,api){
 root.className='wr-editor';const d=api.read();
 numeric(root,'words','字数 · 万字',d.words,(v,m)=>api.change('words',v,m),{decimal:true,placeholder:'10.2'});
 const box=fields(root,[{type:'toggle',key:'publishSync',label:'同步当前年月'},{type:'text',key:'publish',label:'出版时间',visibleWhen:{publishSync:false}}],d,api.change,api.open);
 box.querySelector('#field-publish').placeholder=month();
 hint(root,'自定义出版时间留空时也会同步当前年月。');
}
export function assetPanel(kind){
 return (root,api)=>{
  root.className='wr-editor';const rank=kind==='rank';const source=rank?wereadRanks:wereadBadges;
  const grid=el('div','wr-asset-grid');root.append(grid);
  for(const [name,src] of Object.entries(source)){
   const b=btn('',()=>api.patch({[kind]:name}),'wr-asset-choice');
   b.setAttribute('aria-pressed',String(api.read()[kind]===name));b.setAttribute('aria-label',name);
   if(src){const image=el('img');image.src=src;image.alt=name;image.draggable=false;b.append(image);}else b.append(el('span','','不显示'));
   grid.append(b);
  }
 };
}
export function ratingPanel(root,api){
 root.className='wr-editor';const d=api.read();
 const summary=el('div','wr-rating-readout');root.append(summary);
 function sync(){const r=rating(api.read());summary.textContent='推荐值 '+(r.score?r.score+'%':'—')+'  ·  共 '+r.total+' 人评价';}
 sync();
 const tools=el('div','wr-pair');root.append(tools);
 tools.append(btn('ROLL 评价数据',()=>{api.patch(rollRating(api.read()));api.toast('推荐值和标签人数已生成');},'wr-button primary'),btn('选择推荐徽章',()=>api.open('badge')));
 for(const [key,label] of [['good','推荐人数'],['average','一般人数'],['bad','不行人数']])numeric(root,key,label,d[key],(v,m)=>{api.change(key,v,m);sync();});
 if(!d.showRating)hint(root,'当前为简洁版，切换到完整版即可显示推荐卡片。');
}
function updateItem(api,list,id,values,refresh=false,merge=false){
 if(!api.current())return;
 const source=api.read()[list];const old=source.find(item=>item.id===id);if(!old)return;
 if(Object.entries(values).every(([k,v])=>old[k]===v))return;
 const next=source.map(item=>item.id===id?{...item,...values}:item);
 if(refresh)api.patch({[list]:next});else api.change(list,next,merge);
}
function mergeToken(){
 const groups=new Map();
 return key=>{const now=Date.now();let old=groups.get(key);if(!old||now-old.time>700)old={token:Symbol(key)};old.time=now;groups.set(key,old);return old.token;};
}
function move(api,key,id,step){
 const list=[...api.read()[key]];const i=list.findIndex(item=>item.id===id),j=i+step;
 if(i<0||j<0||j>=list.length)return;
 [list[i],list[j]]=[list[j],list[i]];api.patch({[key]:list});
}
function moveButtons(row,api,key,item,index,length){
 const up=btn('↑',()=>move(api,key,item.id,-1),'wr-move');const down=btn('↓',()=>move(api,key,item.id,1),'wr-move');
 up.disabled=index===0;down.disabled=index===length-1;
 up.setAttribute('aria-label','上移');down.setAttribute('aria-label','下移');row.append(up,down);
}
export function tagsPanel(root,api){
 root.className='wr-editor';const d=api.read();
 const tools=el('div','wr-pair');root.append(tools);
 tools.append(btn('＋ 添加标签',()=>{const item=newTag();api.patch({tags:[...api.read().tags,item]},false);api.open('tag',item.id);},'wr-button primary'),btn('ROLL 全部人数',()=>{
  const now=api.read(),total=rating(now).total;
  if(!total){api.toast('请先填写评价人数');return;}
  if(!now.tags.some(t=>t.name.trim())){api.toast('请先添加标签');return;}
  api.patch({tags:now.tags.map(t=>rollTag(t,total))});api.toast('标签人数已生成');
 }));
 d.tags.forEach((item,i)=>{
  const row=el('div','wr-list-row');const edit=btn('',()=>api.open('tag',item.id),'wr-list-summary');
  edit.append(el('strong','',item.name||'未命名标签'),el('small','',item.count?item.count+' 人':'未填写人数'));
  row.append(edit);moveButtons(row,api,'tags',item,i,d.tags.length);root.append(row);
 });
 if(!d.tags.length)hint(root,'没有标签时，成品自动隐藏标签区域。');
 if(!d.showRating)hint(root,'标签仅在完整版中显示。');
}
export function tagPanel(root,api){
 root.className='wr-editor';const id=api.detail;const read=()=>api.read().tags.find(t=>t.id===id);const d=read();
 if(!d){root.append(btn('返回标签管理',api.back));return;}
 const token=mergeToken();
 fields(root,[{type:'text',key:'name',label:'标签文字'}],d,(key,value)=>updateItem(api,'tags',id,{[key]:value},false,token(key)),api.open);
 numeric(root,'count','标签人数',d.count,v=>updateItem(api,'tags',id,{count:v},false,token('count')));
 root.append(btn('ROLL 本条标签人数',()=>{
  const tag=read();if(!tag)return;const total=rating(api.read()).total;
  if(!total){api.toast('请先填写评价人数');return;}
  if(!tag.name.trim()){api.toast('请先填写标签文字');return;}
  updateItem(api,'tags',id,{count:rollTag(tag,total).count},true);
 },'wr-button primary'));
 root.append(btn('删除标签',()=>{
  if(!confirm('删除这条标签吗？'))return;
  api.patch({tags:api.read().tags.filter(t=>t.id!==id)},false);api.back();api.toast('标签已删除，可撤回');
 },'wr-button danger'));
}
export function addReview(api){
 const review=newReview();
 api.patch({reviews:[...api.read().reviews,review]},false);api.open('review',review.id);
}
export function reviewsPanel(root,api){
 root.className='wr-editor';const list=api.read().reviews;
 root.append(btn('＋ 添加书评',()=>addReview(api),'wr-button primary'));
 list.forEach((item,i)=>{
  const row=el('div','wr-list-row');const edit=btn('',()=>api.open('review',item.id),'wr-list-summary');
  edit.append(el('strong','',item.name.trim()||'书评 '+(i+1)),el('small','',item.body.trim()||'尚未填写正文'));
  row.append(edit);moveButtons(row,api,'reviews',item,i,list.length);root.append(row);
 });
 if(!list.length)hint(root,'尚未添加书评。没有书评时，页面只显示书籍资料及已开启的推荐卡片。');
}
export function reviewPanel(root,api){
 root.className='wr-editor';const id=api.detail;const read=()=>api.read().reviews.find(r=>r.id===id);const d=read();
 if(!d){root.append(btn('返回书评管理',()=>api.open('reviews')));return;}
 root.dataset.reviewEditor=id;
 const token=mergeToken();const update=(values,refresh=false,key='')=>updateItem(api,'reviews',id,values,refresh,key?token(key):false);
 let selected=null,busy=false,loading=false,loadVersion=0;
 const profileTop=el('div','wr-person-top');
 root.classList.add('wr-review-editor');
 const identity=el('div','wr-person-identity');
 const nameField=el('label','field wr-person-name-field');
 const nameLabel=el('span','field-title','书评名称');
 const nameInput=el('input');nameInput.type='text';nameInput.id='field-name';nameInput.value=d.name;nameInput.placeholder='点击填写名称';nameInput.autocomplete='off';nameInput.autocapitalize='off';nameInput.spellcheck=false;nameInput.enterKeyHint='done';
 nameInput.setAttribute('aria-label','书评人物名称');
 nameField.append(nameLabel,nameInput);identity.append(nameField);
 const avatarBox=el('div','wr-person-avatar-box');
 const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const avatar=btn('',()=>picker.click(),'wr-person-avatar');
 avatar.setAttribute('aria-label',d.avatar?'更换头像':'上传头像');
 if(d.avatar){const image=el('img');image.src=d.avatar;image.alt='';image.draggable=false;avatar.append(image);}
 else avatar.textContent=Array.from(d.name.trim())[0]||'兔';
 const remove=btn('',()=>{if(!busy&&api.current())update({avatar:''},true);},'wr-person-remove');
 remove.innerHTML=icon('close');remove.hidden=!d.avatar;remove.setAttribute('aria-label','移除头像');
 avatarBox.append(avatar,remove);
 const choose=btn('',()=>{
  if(busy||!api.current()||!read())return;
  document.activeElement?.blur();
  const current=read();
  openCharacters({selected:current.roleId||'',seed:{name:current.name,avatar:current.avatar},toast:api.toast,pick:role=>{
   if(!api.current()||!read())return;
   update({roleId:role.id,name:role.name,avatar:role.avatar},true);
   api.toast('已使用角色头像和名称');
  },onClose:()=>{if(api.current())loadSelected();}});
 },'wr-person-choose');
 choose.setAttribute('aria-label','从公共角色库选择书评人物');
 choose.dataset.reviewCharacter='true';
 const chooseLabel=el('span','','从角色库选择');choose.append(chooseLabel);choose.insertAdjacentHTML('beforeend',icon('next'));
 const camera=btn('',()=>picker.click(),'wr-person-camera');
 camera.innerHTML=icon('picture');camera.append(el('span','',d.avatar?'更换头像':'上传头像'));camera.setAttribute('aria-label','从手机相册上传头像');
 profileTop.append(avatarBox,identity,picker);root.append(profileTop);
 const personTools=el('div','wr-person-tools');personTools.append(choose,camera);root.append(personTools);
 function changeName(){
  if(!api.current()||!read())return;
  const value=nameInput.value;update({name:value},false,'name');
  if(!read()?.avatar)avatar.textContent=Array.from(value.trim())[0]||'兔';
 }
 nameInput.addEventListener('input',e=>{if(!e.isComposing)changeName();});
 nameInput.addEventListener('compositionend',changeName);
 nameInput.addEventListener('blur',changeName);
 nameInput.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();nameInput.blur();}});
 const profile=fields(root,[{type:'text',key:'status',label:'阅读状态'}],d,(key,value)=>update({[key]:value},false,key),api.open);
 profile.classList.add('wr-person-fields');
 profile.querySelector('#field-status').placeholder='读完推荐';
 const roleActions=el('div','wr-person-actions');
 const addRole=btn('另存新角色',()=>saveRole(false),'wr-person-action primary');
 const editRole=btn('更新角色',()=>saveRole(true),'wr-person-action');
 const detach=btn('取消关联',()=>{if(!busy&&api.current())update({roleId:''},true);},'wr-person-action');
 roleActions.append(addRole,editRole,detach);root.append(roleActions);
 const roleHint=el('p','hint wr-person-hint');roleHint.hidden=true;root.append(roleHint);
 function sync(){
  const value=read();
  chooseLabel.textContent=selected?'切换角色 · '+selected.name:'从角色库选择';
  nameInput.disabled=busy;
  choose.disabled=avatar.disabled=camera.disabled=remove.disabled=busy;
  addRole.disabled=busy;editRole.disabled=busy||loading||!selected;detach.disabled=busy||!value?.roleId;
  profile.querySelectorAll('input').forEach(input=>input.disabled=busy);
 }
 async function loadSelected(){
  const request=++loadVersion;const roleId=read()?.roleId;
  selected=null;loading=!!roleId;roleHint.hidden=true;sync();
  if(!roleId)return;
  try{
   const entry=await getCharacter(roleId);
   if(!api.current()||request!==loadVersion||read()?.roleId!==roleId)return;
   selected=entry&&!entry.trashed?entry:null;
   if(!selected){roleHint.textContent='原角色已不可用，当前书评资料仍然保留。';roleHint.hidden=false;}
  }catch(error){
   if(api.current()&&request===loadVersion){roleHint.textContent=characterError(error);roleHint.hidden=false;}
  }finally{if(api.current()&&request===loadVersion){loading=false;sync();}}
 }
 async function saveRole(refresh){
  if(busy||!api.current())return;
  const current=read();if(!current)return;
  if(!current.name.trim()){api.toast('请先填写用户名');return;}
  const old=selected;
  if(refresh&&(!old||loading||current.roleId!==old.id||!confirm('更新角色「'+old.name+'」的头像和名称？其他角色资料保持不变。')))return;
  busy=true;sync();
  try{
   const entry=await saveCharacter({name:current.name,avatar:current.avatar},refresh?old.id:'',refresh?old.revision:null);
   if(!api.current()||!read())return;
   selected=entry;
   if(read().roleId!==entry.id)update({roleId:entry.id},true);
   else{roleHint.hidden=true;sync();}
   api.toast(refresh?'角色资料已更新':'已保存新角色');
  }catch(error){if(api.current())api.toast(characterError(error));}
  finally{busy=false;if(api.current())sync();}
 }
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file||busy||!api.current())return;
  busy=true;sync();chooseLabel.textContent='正在处理头像…';
  try{
   const src=await compressLocalImage(file,{maxSize:260,quality:.9,square:true});
   if(!api.current()||!read())return;
   if(src.length>350000)throw new Error('图片过大，请选择较小的图片');
   update({avatar:src},true);api.toast('头像已更新');
  }catch(error){if(api.current())api.toast(error.message||'头像处理失败');}
  finally{busy=false;if(api.current())sync();}
 };
 loadSelected();
 const pair=el('div','wr-pair');root.append(pair);
 numeric(pair,'like','点赞',d.like,v=>update({like:v},false,'like'));
 numeric(pair,'comment','评论',d.comment,v=>update({comment:v},false,'comment'));
 const write=el('div','wr-pair');root.append(write);
 write.append(btn('编辑正文',()=>api.open('body',id),'wr-button primary'),btn('专注写作',()=>api.open('focusBody',id)));
 root.append(btn('删除这条书评',()=>{
  if(!confirm('删除当前书评吗？可以通过撤回恢复。'))return;
  api.patch({reviews:api.read().reviews.filter(r=>r.id!==id)},false);api.back();api.toast('书评已删除，可撤回');
 },'wr-button danger'));
}
