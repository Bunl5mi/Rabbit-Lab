import {renderFields} from '../../studio/ui/fields.js';
import {compressLocalImage} from '../../studio/core/images.js';
import {cameraIcon} from '../../studio/icons.js';
export function el(tag,cls='',text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
export function btn(text,fn,cls='wk-btn'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
export function hint(text){return el('p','hint',text);}
export function actions(...nodes){const row=el('div','wk-actions');row.append(...nodes);return row;}
export function field(root,label,value,change,placeholder='',multi=false){
 const row=el('label','field');const title=el('span','field-title',label);const input=el(multi?'textarea':'input');
 if(!multi)input.type='text';input.value=value??'';input.placeholder=placeholder;
 input.oninput=()=>change(input.value,true);row.append(title,input);root.append(row);return input;
}
export function fields(root,list,data,change){const box=el('div');root.append(box);renderFields(box,list,data,change);return box;}
export const text=(key,label)=>({type:'text',key,label});
export const toggle=(key,label)=>({type:'toggle',key,label});
export const range=(key,label,min,max,step)=>({type:'range',key,label,min,max,step});
export const select=(key,label,options)=>({type:'select',key,label,options});
export function move(list,i,j){const copy=list.slice();if(i<0||j<0||i>=copy.length||j>=copy.length)return copy;[copy[i],copy[j]]=[copy[j],copy[i]];return copy;}
export function locate(node,flash=true){
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!node?.isConnected)return;
  const area=node.closest('#sheet-content');if(!area)return;
  const a=node.getBoundingClientRect(),b=area.getBoundingClientRect();
  area.scrollTo({top:Math.max(0,area.scrollTop+a.top-b.top-8),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  if(flash){node.classList.add('wk-target');setTimeout(()=>node.classList.remove('wk-target'),1100);}
 }));
}
export function colorField(root,label,value,change){
 const row=el('label','wk-color');const input=el('input');input.type='color';input.value=value;input.setAttribute('aria-label',label);
 input.oninput=()=>change(input.value,true);row.append(el('span','',label),input);root.append(row);
}
function readFile(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('读取图片失败'));reader.readAsDataURL(file);});}
export function imageControl(root,api,{value='',label='图片',maxSize=1200,square=false,save,thumb=true}){
 const box=el('div','wk-image-control');const input=el('input');input.type='file';input.accept='image/*';input.hidden=true;
 if(value&&thumb){const preview=el('img',square?'wk-local-thumb square':'wk-local-thumb');preview.alt=label;preview.src=value;box.append(preview);}
 const choose=btn('',()=>input.click(),'wk-upload');choose.innerHTML=cameraIcon;choose.append(document.createTextNode((value?'更换':'选择本地')+label));
 const remove=btn('移除'+label,()=>{if(!api.current()||!confirm('移除当前'+label+'吗？可撤回。'))return;save('');api.toast(label+'已移除');},'wk-btn wk-danger');remove.hidden=!value;
 box.append(input,actions(choose,remove));root.append(box);
 input.onchange=async()=>{
  const file=input.files?.[0];input.value='';if(!file)return;
  choose.disabled=true;remove.disabled=true;const old=choose.innerHTML;choose.textContent='正在处理图片…';
  try{
   if(file.type&&!file.type.startsWith('image/'))throw new Error('请选择图片文件');
   let src;
   if(file.type==='image/gif'&&file.size<650000){src=await readFile(file);}
   else{src=await compressLocalImage(file,{maxSize,quality:.86,square});}
   if(!api.current())return;
   if(src.length>2000000)throw new Error('图片过大，请选择较小的图片');
   if(!src.startsWith('data:image/'))throw new Error('图片读取失败');
   save(src);api.toast(label+'已添加');
  }catch(error){if(api.current())api.toast(error.message||'图片处理失败');}
  finally{if(choose.isConnected){choose.innerHTML=old;choose.disabled=false;remove.disabled=false;}}
 };
}
export function paintCover(img,c){img.style.objectPosition=c.x+'% '+c.y+'%';img.style.transformOrigin=c.x+'% '+c.y+'%';img.style.transform='scale('+c.zoom+')';}
