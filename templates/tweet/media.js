import {compressLocalImage,isLocalImage} from '../../studio/core/images.js';
import {cameraIcon} from '../../studio/icons.js';
import {renderFields} from '../../studio/ui/fields.js';

const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
const uid=()=>globalThis.crypto?.randomUUID?.()||'img_'+Date.now()+'_'+Math.random().toString(36).slice(2);
function button(text,fn,cls='lab-media-button'){
 const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.onclick=fn;return b;
}
function box(cls){const d=document.createElement('div');d.className=cls;return d;}
export function normalizeMedia(list){
 if(!Array.isArray(list))return [];
 return list.filter(item=>item&&isLocalImage(item.src)).slice(0,2).map(item=>({id:typeof item.id==='string'&&item.id?item.id:uid(),src:item.src,x:clamp(item.x,0,100,50),y:clamp(item.y,0,100,50),zoom:clamp(item.zoom,1,3,1)}));
}
export function paintMedia(frame,item){
 let image=frame.querySelector('img');
 if(!image){image=document.createElement('img');image.alt='';image.draggable=false;frame.append(image);}
 if(image.getAttribute('src')!==item.src)image.src=item.src;
 image.style.objectPosition=item.x+'% '+item.y+'%';
 image.style.transformOrigin=item.x+'% '+item.y+'%';
 image.style.transform='scale('+item.zoom+')';
}
export function renderMedia(container,data){
 if(!data.media.length)return;
 const group=box('lab-media-grid'+(data.media.length===2?' double':''));
 data.media.forEach((item,index)=>{
  const frame=button('',null,'lab-media-frame');frame.dataset.edit='crop';frame.dataset.field=item.id;frame.setAttribute('aria-label','编辑图片 '+(index+1));paintMedia(frame,item);group.append(frame);
 });
 container.append(group);
}
export function renderMediaPanel(root,api){
 const data=api.read(),list=data.media;
 root.className='lab-media-panel';
 const thumbs=box('lab-media-thumbs');
 list.forEach((item,index)=>{
  const frame=button('',()=>api.open('crop',item.id),'lab-media-frame');frame.setAttribute('aria-label','调整第 '+(index+1)+' 张图片');paintMedia(frame,item);thumbs.append(frame);
 });
 if(list.length)root.append(thumbs);
 const picker=document.createElement('input');picker.type='file';picker.accept='image/*';picker.hidden=true;
 const add=button('',()=>picker.click(),'lab-media-add');add.innerHTML=cameraIcon;add.append(document.createTextNode(list.length?'添加第二张图片':'选择推文图片'));
 add.hidden=list.length>=2;
 root.append(picker,add);
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  add.disabled=true;add.textContent='正在处理图片…';
  try{
   const src=await compressLocalImage(file,{maxSize:1200,quality:.84});
   if(!api.current())return;
   if(src.length>2200000){api.toast('图片过大，请换一张试试');api.refresh();return;}
   const current=api.read().media;if(current.length>=2)return;
   const item={id:uid(),src,x:50,y:50,zoom:1};
   api.patch({media:[...current,item]},false);
   api.open('crop',item.id);
  }catch(e){if(api.current()){api.toast(e.message||'图片处理失败');api.refresh();}}
 };
 if(list.length===2)root.append(button('交换左右图片',()=>api.patch({media:[list[1],list[0]]})));
 const hint=document.createElement('p');hint.className='hint';hint.textContent='最多两张，单图 5:3，双图 5:7。点击缩略图调整构图或删除。';root.append(hint);
}
export function renderCropPanel(root,api){
 const id=api.detail;
 const find=()=>api.read().media.find(item=>item.id===id);
 const item=find();
 if(!item){root.append(button('返回图片管理',()=>api.open('media')));return;}
 root.className='lab-crop-panel';
 const frame=box('lab-media-frame lab-crop-frame');
 if(api.read().media.length===2)frame.classList.add('portrait');
 paintMedia(frame,item);root.append(frame);
 const controls=box('lab-crop-controls');root.append(controls);
 function update(values,merge=false){
  if(!api.current()||!find())return;
  const list=api.read().media.map(m=>m.id===id?{...m,...values}:m);
  api.change('media',list,merge);
  paintMedia(frame,find());
 }
 renderFields(controls,[{key:'zoom',label:'缩放倍数',type:'range',min:1,max:3,step:.05,reset:1}],item,(key,value,merge)=>update({[key]:value},merge),api.open);
 let drag=null;
 frame.onpointerdown=e=>{
  if(!e.isPrimary||!find())return;
  const image=frame.querySelector('img');if(!image?.naturalWidth)return;
  frame.setPointerCapture(e.pointerId);
  const w=frame.clientWidth,h=frame.clientHeight,z=find().zoom;
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
  drag={id:e.pointerId,px:e.clientX,py:e.clientY,x:find().x,y:find().y,dx:Math.max(0,image.naturalWidth*scale*z-w),dy:Math.max(0,image.naturalHeight*scale*z-h),group:Symbol('crop')};
 };
 frame.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const x=drag.dx>.5?clamp(drag.x-(e.clientX-drag.px)*100/drag.dx,0,100,50):drag.x;
  const y=drag.dy>.5?clamp(drag.y-(e.clientY-drag.py)*100/drag.dy,0,100,50):drag.y;
  update({x,y},drag.group);
 };
 frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=()=>{drag=null;};
 const actions=box('lab-media-actions');
 actions.append(button('恢复居中',()=>{update({x:50,y:50,zoom:1});api.refresh();}),button('删除图片',()=>{
  if(!confirm('确定删除这张推文图片吗？'))return;
  api.patch({media:api.read().media.filter(m=>m.id!==id)},false);api.back();api.toast('图片已删除，可撤回');
 },'lab-media-button danger'));
 root.append(actions);
 const hint=document.createElement('p');hint.className='hint';hint.textContent='拖动图片调整构图，滑动缩放条放大。修改实时生效。';root.append(hint);
}
