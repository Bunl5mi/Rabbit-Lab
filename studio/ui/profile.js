import {cameraIcon,icon} from '../icons.js';
import {renderFields} from './fields.js';
import {compressLocalImage,isLocalImage} from '../core/images.js';
import {getCharacters,saveCharacter,deleteCharacter,characterValues} from '../core/characters.js';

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
 let roles=[],available=true;
 try{roles=getCharacters();}catch(e){available=false;}
 const selected=roles.find(item=>item.id===data.roleId);
 const top=el('div','profile-top');
 const avatar=el('button','profile-avatar');avatar.type='button';avatar.setAttribute('aria-label','更换头像');
 const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const hasAvatar=isLocalImage(data.avatar);
 if(hasAvatar){const img=el('img');img.src=data.avatar;img.alt='';avatar.append(img);}
 else avatar.textContent=Array.from(data.name.trim())[0]||'兔';
 const choose=el('div','profile-choose');
 const select=el('select');select.setAttribute('aria-label','选择已保存的角色');
 select.add(new Option('当前账号 · 未关联角色',''));
 for(const role of roles){select.add(new Option(role.name+(role.handle?'  @'+role.handle:''),role.id));}
 select.value=selected?selected.id:'';select.disabled=!available;
 select.onchange=()=>{
  if(!select.value){api.patch({roleId:''});return;}
  const role=roles.find(r=>r.id===select.value);
  if(role){api.patch(characterValues(role));api.toast('已切换角色');}
 };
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
 function storageError(e){
  api.toast(e.name==='QuotaExceededError'?'存储空间不足，角色未保存':e.message==='请先填写用户名'?e.message:'角色库操作失败，请重新打开');
 }
 function save(update){
  if(!available||!api.current())return;
  const current=api.read();
  if(!current.name.trim()){api.toast('请先填写用户名');return;}
  if(update&&(!selected||!confirm('更新角色「'+selected.name+'」的账号资料吗？')))return;
  try{
   const entry=saveCharacter(current,update?selected.id:'');
   api.patch({roleId:entry.id});api.toast(update?'角色资料已更新':'已另存新角色');
  }catch(e){storageError(e);}
 }
 const add=button('＋ 另存新角色','profile-primary',()=>save(false));
 const update=button('更新角色','',()=>save(true));
 const del=button('删除','profile-danger',()=>{
  if(!selected||!confirm('删除角色「'+selected.name+'」吗？\n当前推文中的账号资料会保留。'))return;
  try{deleteCharacter(selected.id);api.patch({roleId:''});api.toast('角色已删除');}catch(e){storageError(e);}
 });
 add.disabled=!available;update.disabled=!selected;del.disabled=!selected;
 actions.append(add,update,del);root.append(actions);
 root.append(el('p','hint',available?'切换角色不影响正文。修改后需点「更新角色」才会覆盖角色库。':'角色库无法读取，暂时不能保存或删除角色。'));
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  const disabled=[avatar,upload,remove,select,add,update,del];
  const old=disabled.map(b=>b.disabled);disabled.forEach(b=>b.disabled=true);
  upload.classList.add('is-loading');
  upload.setAttribute('aria-busy','true');
  upload.setAttribute('aria-label','正在处理头像');
  try{
   const source=await compressLocalImage(file,{maxSize:320,quality:.86,square:true});
   if(!api.current())return;
   api.patch({avatar:source});api.toast('头像已更新');
  }catch(e){if(api.current())api.toast(e.message||'图片处理失败');}
  finally{if(api.current()){disabled.forEach((b,i)=>b.disabled=old[i]);upload.classList.remove('is-loading');upload.removeAttribute('aria-busy');upload.setAttribute('aria-label',hasAvatar?'更换头像':'上传头像');}}
 };
}
