import {cameraIcon,icon} from '../icons.js';
import {renderFields} from './fields.js';
import {compressLocalImage,isLocalImage} from '../core/images.js';
import {characterPicker} from './characters.js?v=picker-d557eec';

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
 let roleBusy=false;
 const top=el('div','profile-top');
 const avatar=el('button','profile-avatar');avatar.type='button';avatar.setAttribute('aria-label','更换头像');
 const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const hasAvatar=isLocalImage(data.avatar);
 if(hasAvatar){const img=el('img');img.src=data.avatar;img.alt='';avatar.append(img);}
 else avatar.textContent=Array.from(data.name.trim())[0]||'兔';
 const choose=el('div','profile-choose');
 const select=characterPicker(api,{
  account:true,label:'从公共角色库选择推文账号',
  apply:values=>api.patch(values)
 });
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
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file||roleBusy||!api.current())return;
  const disabled=[avatar,upload,remove,select];
  roleBusy=true;disabled.forEach(b=>b.disabled=true);
  upload.classList.add('is-loading');
  upload.setAttribute('aria-busy','true');
  upload.setAttribute('aria-label','正在处理头像');
  try{
   const source=await compressLocalImage(file,{maxSize:320,quality:.86,square:true});
   if(!api.current())return;
   api.patch({avatar:source});api.toast('头像已更新');
  }catch(e){if(api.current())api.toast(e.message||'图片处理失败');}
  finally{roleBusy=false;if(api.current()){disabled.forEach(b=>b.disabled=false);upload.classList.remove('is-loading');upload.removeAttribute('aria-busy');upload.setAttribute('aria-label',hasAvatar?'更换头像':'上传头像');}}
 };
}
