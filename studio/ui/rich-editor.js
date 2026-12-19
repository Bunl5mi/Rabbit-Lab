import {icon} from '../icons.js';
import {notesContent,fillNotes,setupNotesTools} from '../../templates/notes/rich.js';
const allowed=new Set(['DIV','P','BR','B','STRONG','I','EM','U','S','STRIKE','DEL']);
function cleanTree(source,target){
 for(const node of Array.from(source.childNodes)){
  if(node.nodeType===3){target.append(document.createTextNode(node.nodeValue||''));continue;}
  if(node.nodeType!==1||['SCRIPT','STYLE','SVG','IFRAME','OBJECT','TEMPLATE'].includes(node.tagName))continue;
  if(allowed.has(node.tagName)){
   const tag=node.tagName==='P'?'div':node.tagName==='DEL'?'s':node.tagName.toLowerCase();
   const element=document.createElement(tag);cleanTree(node,element);target.append(element);
  }else{
   let destination=target;
   if(node.tagName==='SPAN'){
    const flags=[];const style=node.style;
    if(style.fontWeight==='bold'||Number(style.fontWeight)>=600)flags.push('b');
    if(style.fontStyle==='italic')flags.push('i');
    const decoration=style.textDecorationLine||style.textDecoration||'';
    if(decoration.includes('underline'))flags.push('u');
    if(decoration.includes('line-through'))flags.push('s');
    for(const tag of flags){const child=document.createElement(tag);destination.append(child);destination=child;}
   }
   cleanTree(node,destination);
  }
 }
}
function safeContainer(html){
 const t=document.createElement('template');t.innerHTML=String(html||'');
 const result=document.createElement('div');cleanTree(t.content,result);return result;
}
function plainContent(root){
 const blocks=[];let line='';let inline=false;
 function walk(node){
  if(node.nodeType===3){line+=node.nodeValue||'';inline=true;return;}
  if(node.nodeType!==1)return;
  if(node.tagName==='BR'){if(!(node.parentNode.childNodes.length===1&&node.parentNode!==root)){line+='\n';inline=true;}return;}
  for(const child of node.childNodes)walk(child);
 }
 for(const node of root.childNodes){
  if(node.nodeType===1&&['DIV','P'].includes(node.tagName)){
   if(inline){blocks.push(line);line='';inline=false;}
   walk(node);blocks.push(line);line='';inline=false;
  }else walk(node);
 }
 if(inline)blocks.push(line);return blocks.join('\n');
}
function normalizeRichParagraphs(source){
 const output=document.createElement('div');
 let paragraph=null;
 function ensure(){
  if(!paragraph){paragraph=document.createElement('div');output.append(paragraph);}
  return paragraph;
 }
 function finish(){
  if(paragraph&&!paragraph.childNodes.length)paragraph.append(document.createElement('br'));
  paragraph=null;
 }
 function appendText(text,styles){
  const parts=text.replace(/\r\n?/g,'\n').split('\n');
  parts.forEach((part,index)=>{
   if(index){ensure();finish();ensure();}
   if(!part)return;
   let parent=ensure();
   for(const tag of styles){
    const child=document.createElement(tag);parent.append(child);parent=child;
   }
   parent.append(document.createTextNode(part));
  });
 }
 function walk(parent,styles=[]){
  const nodes=Array.from(parent.childNodes);
  nodes.forEach((node,index)=>{
   if(node.nodeType===3){appendText(node.nodeValue||'',styles);return;}
   if(node.nodeType!==1)return;
   const tag=node.tagName;
   if(tag==='DIV'||tag==='P'){
    finish();
    const before=output.childElementCount;
    walk(node,styles);
    if(output.childElementCount===before)ensure();
    finish();return;
   }
   if(tag==='BR'){
    if(nodes.length===1){ensure();return;}
    if(index===nodes.length-1){if(!paragraph)ensure();return;}
    ensure();finish();ensure();return;
   }
   const next=['B','STRONG','I','EM','U','S','STRIKE','DEL'].includes(tag)?[...styles,tag.toLowerCase()]:styles;
   walk(node,next);
  });
 }
 walk(source);finish();return output;
}
export function fillRichBody(root,data){
 root.replaceChildren();
 if(data.bodyHtml&&Object.hasOwn(data,'notesFolder'))fillNotes(root,data.bodyHtml);
 else if(data.bodyHtml){const safe=normalizeRichParagraphs(safeContainer(data.bodyHtml));root.append(...Array.from(safe.childNodes));}
 else if(data.body){for(const line of data.body.split('\n')){const p=document.createElement('div');if(line)p.textContent=line;else p.append(document.createElement('br'));root.append(p);}}
 root.classList.toggle('empty',!root.textContent.trim()&&!root.querySelector('img[data-rn-image]'));
}
export function createRichEditor(api){
 const $=id=>document.getElementById(id);
 const studio=$('studio'),paper=$('paper'),bar=$('rich-toolbar'),bench=$('rich-workbench'),slot=$('rich-slot');
 let editor=null,mode='',saved=null,composing=false,modified=false,previousMode='inline';
 let formatTouch=null,formatRange=null,formatLock=false;
 let formatLockTimer=0;
 let activeKey='body',activePreview=null,refreshFrame=0;
 let extensionCleanup=null;
 const extension=()=>api.richExtension?.()||null;
 function fillCurrent(node,data){
  const ext=extension();
  if(ext?.fill)ext.fill(node,data,api.data());else fillRichBody(node,data);
 }
 function clearExtension(){
  if(extensionCleanup){extensionCleanup();extensionCleanup=null;}
  const host=$('rich-extension');
  if(host){host.replaceChildren();host.hidden=true;}
 }
 function attachExtension(){
  clearExtension();const ext=extension();const host=$('rich-extension');
  if(!ext?.mount||!host||!editor)return;
  host.hidden=false;
  extensionCleanup=ext.mount(host,{
   editor:()=>editor,
   data:api.data,
   composing:()=>composing,
   addWikiSource:api.addWikiSource,
   range:()=>{remember();return valid(saved)?saved.cloneRange():null;},
   select:r=>{if(valid(r)){restoreSelection(r,false);saved=r.cloneRange();}},
   commit:()=>{if(!editor||composing)return;modified=true;sync(false);remember();api.layout();},
   toast:api.toast,layout:api.layout,mode:()=>mode
  })||null;
 }
 const bodyNodes=()=>Array.from(paper.querySelectorAll('[data-edit=body]'));
 const nodeKey=node=>node?.dataset.richKey||'body';
 function fieldConfig(key=activeKey){
  const fields=api.richFields?.();
  const config=typeof fields==='function'?fields(key,api.data()):fields?.[key];
  return config||{textKey:'body',htmlKey:'bodyHtml',label:'正文编辑',gapKey:'gap'};
 }
 function bodyData(key=activeKey){
  const data=api.data();const config=fieldConfig(key);
  if(config.textKey&&typeof config.textKey==='object'){
   const {list,id}=config.textKey;
   const item=Array.isArray(data[list])?data[list].find(entry=>entry.id===id):null;
   return {body:item?.body||'',bodyHtml:item?.bodyHtml||''};
  }
  if(config.textKey==='body'&&config.htmlKey==='bodyHtml')return data;
  return {body:data[config.textKey]||'',bodyHtml:data[config.htmlKey]||''};
 }
 function findBody(key){
  const nodes=bodyNodes();
  if(key)return nodes.find(n=>nodeKey(n)===key)||null;
  return nodes[0]||null;
 }
 function refreshGeometry(){
  if(refreshFrame)return;
  refreshFrame=requestAnimationFrame(()=>{
   refreshFrame=0;
   if(!editor||composing||mode!=='inline')return;
   api.refreshRich?.();
   for(const node of bodyNodes())protectBodySize(node,true);
   api.layout();
  });
 }
 function revealEditor(node){
  requestAnimationFrame(()=>{
   if(!node?.isConnected||editor!==node||mode!=='inline')return;
   const inner=node.closest('[data-page-scroll]');
   if(inner){
    const a=node.getBoundingClientRect(),b=inner.getBoundingClientRect();
    const scale=b.height/inner.offsetHeight||1;
    if(a.bottom<b.top+10||a.top>b.bottom-30)inner.scrollTop+=(a.top-b.top-16)/scale;
   }
   const stage=$('stage');const a=node.getBoundingClientRect(),b=stage.getBoundingClientRect();
   if(a.bottom<b.top+10||a.top>b.bottom-30)stage.scrollTop+=a.top-b.top-18;
  });
 }
 $('rich-expand').innerHTML=icon('fit');
 const commands=Array.from(bar.querySelectorAll('[data-rich-cmd]'));
 const isNotes=()=>Object.hasOwn(api.data(),'notesFolder');
 const notesTools=setupNotesTools({
  editor:()=>editor,enabled:isNotes,composing:()=>composing,
  range:()=>{remember();return valid(saved)?saved.cloneRange():null;},
  select:r=>{
   if(!valid(r))return;
   restoreSelection(r,false);remember();
  },
  commit:merge=>{if(!editor||composing)return;modified=true;sync(merge);},
  toast:api.toast,layout:api.layout
 });
 function valid(range){return !!(editor&&range&&editor.contains(range.startContainer)&&editor.contains(range.endContainer));}
 function releaseFormatLock(){
  clearTimeout(formatLockTimer);
  formatLock=false;formatRange=null;formatTouch=null;
 }
 function saveFormatRange(){
  if(!editor||composing)return;
  remember();
  formatRange=valid(saved)?saved.cloneRange():null;
  formatLock=!!formatRange;
  clearTimeout(formatLockTimer);
  formatLockTimer=setTimeout(releaseFormatLock,2500);
 }
 function bindFormatTouch(root){
  const selector='[data-rich-cmd],#notes-marker,.rn-colors button';
  root.addEventListener('touchstart',e=>{
   if(!editor||composing||e.touches.length!==1)return;
   const button=e.target.closest(selector);
   if(!button||button.disabled)return;
   saveFormatRange();
   const t=e.touches[0];
   formatTouch={button,id:t.identifier,x:t.clientX,y:t.clientY,owner:editor,moved:false};
  },{passive:true});
  root.addEventListener('touchmove',e=>{
   const tap=formatTouch;if(!tap)return;
   const t=e.touches[0];
   if(e.touches.length!==1||!t||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>8){tap.moved=true;}
  },{passive:true});
  root.addEventListener('touchcancel',releaseFormatLock,{passive:true});
  root.addEventListener('touchend',e=>{
   const tap=formatTouch;
   if(!tap)return;
   const t=e.changedTouches[0];
   if(!editor||tap.owner!==editor||composing||tap.moved||e.touches.length||!t||t.identifier!==tap.id||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>8){releaseFormatLock();return;}
   if(!tap.button.isConnected||tap.button.disabled||!e.cancelable){releaseFormatLock();return;}
   e.preventDefault();
   if(valid(formatRange))saved=formatRange.cloneRange();
   const button=tap.button;
   releaseFormatLock();
   button.click();
  },{passive:false});
 }
 bindFormatTouch(bar);
 bindFormatTouch($('notes-palette'));
 function remember(){
  if(!editor)return;const s=window.getSelection();if(!s||!s.rangeCount)return;
  const range=s.getRangeAt(0);if(!valid(range))return;
  if(formatLock&&valid(formatRange)&&!formatRange.collapsed&&range.collapsed)return;
  saved=range.cloneRange();
  for(const b of commands){let active=false;try{active=b.dataset.richCmd!=='removeFormat'&&document.queryCommandState(b.dataset.richCmd);}catch(e){}b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}
 }
 function restoreSelection(r,allowFocus=false){
  if(!valid(r))return false;
  const s=window.getSelection();if(!s)return false;
  if(allowFocus&&document.activeElement!==editor)focusEditor();
  try{
   if(s.rangeCount){
    const current=s.getRangeAt(0);
    if(current.startContainer===r.startContainer&&current.startOffset===r.startOffset&&current.endContainer===r.endContainer&&current.endOffset===r.endOffset){saved=r.cloneRange();return true;}
   }
   s.removeAllRanges();s.addRange(r);saved=r.cloneRange();return true;
  }catch(e){return false;}
 }
 function protectBodySize(node,enabled){
  if(!node)return;
  node.classList.remove('rich-size-guard');
  node.style.removeProperty('--rich-display-size');
  node.style.removeProperty('--rich-display-gap');
  node.style.removeProperty('--rich-edit-base');
  if(extension()?.ownSizeGuard)return;
  if(!enabled||!window.matchMedia('(pointer:coarse)').matches)return;
  const size=parseFloat(node.style.fontSize)||parseFloat(getComputedStyle(node).fontSize)||16;
  const mobileChrome=/CriOS|Chrome\//i.test(navigator.userAgent);
  const base=mobileChrome?20:16;
  if(size>=base)return;
  node.style.setProperty('--rich-display-size',size+'px');
  const config=fieldConfig(nodeKey(node));
  node.style.setProperty('--rich-display-gap',(Number(api.data()[config.gapKey||'gap'])||0)+'em');
  node.style.setProperty('--rich-edit-base',base+'px');
  node.classList.add('rich-size-guard');
 }
 function capture(){
  if(!editor)return null;
  let normalized;
  if(extension()?.capture)normalized=extension().capture(editor);
  else if(isNotes())normalized=notesContent(editor);
  else{
   const safe=document.createElement('div');cleanTree(editor,safe);
   normalized=normalizeRichParagraphs(safe);
  }
  const body=plainContent(normalized);return {body,bodyHtml:normalized.innerHTML};
 }
 function sync(merge=true,force=false){
  if(!editor||(!force&&composing)||!modified)return;
  const value=capture();const config=fieldConfig();modified=false;
  api.save(value.body,value.bodyHtml,merge,config.textKey,config.htmlKey);
  editor.classList.toggle('empty',!editor.textContent.trim()&&!editor.querySelector('img[data-rn-image]'));
  if(mode!=='inline'){
   const preview=activePreview;
   if(preview)fillCurrent(preview,isNotes()?{...value,notesFolder:api.data().notesFolder}:extension()?{...api.data(),...value}:value);
  }else if(api.richFields?.())refreshGeometry();
  api.layout();
 }
 function focusEditor(end=false){
  if(!editor)return;try{editor.focus({preventScroll:true});}catch(e){editor.focus();}
  if(!end)return;const range=document.createRange();range.selectNodeContents(editor);range.collapse(false);const s=window.getSelection();s.removeAllRanges();s.addRange(range);remember();
 }
 function attach(node){
  editor=node;if(!editor.isContentEditable)editor.contentEditable='true';editor.setAttribute('inputmode','text');editor.setAttribute('role','textbox');editor.setAttribute('aria-multiline','true');editor.setAttribute('aria-label',fieldConfig().label||'正文编辑');editor.spellcheck=false;
  editor.addEventListener('compositionstart',onStart);editor.addEventListener('compositionend',onEnd);editor.addEventListener('input',onInput);editor.addEventListener('paste',onPaste);editor.addEventListener('drop',onDrop);
  attachExtension();
 }
 function detach(){
  clearExtension();
  if(!editor)return;editor.removeEventListener('compositionstart',onStart);editor.removeEventListener('compositionend',onEnd);editor.removeEventListener('input',onInput);editor.removeEventListener('paste',onPaste);editor.removeEventListener('drop',onDrop);
  releaseFormatLock();
  editor.removeAttribute('contenteditable');editor.removeAttribute('inputmode');editor=null;saved=null;composing=false;modified=false;
 }
 function onStart(){releaseFormatLock();composing=true;}
 function onEnd(){composing=false;modified=true;sync(true);remember();}
 function onInput(e){modified=true;if(composing||e.isComposing)return;extension()?.afterInput?.(editor,e);sync(!String(e.inputType||'').startsWith('format'));remember();}
 function onDrop(e){e.preventDefault();api.toast('请使用粘贴输入正文');}
 function onPaste(e){
  e.preventDefault();if(composing)return;const text=e.clipboardData?.getData('text/plain');if(!text)return;
  let inserted=false;try{inserted=document.execCommand('insertText',false,text.replace(/\r\n?/g,'\n'));}catch(err){}
  if(!inserted){const sel=window.getSelection();if(!sel?.rangeCount||!valid(sel.getRangeAt(0)))return;const r=sel.getRangeAt(0);r.deleteContents();const t=document.createTextNode(text);r.insertNode(t);r.setStartAfter(t);r.collapse(true);sel.removeAllRanges();sel.addRange(r);}
  modified=true;sync(false);remember();
 }
 function updateMode(){
  bench.hidden=!editor;studio.classList.toggle('rich-active',!!editor);studio.classList.toggle('rich-focus',mode==='focus');
  $('rich-collapse').textContent=mode==='focus'?'返回':'收起';$('rich-expand').hidden=mode==='focus';
  const heading=$('rich-heading').querySelector('strong');
  if(heading)heading.textContent=editor?(fieldConfig().label||'正文编辑'):'正文编辑';
  notesTools.update();
  api.layout();api.viewport();
 }
 function finish(redraw=true){
  if(!editor)return;
  if(refreshFrame){cancelAnimationFrame(refreshFrame);refreshFrame=0;}
  editor.blur();sync(false,true);detach();slot.replaceChildren();
  activePreview=null;activeKey='body';mode='';updateMode();
  if(redraw)api.draw();
 }
 function prepare(){
  const enabled=!api.immersive();
  for(const node of bodyNodes()){
   const config=fieldConfig(nodeKey(node));
   protectBodySize(node,enabled);
   if(enabled){
    if(!node.isContentEditable)node.contentEditable='true';
    node.setAttribute('inputmode','text');node.spellcheck=false;
    node.setAttribute('role','textbox');node.setAttribute('aria-multiline','true');
    if(api.richFields?.())node.setAttribute('aria-label',config.label||'正文编辑');
   }else{node.removeAttribute('contenteditable');node.removeAttribute('inputmode');}
   node.tabIndex=enabled?0:-1;
  }
 }
 function begin(next,focus=true,target=null){
  if(api.immersive()||composing)return;
  const preview=target||activePreview||findBody('');
  if(!preview||!preview.isConnected||!paper.contains(preview))return;
  const key=nodeKey(preview);
  if(editor&&mode===next&&activePreview===preview){if(focus)focusEditor();return;}
  if(editor){
   sync(false,true);
   if(document.activeElement===editor&&mode==='focus')editor.blur();
   detach();slot.replaceChildren();
  }
  api.closeSheet();activeKey=key;activePreview=preview;mode=next;
  if(next==='inline'){
   prepare();attach(preview);
  }else{
   for(const node of bodyNodes()){
    node.removeAttribute('contenteditable');node.removeAttribute('inputmode');protectBodySize(node,false);
   }
   const node=document.createElement('div');fillCurrent(node,bodyData(key));slot.replaceChildren(node);attach(node);
  }
  updateMode();
  if(next==='inline'){
   if(api.richFields?.())refreshGeometry();
   if(focus)revealEditor(preview);
  }
  if(focus)focusEditor(true);
 }
 function open(key=''){
  const target=key?findBody(key):activePreview||findBody('');
  if(target)begin('inline',true,target);
 }
 let bodyTouch=null;
 function inlineEnabled(){return !api.immersive()&&(!editor||mode==='inline');}
 function caretAtPoint(node,x,y){
  try{
   let r=null;
   if(document.caretPositionFromPoint){
    const pos=document.caretPositionFromPoint(x,y);
    if(pos){r=document.createRange();r.setStart(pos.offsetNode,pos.offset);r.collapse(true);}
   }
   if(!r&&document.caretRangeFromPoint)r=document.caretRangeFromPoint(x,y);
   if(r&&node.contains(r.startContainer)){r.collapse(true);return r;}
  }catch(err){}
  return null;
 }
 function startInlineAt(node,x,y){
  if(!inlineEnabled()||!node.isConnected||composing)return;
  const r=caretAtPoint(node,x,y);
  if(editor!==node)begin('inline',false,node);
  if(editor!==node)return;
  focusEditor(false);
  const selection=window.getSelection();
  if(selection&&r&&valid(r)){
   selection.removeAllRanges();selection.addRange(r);remember();
  }else if(!selection||!selection.rangeCount||!valid(selection.getRangeAt(0))){
   focusEditor(true);
  }else remember();
 }
 paper.addEventListener('touchstart',e=>{
  bodyTouch=null;
  if(!inlineEnabled()||e.touches.length!==1||composing)return;
  const node=e.target.closest('[data-edit=body]');if(!node)return;
  if(e.target.closest('img[data-rn-image]'))return;
  const t=e.touches[0];const selection=window.getSelection();
  bodyTouch={node,id:t.identifier,x:t.clientX,y:t.clientY,time:Date.now(),moved:false,selected:!!(selection&&selection.rangeCount&&!selection.isCollapsed&&node.contains(selection.anchorNode))};
 },{passive:true});
 paper.addEventListener('touchmove',e=>{
  if(!bodyTouch)return;
  const t=e.touches[0];
  if(e.touches.length!==1||!t||Math.hypot(t.clientX-bodyTouch.x,t.clientY-bodyTouch.y)>9)bodyTouch.moved=true;
 },{passive:true});
 paper.addEventListener('touchcancel',()=>{bodyTouch=null;},{passive:true});
 paper.addEventListener('touchend',e=>{
  const tap=bodyTouch;bodyTouch=null;
  if(!tap||tap.moved||tap.selected||e.touches.length||Date.now()-tap.time>300||!inlineEnabled()||composing)return;
  const t=e.changedTouches[0];
  if(!t||t.identifier!==tap.id||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>9)return;
  const selection=window.getSelection();
  if(selection&&selection.rangeCount&&!selection.isCollapsed&&tap.node.contains(selection.anchorNode))return;
  if(editor===tap.node&&document.activeElement===editor)return;
  if(e.cancelable)e.preventDefault();
  startInlineAt(tap.node,t.clientX,t.clientY);
 },{passive:false});
 paper.addEventListener('focusin',e=>{
  if(!inlineEnabled()||composing)return;
  const node=e.target.closest('[data-edit=body]');
  if(node&&editor!==node)begin('inline',false,node);
 });
 paper.addEventListener('click',e=>{
  const node=e.target.closest('[data-edit=body]');
  if(api.immersive()||!node)return;
  e.stopPropagation();
  const notesImage=e.target.closest('img[data-rn-image]');
  if(notesImage&&isNotes()){
   if(!editor)begin('inline',false);
   notesTools.pick(notesImage);return;
  }

  if(!inlineEnabled()||composing)return;
  if(editor===node&&document.activeElement===node){remember();return;}
  if(e.detail)startInlineAt(node,e.clientX,e.clientY);else open(nodeKey(node));
 });
 paper.addEventListener('keydown',e=>{
  const node=e.target.closest('[data-edit=body]');
  if(!editor&&!api.immersive()&&node&&e.key==='Enter'){e.preventDefault();open(nodeKey(node));}
 });
 bar.addEventListener('touchstart',e=>{
  if(!editor||composing||e.touches.length!==1)return;
  if(e.target.closest('#notes-insert-image'))remember();
 },{passive:true});
 document.addEventListener('selectionchange',remember);
 for(const b of commands){
  b.addEventListener('pointerdown',e=>{
   if(composing)return;
   if(e.pointerType!=='touch')remember();
   if(e.cancelable)e.preventDefault();
  });
  b.addEventListener('mousedown',e=>{if(e.cancelable)e.preventDefault();});
  b.addEventListener('click',()=>{
   if(!editor||composing)return;
   if(!valid(saved)){api.toast('请先点击正文中的编辑位置');return;}
   const command=b.dataset.richCmd;
   const r=saved.cloneRange();
   if(r.collapsed&&command==='removeFormat'){
    api.toast('请先选中文字再清除格式');
    return;
   }
   if(!restoreSelection(r,false)){
    api.toast('选区已经变化，请重新选择文字');return;
   }
   let ok=false;
   try{
    document.execCommand('styleWithCSS',false,false);
    ok=document.execCommand(command,false,null);
   }catch(e){}
   if(!ok){api.toast('当前浏览器未能应用格式');return;}
   if(r.collapsed){
    remember();
    return;
   }
   modified=true;
   sync(false);
   remember();
  });
 }
 $('rich-done').onclick=()=>finish();
 $('rich-type').onclick=()=>{
  if(composing||!editor)return;
  const key=activeKey;finish();
  if(api.openRichType)api.openRichType(key);else api.openPanel('typography');
 };
 $('rich-expand').onclick=()=>{if(composing)return;previousMode=mode;begin('focus');};
 $('rich-collapse').onclick=()=>{if(composing)return;if(mode==='focus')begin(previousMode);else finish();};
 return {prepare,open,openFocus:(key='')=>{
  const target=key?findBody(key):activePreview||findBody('');
  if(!target)return;
  previousMode='inline';begin('focus',true,target);
 },finish,flush:()=>sync(false,true),get active(){return !!editor;},get composing(){return composing;}};
}