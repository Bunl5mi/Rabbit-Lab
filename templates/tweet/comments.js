import {icon,cameraIcon} from '../../studio/icons.js';
import {renderFields} from '../../studio/ui/fields.js';
import {compressLocalImage,isLocalImage} from '../../studio/core/images.js';
import {characterValues,getCharacter,saveCharacter,characterError} from '../../studio/core/characters.js?v=roles-cf4faad';
import {openCharacters} from '../../studio/ui/characters.js?v=roles-cf4faad';
import {rollCommentMetrics,rollAllComments} from './social.js';
import {iconSlot} from './asset-icons.js';
import {grokIcon,verifiedIcon,commentMoreIcon,chevronIcon} from './icons.js';

function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function btn(text,fn,cls='lab-comment-btn'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function uid(){return globalThis.crypto?.randomUUID?.()||'cm_'+Date.now()+'_'+Math.random().toString(36).slice(2);}
function emptyComment(){return {id:uid(),roleId:'',name:'',handle:'',avatar:'',verified:false,time:'',translation:false,language:'英语',body:'',reply:'',retweet:'',like:'',views:''};}
export function normalizeComments(list){
 if(!Array.isArray(list))return [];
 const seen=new Set();
 return list.filter(c=>c&&typeof c==='object').map(source=>{
  const c=emptyComment();
  for(const key of Object.keys(c)){if(typeof source[key]===typeof c[key])c[key]=source[key];}
  if(!c.id||seen.has(c.id))c.id=uid();seen.add(c.id);
  if(!isLocalImage(c.avatar))c.avatar='';return c;
 });
}
function avatarNode(c,cls){
 const avatar=el('span',cls);
 if(isLocalImage(c.avatar)){
  const img=el('img');img.alt='';img.src=c.avatar;img.draggable=false;avatar.append(img);
 }else avatar.textContent=Array.from(c.name.trim())[0]||'兔';
 return avatar;
}
function textField(key,label){return {type:'text',key,label};}
export function renderCommentsPanel(root,api){
 const data=api.read();root.className='lab-comments-panel';
 const controls=el('div');root.append(controls);
 renderFields(controls,[{key:'commentsEnabled',label:'显示评论区',type:'toggle'}],data,(key,value)=>api.patch({[key]:value}),api.open);
 const add=btn('＋ 添加评论',()=>{
  const c=emptyComment();
  api.patch({commentsEnabled:true,comments:[...api.read().comments,c]},false);
  api.open('comment',c.id);
 },'lab-comment-btn primary');root.append(add);
 const list=el('div','lab-comment-list');root.append(list);
 if(!data.comments.length)list.append(el('p','hint','还没有评论，添加后会自动显示评论区。'));
 data.comments.forEach((c,index)=>{
  const row=el('div','lab-comment-row');
  const edit=btn('',()=>api.open('comment',c.id),'lab-comment-summary');
  const summary=el('span','lab-comment-summary-text');
  summary.append(el('strong','',c.name.trim()||'评论 '+(index+1)),el('small','',c.body.trim()||'尚未填写正文'));
  edit.append(avatarNode(c,'lab-comment-thumb'),summary);
  function move(step){
   const values=[...api.read().comments];const i=values.findIndex(item=>item.id===c.id);const j=i+step;
   if(i<0||j<0||j>=values.length)return;
   [values[i],values[j]]=[values[j],values[i]];api.patch({comments:values});
  }
  const up=btn('↑',()=>move(-1)),down=btn('↓',()=>move(1));
  up.disabled=index===0;down.disabled=index===data.comments.length-1;
  up.setAttribute('aria-label','上移评论');down.setAttribute('aria-label','下移评论');
  row.append(edit,up,down);list.append(row);
 });
 if(data.comments.length){
  root.append(btn('ROLL 全部评论互动数据',()=>{
   const current=api.read();api.patch({comments:rollAllComments(current.comments,current.views)});api.toast('评论互动数据已生成');
  }));
  if(!data.commentsEnabled)root.append(el('p','hint','评论区已隐藏，已有评论仍然保留。'));
 }
}
export function renderCommentPanel(root,api){
 const id=api.detail;
 const read=()=>api.read().comments.find(c=>c.id===id);
 const current=read();root.className='lab-comment-editor';
 if(!current){root.append(btn('返回评论管理',()=>api.open('comments')));return;}
 const groups=new Map();
 function update(values,refresh=false,merge=false,key=''){
  if(!api.current()||!read())return;
  const list=api.read().comments.map(c=>c.id===id?{...c,...values}:c);
  if(refresh){api.patch({comments:list});return;}
  if(merge){
   let entry=groups.get(key);const now=Date.now();
   if(!entry||now-entry.time>700)entry={token:Symbol(key)};
   entry.time=now;groups.set(key,entry);api.change('comments',list,entry.token);
  }else api.change('comments',list,false);
 }
 const change=(key,value,merge)=>update({[key]:value},key==='translation',merge,key);
 const head=el('div','lab-comment-profile');root.append(head);
 const avatar=btn('',null,'lab-comment-avatar-edit');avatar.append(avatarNode(current,'lab-comment-thumb'));
 const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const roles=btn('',()=>{
  if(!api.current()||!read())return;
  openCharacters({selected:read().roleId,seed:read(),toast:api.toast,pick:role=>{
   if(!api.current()||!read())return;
   update(characterValues(role),true);api.toast('已使用角色资料');
  },onClose:()=>{if(api.current())refreshRole();}});
 },'cr-choose');
 roles.setAttribute('aria-label','从公共角色库选择评论账号');
 const roleLabel=el('span','','从角色库选择');roles.append(roleLabel);roles.insertAdjacentHTML('beforeend',icon('next'));
 async function refreshRole(){
  const roleId=read()?.roleId;
  roleLabel.textContent='从角色库选择';if(!roleId)return;
  try{const entry=await getCharacter(roleId);if(api.current()&&read()?.roleId===roleId&&entry&&!entry.trashed)roleLabel.textContent=entry.name;}catch{}
 }
 refreshRole();
 const upload=btn('',()=>picker.click(),'profile-camera');upload.innerHTML=cameraIcon;upload.setAttribute('aria-label','选择评论头像');
 avatar.onclick=()=>picker.click();avatar.setAttribute('aria-label','更换评论头像');
 head.append(avatar,roles,upload,picker);
 const roleTools=el('div','cr-account-tools');
 const saveRole=btn('另存新角色',async()=>{
  const item=read();if(!api.current()||!item||saveRole.disabled)return;
  if(!item.name.trim()){api.toast('请先填写评论用户名');return;}
  saveRole.disabled=true;
  try{
   const entry=await saveCharacter({name:item.name,handle:item.handle,avatar:item.avatar,verified:item.verified});
   if(!api.current()||!read())return;
   if(read()===item)update({roleId:entry.id},true);
   api.toast('评论账号已保存为角色');
  }catch(e){if(api.current())api.toast(characterError(e));}
  finally{if(api.current())saveRole.disabled=false;}
 },'cr-link');
 roleTools.append(saveRole);
 if(current.roleId)roleTools.append(btn('取消关联',()=>update({roleId:''},true),'cr-link'));
 root.append(roleTools);
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  upload.disabled=avatar.disabled=roles.disabled=saveRole.disabled=true;upload.classList.add('is-loading');
  try{
   const source=await compressLocalImage(file,{maxSize:240,quality:.84,square:true});
   if(api.current())update({avatar:source},true);
  }catch(e){if(api.current())api.toast(e.message||'头像处理失败');}
  finally{if(api.current()){upload.disabled=avatar.disabled=roles.disabled=saveRole.disabled=false;upload.classList.remove('is-loading');}}
 };
 if(current.avatar)root.append(btn('移除头像',()=>update({avatar:''},true),'lab-comment-remove-avatar'));
 function fields(items,cls=''){
  const host=el('div',cls);root.append(host);renderFields(host,items,current,change,api.open);return host;
 }
 const account=fields([textField('name','用户名'),textField('handle','用户 ID')],'lab-comment-pair');
 account.querySelector('#field-handle').placeholder='无需填写 @';
 fields([{type:'toggle',key:'verified',label:'蓝 V 认证'}]);
 const body=fields([{type:'textarea',key:'body',label:'评论正文'}]);
 body.querySelector('textarea').placeholder='输入评论内容……';
 const time=fields([textField('time','发布时间')]);time.querySelector('input').placeholder='留空显示：刚刚';
 fields([{type:'toggle',key:'translation',label:'显示翻译提示'}]);
 if(current.translation)fields([textField('language','原文语言')]);
 root.append(btn('ROLL 本条评论互动数据',()=>{
  const d=api.read();const index=d.comments.findIndex(c=>c.id===id);
  update(rollCommentMetrics(d.views,Math.max(index,0)),true);api.toast('本条评论数据已生成');
 }));
 fields([textField('reply','回复'),textField('retweet','转发'),textField('like','点赞'),textField('views','浏览量')],'lab-comment-pair');
 root.append(btn('删除这条评论',()=>{
  if(!confirm('确定删除这条评论吗？'))return;
  const comments=api.read().comments.filter(c=>c.id!==id);
  api.patch({comments},false);api.back();api.toast('评论已删除，可撤回');
 },'lab-comment-btn danger'));
}
export function renderComments(root,data){
 if(!data.commentsEnabled)return;
 const area=el('section','lab-tw-comments');
 const filter=btn('',null,'lab-tw-comment-filter');filter.dataset.edit='comments';
 const left=el('span','','相关');left.insertAdjacentHTML('beforeend',chevronIcon);
 const right=el('span','','查看引用');right.insertAdjacentHTML('beforeend',chevronIcon);
 filter.append(left,right);area.append(filter);
 data.comments.forEach((c,index)=>{
  const card=el('article','lab-tw-comment');
  card.dataset.edit='comment';card.dataset.field=c.id;card.tabIndex=0;
  card.setAttribute('role','button');card.setAttribute('aria-label','编辑评论 '+(index+1));
  card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}};
  card.append(avatarNode(c,'lab-tw-comment-avatar'));
  const main=el('div','lab-tw-comment-main');
  const head=el('div','lab-tw-comment-head');
  head.append(el('strong','',c.name.trim()||'评论用户'));
  if(c.verified){const badge=el('span','tw-badge');badge.innerHTML=verifiedIcon;head.append(badge);}
  const handle='@'+(c.handle.trim().replace(/^@+/,'')||'username')+' · '+(c.time.trim()||'刚刚');
  head.append(el('span','lab-tw-comment-handle',handle));
  main.append(head);
  const tools=el('div','lab-tw-comment-tools');
  const grok=el('span','lab-tw-comment-grok');grok.innerHTML=grokIcon;
  const more=el('span','lab-tw-comment-more');more.innerHTML=commentMoreIcon;
  tools.append(grok,more);main.append(tools);
  if(c.translation){
   const translation=el('div','lab-tw-comment-translation');
   const symbol=el('span','tw-translation-grok');symbol.innerHTML=grokIcon;
   translation.append(symbol,el('span','','翻译自 '+(c.language.trim()||'英语')));
   main.append(translation);
  }
  main.append(el('div','lab-tw-comment-body',c.body));
  const actions=el('div','tw-comment-pieces');
  const metrics=[['reply','回复',15.1],['retweet','转发',17.6],['like','点赞',15.7],['views','浏览量',12.1]];
  metrics.forEach(([key,label,width],i)=>{
   const item=el('span','tw-comment-piece');
   item.append(iconSlot('comments',data.dark,i,width,'评论'+label),el('span','tw-comment-piece-number',c[key]));
   actions.append(item);
  });
  const bookmark=el('span','tw-comment-piece-end');
  bookmark.append(iconSlot('comments',data.dark,4,12.9,'评论书签'));
  const share=el('span','tw-comment-piece-end');
  share.append(iconSlot('comments',data.dark,5,13.9,'评论分享'));
  actions.append(bookmark,share);
  main.append(actions);card.append(main);area.append(card);
 });
 if(!data.comments.length){const add=btn('＋ 添加评论',null,'lab-tw-comment-empty');add.dataset.edit='comments';area.append(add);}
 root.append(area);
}
