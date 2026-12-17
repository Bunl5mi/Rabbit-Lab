import {isLocalImage,compressLocalImage} from '../../studio/core/images.js';
import {markers} from './assets.js';
const hex=/^#[0-9a-f]{6}$/i;
const allowed=new Set(['B','STRONG','I','EM','U','S','STRIKE','DEL']);
function marker(code){
 const preset=markers.find(item=>item[2].toLowerCase()===String(code).toLowerCase());
 if(preset)return {fg:preset[2],bg:preset[3]};
 if(!hex.test(code))return null;
 const rgb=[1,3,5].map(i=>parseInt(code.slice(i,i+2),16));
 return {fg:code,bg:'rgba('+rgb.join(',')+',.20)'};
}
function markNode(code){
 const colors=marker(code);if(!colors)return null;
 const n=document.createElement('mark');n.dataset.rnInk=colors.fg;n.style.color=colors.fg;
 n.style.backgroundImage='linear-gradient('+colors.bg+','+colors.bg+')';return n;
}
function width(value){return Math.max(10,Math.min(100,Math.round(Number(value)||100)));}
function imageNode(src,size){
 if(!isLocalImage(src))return null;
 const img=document.createElement('img');img.alt='';img.draggable=false;
 img.dataset.rnImage='1';img.dataset.rnWidth=String(width(size));img.style.width=width(size)+'%';img.src=src;
 return img;
}
export function notesContent(source,selection=null,ink=null){
 const out=document.createElement('div');let row=null;
 function ensure(){if(!row){row=document.createElement('div');out.append(row);}return row;}
 function finish(){if(row&&!row.childNodes.length)row.append(document.createElement('br'));row=null;}
 function text(value,styles,color){
  const parts=value.replace(/\r\n?/g,'\n').split('\n');
  parts.forEach((part,i)=>{
   if(i){ensure();finish();ensure();}
   if(!part)return;
   let parent=ensure();
   if(color){const m=markNode(color);if(m){parent.append(m);parent=m;}}
   for(const tag of styles){const n=document.createElement(tag);parent.append(n);parent=n;}
   parent.append(document.createTextNode(part));
  });
 }
 function visit(parent,styles=[],color=''){
  const children=Array.from(parent.childNodes);
  children.forEach((node,index)=>{
   if(node.nodeType===3){
    const value=node.nodeValue||'';
    if(selection&&selection.intersectsNode(node)){
     const a=node===selection.startContainer?selection.startOffset:0;
     const b=node===selection.endContainer?selection.endOffset:value.length;
     if(b>a){text(value.slice(0,a),styles,color);text(value.slice(a,b),styles,ink||'');text(value.slice(b),styles,color);return;}
    }
    text(value,styles,color);return;
   }
   if(node.nodeType!==1)return;
   const tag=node.tagName;
   if(['SCRIPT','STYLE','SVG','IFRAME','OBJECT','TEMPLATE','VIDEO','AUDIO'].includes(tag))return;
   if(tag==='DIV'||tag==='P'){
    finish();const before=out.childElementCount;visit(node,styles,color);
    if(out.childElementCount===before)ensure();finish();return;
   }
   if(tag==='BR'){
    if(children.length===1||index===children.length-1){ensure();return;}
    ensure();finish();ensure();return;
   }
   if(tag==='IMG'){
    const img=imageNode(node.getAttribute('src'),node.dataset.rnWidth);
    if(img)ensure().append(img);return;
   }
   const next=new Set(styles);
   if(allowed.has(tag))next.add(tag==='DEL'?'s':tag.toLowerCase());
   if(tag==='SPAN'){
    if(node.style.fontWeight==='bold'||Number(node.style.fontWeight)>=600)next.add('b');
    if(node.style.fontStyle==='italic')next.add('i');
    const dec=node.style.textDecorationLine||node.style.textDecoration||'';
    if(dec.includes('underline'))next.add('u');if(dec.includes('line-through'))next.add('s');
   }
   const code=tag==='MARK'&&hex.test(node.dataset.rnInk||'')?node.dataset.rnInk:color;
   visit(node,[...next],code);
  });
 }
 visit(source);finish();return out;
}
export function fillNotes(root,html){
 const t=document.createElement('template');t.innerHTML=String(html||'');
 const safe=notesContent(t.content);root.replaceChildren(...Array.from(safe.childNodes));
}
export function setupNotesTools(api){
 const $=id=>document.getElementById(id);
 const tools=$('notes-tools'),palette=$('notes-palette'),settings=$('notes-image-settings'),picker=$('notes-image-file');
 let target=null,held=null,imageRange=null,owner=null,generation=0;
 function button(text,action){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;return b;}
 function remember(){const r=api.range();if(r)held=r.cloneRange();}
 function protect(b){b.addEventListener('pointerdown',e=>{if(!held||palette.hidden)remember();e.preventDefault();});b.addEventListener('mousedown',e=>e.preventDefault());}
 function closeImage(){target?.classList.remove('rn-picked');target=null;settings.hidden=true;settings.replaceChildren();}
 function closePalette(){
  palette.hidden=true;
  $('notes-marker').classList.remove('active');
  $('notes-marker').setAttribute('aria-expanded','false');
  if(palette.firstElementChild)palette.firstElementChild.hidden=false;
  if(palette.lastElementChild&&palette.lastElementChild!==palette.firstElementChild)palette.lastElementChild.hidden=true;
  held=null;
 }
 function reset(){generation++;closeImage();closePalette();picker.value='';imageRange=null;owner=null;$('notes-insert-image').disabled=false;}
 function active(){return !!api.editor()&&api.enabled()&&!api.composing();}
 function apply(code){
  if(!active())return;
  const root=api.editor();const range=held||api.range();
  if(!range||range.collapsed||!root.contains(range.startContainer)||!root.contains(range.endContainer)||!range.toString()){
   api.toast('请先选中需要标记的文字');return;
  }
  const before=document.createRange();before.selectNodeContents(root);before.setEnd(range.startContainer,range.startOffset);
  const start=before.toString().length,end=start+range.toString().length;
  const formatted=notesContent(root,range,code);
  root.replaceChildren(...Array.from(formatted.childNodes));
  closePalette();api.commit(false);
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let offset=0,node,first=null,last=null;
  while((node=walker.nextNode())){
   const next=offset+node.length;
   if(!first&&start>=offset&&start<next)first=[node,start-offset];
   if(end>offset&&end<=next){last=[node,end-offset];break;}
   offset=next;
  }
  if(first&&last){const r=document.createRange();r.setStart(...first);r.setEnd(...last);api.select(r);}
 }
 function toolIcon(path){return `<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.65' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='${path}'/></svg>`;}
 function iconButton(label,path,action){const b=button('',action);b.innerHTML=toolIcon(path);b.setAttribute('aria-label',label);b.title=label;protect(b);return b;}
 const colors=document.createElement('div');colors.className='rn-colors';
 for(const [name,swatch,code] of markers){
  const b=button('',()=>{
   colors.querySelectorAll('.rn-current').forEach(n=>n.classList.remove('rn-current'));
   b.classList.add('rn-current');apply(code);
  });b.title=name;b.setAttribute('aria-label',name+'马克笔');
  const dot=document.createElement('span');dot.style.backgroundColor=swatch;b.append(dot);protect(b);colors.append(b);
 }
 const custom=document.createElement('div');custom.className='rn-custom';custom.hidden=true;
 const divider=document.createElement('span');divider.className='rn-palette-divider';
 const addColor=iconButton('自定义颜色','M12 5v14M5 12h14',()=>{
  if(!held)remember();colors.hidden=true;custom.hidden=false;api.layout();
 });
 const removeInk=iconButton('移除高亮','m3 14 10-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 8H9l-6-6ZM7 10l8 8M13 20h9',()=>apply(''));
 removeInk.id='notes-clear-marker';colors.append(divider,addColor,removeInk);
 const back=iconButton('返回预设色','m15 5-7 7 7 7',()=>{
  custom.hidden=true;colors.hidden=false;api.layout();
 });
 const pickerColor=document.createElement('input');pickerColor.type='color';pickerColor.value='#cf6692';pickerColor.setAttribute('aria-label','自定义颜色');
 const input=document.createElement('input');input.type='text';input.value='#cf6692';input.maxLength=7;input.spellcheck=false;input.setAttribute('aria-label','自定义色号');
 pickerColor.oninput=()=>{input.value=pickerColor.value;};
 input.oninput=()=>{if(hex.test(input.value))pickerColor.value=input.value;};
 const confirm=button('应用',()=>{
  const value=input.value.trim();const code=value.startsWith('#')?value:'#'+value;
  if(!hex.test(code)){api.toast('请输入六位颜色值');return;}
  apply(code);
 });
 protect(confirm);custom.append(back,pickerColor,input,confirm);palette.append(colors,custom);
 protect($('notes-marker'));protect($('notes-insert-image'));
 $('notes-marker').onclick=()=>{
  if(!active())return;
  if(!palette.hidden){closePalette();return;}
  remember();closeImage();colors.hidden=false;custom.hidden=true;palette.hidden=false;
  $('notes-marker').classList.add('active');$('notes-marker').setAttribute('aria-expanded','true');api.layout();
 };

 $('notes-insert-image').onclick=()=>{
  if(!active())return;
  const r=api.range();if(!r){api.toast('请先点击图片插入位置');return;}
  owner=api.editor();imageRange=r.cloneRange();imageRange.collapse(false);
  closeImage();closePalette();picker.value='';picker.click();
 };
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file)return;
  const root=owner,r=imageRange,session=generation;
  if(!root||!r)return;
  $('notes-insert-image').disabled=true;
  try{
   const src=await compressLocalImage(file,{maxSize:1000,quality:.82});
   if(session!==generation||root!==api.editor()||!active())return;
   if(src.length>1600000){api.toast('图片太大，请换一张试试');return;}
   if(!root.contains(r.startContainer)){api.toast('插入位置已变化，请重新选择');return;}
   const img=imageNode(src,100);if(!img)return;
   r.insertNode(img);
   const after=document.createRange();after.setStartAfter(img);after.collapse(true);
   api.commit(false);api.select(after);showImage(img);
  }catch(e){if(session===generation)api.toast(e.message||'图片处理失败');}
  finally{if(session===generation)$('notes-insert-image').disabled=false;}
 };
 function showImage(img){
  if(!active()||!api.editor().contains(img))return;
  closePalette();closeImage();target=img;img.classList.add('rn-picked');
  settings.hidden=false;
  const label=document.createElement('span');label.textContent=width(img.dataset.rnWidth)+'%';
  const slider=document.createElement('input');slider.type='range';slider.min=10;slider.max=100;slider.step=1;slider.value=width(img.dataset.rnWidth);slider.setAttribute('aria-label','图片宽度');
  slider.oninput=()=>{
   if(target!==img)return;
   img.dataset.rnWidth=slider.value;img.style.width=slider.value+'%';label.textContent=slider.value+'%';api.layout();
  };
  slider.onchange=()=>{if(target===img)api.commit(false);};
  const del=button('删除',()=>{
   if(!active()||target!==img||!window.confirm('确定删除这张正文图片吗？'))return;
   img.remove();closeImage();api.commit(false);api.toast('图片已删除，可撤回');
  });del.className='rn-delete';
  const done=button('完成',()=>{api.commit(false);closeImage();});
  settings.append(label,slider,del,done);api.layout();
 }
 function imageClick(event){
  if(!active())return;
  const img=event.target.closest('img[data-rn-image]');
  if(img&&api.editor().contains(img)){event.preventDefault();event.stopPropagation();showImage(img);}
  else if(api.editor().contains(event.target)){closeImage();closePalette();}
 }
 $('paper').addEventListener('click',imageClick,true);
 $('rich-slot').addEventListener('click',imageClick,true);
 return {
  update(){
   reset();
   const enabled=!!api.editor()&&api.enabled();
   tools.hidden=!enabled;
   $('notes-marker').hidden=!enabled;
   $('notes-insert-image').hidden=!enabled;
   $('rich-tool-scroll').scrollLeft=0;
  },
  reset,
  pick:showImage
 };
}
