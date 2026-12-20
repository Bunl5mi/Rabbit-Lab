import {cameraIcon,icon} from '../icons.js';
import {renderFields} from './fields.js';
import {compressLocalImage,isLocalImage} from '../core/images.js';
import {getCharacter,saveCharacter,characterValues,characterError} from '../core/characters.js?v=roles-cf4faad';
import {openCharacters} from './characters.js?v=roles-cf4faad';

function el(tag,cls,text){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;
 return node;
}
function button(text,cls,fn){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}

export function renderProfile(root,api){
 const data=api.read();
 root.className='profile-panel';
 let selected=null,available=true,roleBusy=false;
 const top=el('div','profile-top');
 const avatar=el('button','profile-avatar');avatar.type='button';avatar.setAttribute('aria-label','更换头像');
 const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const hasAvatar=isLocalImage(data.avatar);
 if(hasAvatar){const img=el('img');img.src=data.avatar;img.alt='';avatar.append(img);}
 else avatar.textContent=Array.from(data.name.trim())[0]||'兔';
 const choose=el('div','profile-choose');
 const select=button('','cr-choose',()=>{
  if(!api.current()||roleBusy)return;
  const current=api.read();
  openCharacters({selected:current.roleId,seed:current,toast:api.toast,pick:role=>{
   if(!api.current())return;
   api.patch(characterValues(role));api.toast('已使用角色资料');
  },onClose:()=>{if(api.current())loadSelected();}});
 });
 select.setAttribute('aria-label','从公共角色库选择账号');
 const selectText=el('span','','从角色库选择');select.append(selectText);select.insertAdjacentHTML('beforeend',icon('next'));
 const tools=el('div','profile-avatar-tools');
 const avatarWrap=el('div','profile-avatar-wrap');
 const upload=button('','profile-camera',()=>picker.click());
 upload.innerHTML=cameraIcon;
 upload.setAttribute('aria-label',hasAvatar?'更换头像':'上传头像');
 upload.title=hasAvatar?'更换头像':'上传头像';
 const remove=button('','profile-avatar-remove',()=>api.patch({avatar:''}));
 remove.innerHTML=icon('close');
 remove.setAttribute('aria-label','移除头像');
 remove.title='移除头像';
 remove.hidden=!hasAvatar;
 avatar.onclick=()=>picker.click();
 avatar.setAttribute('aria-label',hasAvatar?'更换头像':'上传头像');
 avatarWrap.append(avatar,remove);
 tools.append(upload);
 choose.append(select,tools);
 top.append(avatarWrap,choose,picker);
 root.append(top);
 const fields=el('div','profile-fields');root.append(fields);
 renderFields(fields,[{type:'text',key:'name',label:'用户名'},{type:'text',key:'handle',label:'用户 ID'},{type:'toggle',key:'verified',label:'蓝 V 认证'}],data,(key,value,merge)=>{
  api.change(key,value,merge);
  if(key==='name'&&!hasAvatar)avatar.textContent=Array.from(value.trim())[0]||'兔';
 },api.open);
 const handle=fields.querySelector('#field-handle');
 handle.placeholder='无需填写 @';handle.autocapitalize='off';handle.spellcheck=false;
 fields.querySelector('#field-name').placeholder='填写显示名称';
 const actions=el('div','profile-actions');
 const hint=el('p','hint','调用角色不会自动同步。修改当前账号不影响角色库。');
 const add=button('另存新角色','profile-primary',()=>save(false));
 const update=button('更新角色','',()=>save(true));
 const del=button('取消关联','',()=>{if(api.current())api.patch({roleId:''});});
 actions.append(add,update,del);root.append(actions,hint);
 function syncButtons(){
  add.disabled=!available||roleBusy;update.disabled=!selected||roleBusy;del.disabled=!api.read().roleId||roleBusy;
  select.disabled=roleBusy;
  selectText.textContent=selected?selected.name:'从角色库选择';
 }
 async function loadSelected(){
  const id=api.read().roleId;
  selected=null;syncButtons();if(!id)return;
  try{
   const entry=await getCharacter(id);
   if(!api.current()||api.read().roleId!==id)return;
   selected=entry&&!entry.trashed?entry:null;available=true;
   hint.textContent=selected?'资料独立使用，只有点击「更新角色」才会修改角色库。':'原角色已不可用，当前账号资料仍然保留。';
  }catch(e){if(!api.current())return;available=false;hint.textContent=characterError(e);}
  if(api.current())syncButtons();
 }
 async function save(refresh){
  if(!available||roleBusy||!api.current())return;
  const current=api.read();
  if(!current.name.trim()){api.toast('请先填写用户名');return;}
  if(refresh&&(!selected||!confirm('更新角色「'+selected.name+'」的头像、名称、账号和认证？英文名与备注保持不变。')))return;
  const previous=selected;roleBusy=true;syncButtons();
  try{
   const entry=await saveCharacter({name:current.name,handle:current.handle,avatar:current.avatar,verified:current.verified},refresh?previous.id:'',refresh?previous.revision:null);
   if(!api.current())return;
   selected=entry;
   if(api.read().roleId!==entry.id)api.patch({roleId:entry.id});
   else syncButtons();
   api.toast(refresh?'角色资料已更新':'已保存新角色');
  }catch(e){if(api.current())api.toast(characterError(e));}
  finally{roleBusy=false;if(api.current())syncButtons();}
 }
 loadSelected();
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  const disabled=[avatar,upload,remove,select,add,update,del];
  const old=disabled.map(b=>b.disabled);roleBusy=true;disabled.forEach(b=>b.disabled=true);
  upload.classList.add('is-loading');
  upload.setAttribute('aria-busy','true');
  upload.setAttribute('aria-label','正在处理头像');
  try{
   const source=await compressLocalImage(file,{maxSize:320,quality:.86,square:true});
   if(!api.current())return;
   api.patch({avatar:source});api.toast('头像已更新');
  }catch(e){if(api.current())api.toast(e.message||'图片处理失败');}
  finally{roleBusy=false;if(api.current()){disabled.forEach((b,i)=>b.disabled=old[i]);syncButtons();upload.classList.remove('is-loading');upload.removeAttribute('aria-busy');upload.setAttribute('aria-label',hasAvatar?'更换头像':'上传头像');}}
 };
}
