import {el,btn,field,actions,hint} from './common.js';
import {uid,sourceLabel} from './model.js';
const tags=new Set(['B','STRONG','I','EM','U','S','STRIKE','DEL']);
function token(id,label){const t=el('sup','wk-token',label);t.dataset.sourceId=id;t.contentEditable='false';return t;}
export function cleanRich(source,sources=null){
 const out=el('div');let row=null;
 const ensure=()=>{if(!row){row=el('div');out.append(row);}return row;};
 const finish=()=>{if(row&&!row.childNodes.length)row.append(el('br'));row=null;};
 function add(value,styles,ink){
  const parts=value.replace(/\r\n?/g,'\n').split('\n');
  parts.forEach((part,i)=>{if(i){ensure();finish();ensure();}if(!part)return;
   let parent=ensure();if(ink){const span=el('span');span.style.color=ink;parent.append(span);parent=span;}
   for(const name of styles){const node=el(name);parent.append(node);parent=node;}parent.append(document.createTextNode(part));
  });
 }
 function walk(parent,styles=[],ink=''){
  const nodes=Array.from(parent.childNodes);
  nodes.forEach((node,index)=>{
   if(node.nodeType===3){add(node.nodeValue||'',styles,ink);return;}
   if(node.nodeType!==1)return;const tag=node.tagName;
   if(['SCRIPT','STYLE','SVG','IFRAME','OBJECT','TEMPLATE','VIDEO','AUDIO','IMG','LINK','META'].includes(tag))return;
   if(tag==='DIV'||tag==='P'){finish();const before=out.childElementCount;walk(node,styles,ink);if(out.childElementCount===before)ensure();finish();return;}
   if(tag==='BR'){if(nodes.length===1||index===nodes.length-1){ensure();return;}ensure();finish();ensure();return;}
   if(tag==='SUP'&&node.dataset.sourceId){const id=node.dataset.sourceId;const found=sources?.find(x=>x.id===id);if(sources&&!found)return;ensure().append(token(id,found?found.label:node.textContent||''));return;}
   const next=new Set(styles);if(tags.has(tag))next.add(tag==='DEL'?'s':tag.toLowerCase());
   if(node.style.fontWeight==='bold'||Number(node.style.fontWeight)>=600)next.add('b');
   if(node.style.fontStyle==='italic')next.add('i');
   const dec=node.style.textDecorationLine||node.style.textDecoration||'';if(dec.includes('underline'))next.add('u');if(dec.includes('line-through'))next.add('s');
   let nextInk=ink;const value=node.style.color||(tag==='FONT'?node.getAttribute('color'):'');
   if(value&&/^(?:#[0-9a-f]{3,8}|rgba?\([0-9.,%\s]+\)|[a-z]+)$/i.test(value)){const test=el('span');test.style.color=value;if(test.style.color)nextInk=test.style.color;}
   walk(node,[...next],nextInk);
  });
 }
 walk(source);finish();return out;
}
export function fillWiki(node,data,all){
 const source=el('template');
 if(data.bodyHtml)source.innerHTML=String(data.bodyHtml);else source.content.append(document.createTextNode(data.body||''));
 const safe=cleanRich(source.content,all?.sources||data.sources||null);node.replaceChildren(...Array.from(safe.childNodes));
 node.classList.toggle('empty',!node.textContent.replace(/\u200b/g,'').trim());
}
export function fillSmall(node,value){
 const t=el('template');t.innerHTML=String(value||'');const clean=cleanRich(t.content);
 node.replaceChildren();Array.from(clean.children).forEach((line,i)=>{if(i)node.append(el('br'));node.append(...Array.from(line.childNodes));});return node;
}
export function summary(value){const t=el('template');t.innerHTML=String(value||'');return (t.content.textContent||'').replace(/\u200b/g,'').trim();}
function protect(b,remember){b.addEventListener('pointerdown',e=>{remember();if(e.cancelable)e.preventDefault();});b.addEventListener('mousedown',e=>e.preventDefault());return b;}
function applyFormat(editor,r,cmd,value,commit){
 if(!r||!editor.contains(r.commonAncestorContainer))return false;
 try{editor.focus({preventScroll:true});const sel=getSelection();sel.removeAllRanges();sel.addRange(r);document.execCommand('styleWithCSS',false,false);const ok=document.execCommand(cmd,false,value||null);if(ok)commit();return ok;}catch{return false;}
}
export function smallRich(root,api,label,value,save,placeholder='点击编辑文字与格式'){
 const holder=el('div','wk-small-rich');holder.append(el('div','field-title',label));
 const open=btn(summary(value)||placeholder,()=>{
  if(!api.current())return;
  const dialog=el('dialog','wk-dialog');const head=el('div','wk-dialog-head');const editor=el('div','wk-dialog-editor');editor.contentEditable='true';editor.setAttribute('role','textbox');editor.setAttribute('aria-label',label);editor.dataset.placeholder=placeholder;
  fillWiki(editor,{bodyHtml:value});let saved=null,composing=false;
  editor.oncompositionstart=()=>{composing=true;};editor.oncompositionend=()=>{composing=false;};
  const remember=()=>{const s=getSelection();if(s?.rangeCount&&editor.contains(s.getRangeAt(0).commonAncestorContainer))saved=s.getRangeAt(0).cloneRange();};
  document.addEventListener('selectionchange',remember);
  editor.onpaste=e=>{e.preventDefault();const text=e.clipboardData?.getData('text/plain')||'';if(text)document.execCommand('insertText',false,text);};editor.ondrop=e=>e.preventDefault();
  const close=()=>{document.removeEventListener('selectionchange',remember);if(dialog.open)dialog.close();dialog.remove();};
  const done=btn('完成',()=>{if(composing)return;const clean=cleanRich(editor);const html=clean.textContent.trim()?clean.innerHTML:'';close();if(api.current()){value=html;open.textContent=summary(html)||placeholder;save(html);}});
  head.append(btn('取消',close),el('strong','',label),done);
  const bar=el('div','wk-format');
  for(const [title,cmd,arg] of [['粗体','bold'],['斜体','italic'],['下划线','underline'],['删除线','strikeThrough'],['蓝色','foreColor','#3366cc'],['黑色','foreColor','#202122'],['清除','removeFormat']]){
   const b=btn(title,()=>{if(!composing)applyFormat(editor,saved,cmd,arg,remember);});bar.append(protect(b,remember));
  }
  const picker=el('input');picker.type='color';picker.value='#3366cc';picker.setAttribute('aria-label','自选文字颜色');picker.onpointerdown=remember;picker.onchange=()=>applyFormat(editor,saved,'foreColor',picker.value,remember);bar.append(picker);
  dialog.append(head,bar,editor);document.body.append(dialog);dialog.oncancel=e=>{e.preventDefault();close();};dialog.onclose=()=>{document.removeEventListener('selectionchange',remember);dialog.remove();};
  try{dialog.showModal();editor.focus();const r=document.createRange();r.selectNodeContents(editor);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);remember();}catch{close();api.toast('无法打开编辑器');}
 },'wk-rich-launch');holder.append(open);root.append(holder);return holder;
}
function quickSources(api,range){
 const editor=api.editor();if(!editor||!range)return;
 const dialog=el('dialog','wk-dialog wk-quick');const head=el('div','wk-dialog-head');const box=el('div','wk-quick-body');const list=el('div','wk-quick-list');
 function close(){if(dialog.open)dialog.close();dialog.remove();}
 function insert(source){
  if(api.editor()!==editor||!editor.contains(range.commonAncestorContainer)){close();api.toast('编辑位置已变化，请重新选择');return;}
  close();const r=range.cloneRange();r.collapse(false);const marker=token(source.id,source.label);const space=document.createTextNode('\u200b');
  r.insertNode(space);r.insertNode(marker);r.setStartAfter(space);r.collapse(true);editor.focus({preventScroll:true});api.select(r);api.commit();
 }
 head.append(btn('关闭',close),el('strong','','插入注释或引用'),el('span'));
 const search=field(box,'搜索已有项目','',()=>draw(),'标记或详细内容');
 function draw(){list.replaceChildren();const q=search.value.trim().toLowerCase();const items=api.data().sources.filter(x=>(x.label+' '+summary(x.content)).toLowerCase().includes(q));
  if(!items.length)list.append(hint('没有匹配的项目，可以在下方新建。'));
  for(const x of items){const b=btn((x.type==='note'?'注释 · ':'引用 · ')+x.label+'  '+summary(x.content).slice(0,60),()=>insert(x),'wk-quick-item');list.append(b);}
 }
 box.append(list);draw();
 if(api.addWikiSource){
  box.append(el('div','wk-subhead','新建并插入'));const type=el('select');type.add(new Option('注释','note'));type.add(new Option('引用','reference'));type.className='wk-select';box.append(type);
  const label=field(box,'正文标记','',()=>{},'例如：注 1');const content=field(box,'详细内容','',()=>{},'可留空',true);
  box.append(btn('创建并插入',()=>{const value=sourceLabel(label.value,api.data().autoWrapSourceLabel);if(!value){label.focus();return;}const source={id:uid('source'),type:type.value,label:value,content:content.value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};if(api.addWikiSource(source))insert(source);},'wk-btn wk-primary'));
 }
 dialog.append(head,box);dialog.oncancel=e=>{e.preventDefault();close();};dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
}
export const richExtension={
 fill:fillWiki,capture:editor=>cleanRich(editor),
 mount(host,api){
  const bar=el('div','wk-format');let held=null;
  function remember(){const r=api.range();if(r)held=r.cloneRange();}
  function apply(value){const r=held||api.range();if(!r||r.collapsed){api.toast('请先选中需要改色的文字');return;}if(!applyFormat(api.editor(),r,'foreColor',value,api.commit))api.toast('未能应用颜色，请重新选择文字');held=null;}
  for(const [label,value] of [['维基蓝','#3366cc'],['正文色','#202122']]){const b=btn(label,()=>apply(value));b.style.color=value;bar.append(protect(b,remember));}
  const picker=el('input');picker.type='color';picker.value='#3366cc';picker.setAttribute('aria-label','自选文字颜色');picker.onpointerdown=remember;picker.onchange=()=>apply(picker.value);bar.append(picker);
  const add=btn('插入注释或引用',()=>{if(api.composing())return;const r=held||api.range();held=null;if(!r){api.toast('请先点击正文中的位置');return;}quickSources(api,r);});bar.append(protect(add,remember));
  host.append(bar);return ()=>{held=null;};
 }
};
