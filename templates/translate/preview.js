import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {applySquircle} from '../../studio/core/squircle.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {bottomImage} from './assets.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';
const closeIcon=`<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M6 6L18 18M18 6L6 18'/></svg>`;
const playIcon=`<svg viewBox='0 0 256 256' stroke-width='14' stroke-linejoin='round' aria-hidden='true'><path d='M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z'/></svg>`;
function el(tag,cls,text){const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function editable(node,key,label,field){
 node.dataset.edit=key;if(field)node.dataset.field=field;
 node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',label);
 node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.click();}};
 return node;
}
function makeBlock(d,side,language){
 const source=side==='source';
 const block=el('div','tr-block'+(source?'':' secondary'));
 const label=editable(el('div','tr-label',language),'languages',source?'原文语言':'译文语言',source?'fromLanguage':'toLanguage');
 const row=el('div','tr-row');
 const text=el('div','tr-text');
 text.dataset.edit='body';text.dataset.richKey=side+'Text';text.dataset.field=side+'Text';
 text.tabIndex=0;text.setAttribute('role','textbox');text.setAttribute('aria-multiline','true');text.setAttribute('aria-label',source?'原文编辑':'译文编辑');
 const size=Number(d[side+'Size'])||23;
 text.dataset.baseSize=String(size);text.dataset.shrink=d[side+'Shrink']===false?'0':'1';
 text.style.fontSize=size+'px';text.style.fontWeight=String(closestWeight(d.font,d.weight));
 text.style.lineHeight=String(d[side+'Line']);text.style.textAlign=d[side+'Align'];
 text.style.letterSpacing=d[side+'Tracking']+'px';text.style.setProperty('--tr-gap',d[side+'Gap']+'em');
 fillRichBody(text,{body:d[side+'Text'],bodyHtml:d[side+'Html']||''});
 const play=el('span','tr-play');play.setAttribute('aria-hidden','true');play.innerHTML=playIcon;
 row.append(text,play);block.append(label,row);return block;
}
function fitText(page){
 for(const text of page.querySelectorAll('.tr-text[data-base-size]')){
  const base=Number(text.dataset.baseSize)||23;
  let size=base;
  if(text.dataset.shrink==='1'&&text.clientWidth&&text.textContent){
   const css=getComputedStyle(text);
   const probe=document.createElement('span');
   probe.style.cssText='position:fixed;left:-99999px;top:-99999px;visibility:hidden;pointer-events:none;white-space:nowrap;width:max-content;max-width:none;padding:0;margin:0;';
   probe.style.fontFamily=css.fontFamily;probe.style.fontWeight=css.fontWeight;
   probe.style.fontStyle=css.fontStyle;probe.style.letterSpacing=css.letterSpacing;
   probe.style.fontSize=base+'px';probe.textContent=text.textContent;
   document.body.append(probe);
   const measured=probe.getBoundingClientRect().width;probe.remove();
   if(measured>text.clientWidth)size=Math.max(12,base-6);
  }
  if(text.style.fontSize!==size+'px')text.style.fontSize=size+'px';
  if(text.classList.contains('rich-size-guard'))text.style.setProperty('--rich-display-size',size+'px');
 }
}
function refresh(page){
 if(!page?.isConnected)return;
 fitText(page);
 applySquircle(page,34,.70);
 applySquircle(page.querySelector('.tr-card'),30,.68);
}
export function render(root,d){
 const page=el('article','tr-page'+(d.dark?' dark':'')+(d.native?' native':''));
 page.style.fontFamily=ensureFont(d.font);
 const scroll=el('div','tr-scroll');
 const shell=el('div','tr-shell');
 const closeRow=el('div','tr-close-row');const close=el('span','tr-close');
 close.setAttribute('aria-hidden','true');close.innerHTML=closeIcon;closeRow.append(close);
 const from=d.fromLanguage.trim()||'Chinese (Mandarin, Simplified)';
 const to=d.toLanguage.trim()||'Russian';
 const title=editable(el('h1','tr-title',d.title.trim()||'Favorites'),'title','编辑页面标题','title');
 const languageTitle=String(d.languageTitle||'').trim()||from+' - '+to;
 const combination=editable(el('h2','tr-languages',languageTitle),'languages','编辑语言组合标题','languageTitle');
 const card=el('section','tr-card');
 const bottom=editable(el('div','tr-bottom'),'appearance','切换外观');
 const img=bottomImage(d);bottom.append(img);
 card.append(makeBlock(d,'source',from),el('div','tr-divider'),makeBlock(d,'result',to),bottom);
 shell.append(closeRow,title,combination,card);scroll.append(shell);page.append(scroll);
 applyPageHeight(page,scroll,d);root.replaceChildren(page);
 refresh(page);
 requestAnimationFrame(()=>refresh(page));
 img.rabbitTranslateReady.then(ok=>{if(!page.isConnected)return;if(!ok)bottom.classList.add('tr-missing');refresh(page);});
 if(document.fonts){
  document.fonts.ready.then(()=>refresh(page));
  const stop=()=>{document.fonts.removeEventListener('loadingdone',loaded);};
  const loaded=()=>{if(!page.isConnected){stop();return;}refresh(page);};
  document.fonts.addEventListener('loadingdone',loaded);
  if(root.rabbitTranslateFontCleanup)root.rabbitTranslateFontCleanup();
  root.rabbitTranslateFontCleanup=stop;
 }
}
export function refreshRich(page){refresh(page);}
export function prepareExport(page){
 for(const node of page.querySelectorAll('.tr-text')){
  node.classList.remove('rich-size-guard');node.removeAttribute('contenteditable');
 }
 refresh(page);
}
