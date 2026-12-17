import {kindleHighlightColors} from './assets.js';
const $=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const permitted=new Set(['B','STRONG','I','EM','U','S','STRIKE','DEL','SPAN']);
const blocked=new Set(['SCRIPT','STYLE','SVG','IFRAME','OBJECT','TEMPLATE','CANVAS','VIDEO','IMG']);
const color=value=>/^#[0-9a-f]{3,8}$/i.test(value)||/^rgba?\([\d.,%\s]+\)$/i.test(value);
function copyStyle(from,to,block=false){
 const s=from.style;if(!s)return;
 if(/^\d+(?:\.\d+)?px$/.test(s.fontSize)&&parseFloat(s.fontSize)>=6&&parseFloat(s.fontSize)<=40)to.style.fontSize=s.fontSize;
 if(/^[1-9]00$/.test(s.fontWeight))to.style.fontWeight=s.fontWeight;
 else if(s.fontWeight==='bold')to.style.fontWeight='700';
 if(['italic','normal'].includes(s.fontStyle))to.style.fontStyle=s.fontStyle;
 if(color(s.color))to.style.color=s.color;
 if(!block&&color(s.backgroundColor)&&!['rgb(255, 255, 255)','rgba(0, 0, 0, 0)'].includes(s.backgroundColor))to.style.backgroundColor=s.backgroundColor;
 if(!block){const decoration=s.textDecorationLine||s.textDecoration||'';const parts=['underline','line-through'].filter(v=>decoration.includes(v));if(parts.length)to.style.textDecorationLine=parts.join(' ');}
 if(!block)return;
 if(['left','right','center','justify'].includes(s.textAlign))to.style.textAlign=s.textAlign;
 if(['0px','0','2em'].includes(s.textIndent))to.style.textIndent=s.textIndent;
 if(/^\d+(?:\.\d+)?$/.test(s.lineHeight)&&Number(s.lineHeight)>=1&&Number(s.lineHeight)<=3)to.style.lineHeight=s.lineHeight;
 for(const key of ['marginTop','marginBottom'])if(/^\d+(?:\.\d+)?(?:em|px)$/.test(s[key])&&parseFloat(s[key])<=40)to.style[key]=s[key];
 const placeholder=from.dataset?.kdPlaceholder;
 if(placeholder&&placeholder.length<80)to.dataset.kdPlaceholder=placeholder;
}
function inline(from,to){
 for(const n of Array.from(from.childNodes)){
  if(n.nodeType===3){to.append(document.createTextNode(n.nodeValue||''));continue;}
  if(n.nodeType!==1||blocked.has(n.tagName))continue;
  if(n.tagName==='BR'){to.append($('br'));continue;}
  if(n.tagName==='DIV'||n.tagName==='P'){if(to.childNodes.length)to.append($('br'));inline(n,to);continue;}
  if(permitted.has(n.tagName)){
   const tag=['STRIKE','DEL'].includes(n.tagName)?'s':n.tagName.toLowerCase();
   const out=$(tag);copyStyle(n,out);inline(n,out);
   if(tag==='span'&&!out.getAttribute('style'))to.append(...Array.from(out.childNodes));else to.append(out);
  }else inline(n,to);
 }
}
export function captureKindle(root){
 const output=$('div');let loose=null;
 for(const n of Array.from(root.childNodes)){
  if(n.nodeType===1&&(n.tagName==='DIV'||n.tagName==='P')){
   loose=null;const block=$('div');copyStyle(n,block,true);inline(n,block);
   if(!block.childNodes.length)block.append($('br'));output.append(block);
  }else if(n.nodeType===3||n.nodeType===1&&!blocked.has(n.tagName)){
   if(!loose){loose=$('div');output.append(loose);}
   const temp=$('div');temp.append(n.cloneNode(true));inline(temp,loose);
  }
 }
 output.normalize();return output;
}
export function readKindle(data){
 const source=$('div');
 if(data.bodyHtml){const t=$('template');t.innerHTML=String(data.bodyHtml);source.append(t.content);}
 else if(data.body){for(const text of String(data.body).replace(/\r\n?/g,'\n').split('\n')){const p=$('div');if(text)p.textContent=text;else p.append($('br'));source.append(p);}}
 return captureKindle(source);
}
export function placeholders(root){
 if(!root)return;
 const s=window.getSelection();const active=document.activeElement===root&&s?.rangeCount?s.anchorNode:null;
 for(const p of root.querySelectorAll(':scope > [data-kd-placeholder]')){
  const empty=!p.textContent.replace(/[\u200b\u00a0\s]/g,'');
  p.classList.toggle('kd-blank',empty);p.classList.toggle('kd-current',!!active&&p.contains(active));
 }
 root.classList.toggle('empty',!root.textContent.trim()&&!root.querySelector('[data-kd-placeholder]'));
}
export function fillKindle(root,data){
 const clean=readKindle(data);root.replaceChildren(...Array.from(clean.childNodes));
 if(!root.childNodes.length){const p=$('div');p.append($('br'));root.append(p);}
 root.classList.add('kd-rich');placeholders(root);
}
export function valuesOf(root){
 const clean=captureKindle(root);
 const lines=Array.from(clean.children).map(p=>{
  if(p.childNodes.length===1&&p.firstChild.nodeName==='BR')return '';
  const clone=p.cloneNode(true);clone.querySelectorAll('br').forEach(n=>n.replaceWith('\n'));return clone.textContent;
 });
 return {body:lines.join('\n'),bodyHtml:clean.innerHTML};
}
export const layouts={
 literary:{name:'文学章首',rows:[['输入章节编号','font-size:9px;font-weight:400;line-height:1.4;margin-bottom:1.8em;text-indent:0;text-align:center;color:#666762'],['输入章节标题','font-size:19px;font-weight:600;line-height:1.35;margin-bottom:.65em;text-indent:0;text-align:center'],['输入英文副标题（选填）','font-size:8px;font-weight:400;line-height:1.4;margin-bottom:2.6em;text-indent:0;text-align:center;color:#777872'],['在这里输入正文……','']]},
 classic:{name:'经典小说',rows:[['输入章节编号','font-size:10px;font-weight:500;line-height:1.4;margin-bottom:.9em;text-indent:0;text-align:left;color:#5f605b'],['输入章节标题','font-size:18px;font-weight:700;line-height:1.4;margin-bottom:.5em;text-indent:0;text-align:left'],['输入副标题（选填）','font-size:9px;font-weight:400;line-height:1.45;margin-bottom:2.2em;text-indent:0;text-align:left;color:#70716c'],['在这里输入正文……','']]},
 essay:{name:'日系随笔',rows:[['输入随笔标题','font-size:17px;font-weight:500;line-height:1.5;margin-bottom:.55em;text-indent:0;text-align:left'],['输入副标题（选填）','font-size:9px;font-weight:400;line-height:1.4;margin-bottom:2.4em;text-indent:0;text-align:left;color:#777872'],['在这里输入正文……','text-indent:0;text-align:left'],['输入日期或落款（选填）','font-size:9px;font-weight:400;line-height:1.5;margin-top:2.2em;margin-bottom:0;text-indent:0;text-align:right;color:#777872']]}
};
export function makeLayout(data,key,append){
 const root=append?readKindle(data):$('div');
 for(const [label,style] of layouts[key].rows){const p=$('div');p.dataset.kdPlaceholder=label;p.style.cssText=style;p.append($('br'));root.append(p);}
 return valuesOf(root);
}
export function clearLayout(data){
 const root=readKindle(data);
 for(const p of root.querySelectorAll(':scope > [data-kd-placeholder]')){
  if(!p.textContent.trim()){p.remove();continue;}
  p.removeAttribute('style');p.removeAttribute('data-kd-placeholder');
 }
 return valuesOf(root);
}
function topBlock(root,node){
 let n=node?.nodeType===3?node.parentElement:node;
 while(n&&n!==root&&n.parentElement!==root)n=n.parentElement;
 return n&&n!==root&&n.parentElement===root?n:null;
}
function selectedBlocks(root,r){
 if(r.collapsed){const block=topBlock(root,r.startContainer)||root.children[Math.min(r.startOffset,Math.max(0,root.children.length-1))];return block?[block]:[];}
 return Array.from(root.children).filter(n=>{try{return r.intersectsNode(n);}catch{return false;}});
}
function removeOuterBackground(span,root){
 const block=topBlock(root,span);if(!block)return;
 while(span.parentElement&&span.parentElement!==block&&span.parentElement!==root){
  let parent=span.parentElement,has=false;
  for(let n=parent;n&&n!==block;n=n.parentElement)if(n.style?.backgroundColor){has=true;break;}
  if(!has)break;
  const outer=parent.parentNode;const after=parent.cloneNode(false);
  while(span.nextSibling)after.append(span.nextSibling);
  const keep=parent.cloneNode(false);keep.style.removeProperty('background');keep.style.removeProperty('background-color');
  if(!keep.getAttribute('style'))keep.removeAttribute('style');
  if(keep.tagName!=='SPAN'||keep.attributes.length){while(span.firstChild)keep.append(span.firstChild);span.append(keep);}
  outer.insertBefore(span,parent.nextSibling);if(after.childNodes.length)outer.insertBefore(after,span.nextSibling);
  if(!parent.childNodes.length)parent.remove();
 }
}
function applyInline(root,r,key,value){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const pieces=[];let n;
 while((n=walker.nextNode())){
  if(!n.nodeValue||!r.intersectsNode(n))continue;
  const a=n===r.startContainer?r.startOffset:0,b=n===r.endContainer?r.endOffset:n.length;
  if(b>a)pieces.push({n,a,b});
 }
 if(!pieces.length)return null;
 let first=null,last=null;
 for(const {n,a,b} of pieces){
  if(b<n.length)n.splitText(b);
  const selected=a?n.splitText(a):n;
  const span=$('span');selected.parentNode.insertBefore(span,selected);span.append(selected);
  if(value)span.style[key]=value;
  if(key==='backgroundColor')removeOuterBackground(span,root);
  if(!value){span.replaceWith(...Array.from(span.childNodes));}
  if(!first)first=selected;last=selected;
 }
 const next=document.createRange();next.setStart(first,0);next.setEnd(last,last.length);return next;
}
const beforeEnter=new WeakMap();
function afterInput(editor,e){
 const previous=beforeEnter.get(editor);
 if(previous&&e.inputType==='insertParagraph'){
  for(const p of editor.children)if(!previous.has(p)){
   p.removeAttribute('data-kd-placeholder');p.classList.remove('kd-current','kd-blank');p.style.removeProperty('line-height');
  }
 }
 beforeEnter.delete(editor);placeholders(editor);
}
function mount(host,api){
 const root=api.editor();let stored=null;let selectedTab='';
 host.className='kd-extension';
 const tabs=$('div','kd-local-tabs'),panel=$('div','kd-local-panel');panel.hidden=true;host.append(tabs,panel);
 const buttons=[];
 function remember(){
  if(api.editor()!==root||api.composing())return;
  const sel=window.getSelection();if(!sel?.rangeCount)return;const r=sel.getRangeAt(0);
  if(root.contains(r.startContainer)&&root.contains(r.endContainer))stored=r.cloneRange();
  placeholders(root);
 }
 function valid(){return stored&&root.contains(stored.startContainer)&&root.contains(stored.endContainer);}
 function range(){if(!valid()){const r=api.range();if(r)stored=r.cloneRange();}return valid()?stored.cloneRange():null;}
 function commit(r){if(r){stored=r.cloneRange();api.select(r);}placeholders(root);api.commit();}
 function format(key,value){
  if(api.composing())return;const r=range();
  if(!r||r.collapsed){api.toast('请先长按选中文字');return;}
  const next=applyInline(root,r,key,value);if(!next){api.toast('请重新选择文字');return;}commit(next);
 }
 function paragraph(key,value){
  if(api.composing())return;const r=range();if(!r){api.toast('请先点击需要修改的段落');return;}
  const blocks=selectedBlocks(root,r);if(!blocks.length){api.toast('请先点击一个段落');return;}
  for(const block of blocks){if(value==='')block.style.removeProperty(key);else block.style.setProperty(key,value);}
  commit(r);
 }
 function button(label,fn,cls=''){
  const b=$('button',cls,label);b.type='button';b.onpointerdown=e=>{remember();if(e.cancelable)e.preventDefault();};b.onmousedown=e=>e.preventDefault();b.onclick=fn;return b;
 }
 function choice(label,values,apply){
  const select=$('select');select.setAttribute('aria-label',label);select.add(new Option(label,'__label'));
  for(const [value,text] of values)select.add(new Option(text,value));
  select.onpointerdown=remember;
  select.onchange=()=>{const value=select.value;select.value='__label';if(value!=='__label')apply(value);};panel.append(select);
 }
 function open(key){
  selectedTab=selectedTab===key?'':key;
  panel.replaceChildren();panel.hidden=!selectedTab;
  buttons.forEach(([k,b])=>b.setAttribute('aria-pressed',String(k===selectedTab)));
  if(!selectedTab){api.layout();return;}
  if(key==='size'){
   const values=Array.from({length:35},(_,i)=>[String(i+6),(i+6)+' px']);choice('局部字号',values,v=>format('fontSize',v+'px'));
   for(const v of [9,12,16,19])panel.append(button(v+'px',()=>format('fontSize',v+'px')));
  }else if(key==='weight'){
   choice('局部字重',Array.from({length:9},(_,i)=>[String((i+1)*100),String((i+1)*100)]),v=>format('fontWeight',v));
   for(const v of [300,400,600,700])panel.append(button(String(v),()=>format('fontWeight',String(v))));
  }else if(key==='color'){
   const input=$('input');input.type='color';input.value=api.data().ink;input.setAttribute('aria-label','局部文字颜色');input.onpointerdown=remember;input.onchange=()=>format('color',input.value);panel.append(input);
   panel.append(button('应用墨色',()=>format('color',input.value)));
   for(const [v,label] of [['#19171b','黑'],['#666762','深灰'],['#777872','浅灰']])panel.append(button(label,()=>format('color',v)));
  }else if(key==='paragraph'){
   choice('行高',[['','默认'],...['1','1.2','1.4','1.6','1.8','2','2.2','2.5','3'].map(v=>[v,v])],v=>paragraph('line-height',v));
   choice('段距',[['','默认'],...['0','.25','.5','.75','1','1.5','2','3'].map(v=>[v,v+'em'])],v=>paragraph('margin-bottom',v?v+'em':''));
   panel.append(button('缩进',()=>paragraph('text-indent','2em')),button('不缩进',()=>paragraph('text-indent','0px')));
  }else if(key==='align'){
   for(const [value,label] of [['left','左对齐'],['center','居中'],['right','右对齐'],['justify','两端'],['','默认']])panel.append(button(label,()=>paragraph('text-align',value)));
  }else if(key==='highlight'){
   for(const [k,label] of [['dark','深灰'],['medium','中灰'],['light','浅灰']]){
    const b=button(label,()=>format('backgroundColor',kindleHighlightColors[k]),'kd-marker');b.style.setProperty('--kd-marker',kindleHighlightColors[k]);panel.append(b);
   }
   panel.append(button('清除划线',()=>format('backgroundColor','')));
  }
  api.layout();
 }
 for(const [key,label] of [['size','字号'],['weight','字重'],['color','墨色'],['paragraph','段落'],['align','对齐'],['highlight','划线']]){
  const b=button(label,()=>open(key));buttons.push([key,b]);b.setAttribute('aria-pressed','false');tabs.append(b);
 }
 function before(e){
  if(e.isComposing||api.composing())return;
  if(e.inputType==='insertParagraph')beforeEnter.set(root,new Set(root.children));
  if(e.inputType!=='deleteContentBackward'||!e.cancelable)return;
  const sel=window.getSelection();if(!sel?.rangeCount||!sel.isCollapsed)return;
  const r=sel.getRangeAt(0);const p=topBlock(root,r.startContainer);if(!p||parseFloat(getComputedStyle(p).textIndent)<=0)return;
  const pre=document.createRange();pre.selectNodeContents(p);pre.setEnd(r.startContainer,r.startOffset);
  if(pre.toString().replace(/\u200b/g,'')||pre.cloneContents().querySelector('br'))return;
  e.preventDefault();p.style.textIndent='0px';commit(r);
 }
 document.addEventListener('selectionchange',remember);root.addEventListener('beforeinput',before);
 root.addEventListener('keyup',remember);root.addEventListener('touchend',remember);root.addEventListener('compositionend',remember);
 remember();
 return ()=>{beforeEnter.delete(root);document.removeEventListener('selectionchange',remember);root.removeEventListener('beforeinput',before);root.removeEventListener('keyup',remember);root.removeEventListener('touchend',remember);root.removeEventListener('compositionend',remember);};
}
export const richExtension={fill:fillKindle,capture:captureKindle,mount,afterInput,ownSizeGuard:true};
