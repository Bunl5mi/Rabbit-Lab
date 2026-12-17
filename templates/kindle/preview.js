import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {kindleTextures} from './assets.js';
import {currentTime,pageText,progressText} from './model.js';
import {fillKindle,placeholders} from './rich.js';
import {startKindleMaterial,stopKindleMaterial,composeKindlePaper} from './material-export.js?v=137';
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function edit(node,key,label,field=''){
 node.dataset.edit=key;if(field)node.dataset.field=field;node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',label);
 node.onkeydown=e=>{if(e.target===node&&(e.key==='Enter'||e.key===' ')){e.preventDefault();node.click();}};return node;
}
function headerValue(d){return d.header==='time'?currentTime():d.header==='custom'?d.headerText.trim():'';}
export function tick(root,d){
 if(d.header!=='time')return;
 const time=root.querySelector('.kd-header time');if(!time)return;const value=currentTime();
 if(time.textContent!==value){time.textContent=value;time.dateTime=value;}
}
export function refreshRich(page){
 if(!page?.isConnected)return;
 const body=page.querySelector('.kd-body');if(body)placeholders(body);
}
export function render(root,d){
 const device=d.device==='device';const fixed=d.canvasMode!=='auto';
 const page=el('article','kd-page '+(device?'kd-device':'kd-screen-only'));
 if(d.font==='kindleSerif'||d.font==='kindleZhen'){ensureFont('kindleSerif');ensureFont('kindleZhen');}
 const family=ensureFont(d.font);
 const originalUI=d.uiFont==='original';
 const originalLogo=device&&d.logoFont!=='device';
 page.classList.toggle('kd-original-ui',originalUI);
 page.classList.toggle('kd-original-logo',originalLogo);
 if(originalUI)ensureFont('pingfang');
 if(originalLogo)ensureFont('wenyuan');
 const settings={
  '--kd-ink':d.ink,'--kd-paper':d.paper,'--kd-font':family,'--kd-size':d.size+'px','--kd-weight':String(closestWeight(d.font,d.weight)),
  '--kd-line':String(d.line),'--kd-gap':d.gap+'em','--kd-indent':d.indent?'2em':'0px','--kd-align':d.align,'--kd-margin':d.margin+'px','--kd-tracking':d.tracking+'px',
  '--kd-shell-grain':String(d.shellGrain/100),'--kd-grain':String(d.screenGrain/100),'--kd-light':String(d.light/100),'--kd-reflection':String(d.reflection/100),'--kd-tilt':(device?d.tilt:0)+'deg','--kd-spread':d.inkSpread+'px'
 };
 for(const [key,value] of Object.entries(settings))page.style.setProperty(key,value);
 const photo=el('div','kd-photo'),shell=el('div','kd-shell'),screen=el('div','kd-screen');
 const reader=el('div','kd-reader');
 const header=edit(el('header','kd-header'),'header','编辑页眉');
 const time=el('time','',headerValue(d));if(d.header==='time')time.dateTime=time.textContent;
 time.hidden=d.header==='hidden';header.append(time);
 const scroll=el('div','kd-scroll kd-'+d.vertical);
 const body=el('div','kd-body');body.dataset.edit='body';body.dataset.richKey='body';body.dataset.field='body';body.tabIndex=0;
 body.setAttribute('role','textbox');body.setAttribute('aria-label','Kindle 正文');body.setAttribute('aria-multiline','true');fillKindle(body,d);scroll.append(body);
 if(fixed){page.classList.add('page-fixed-height');page.style.height=(d.canvasMode==='original'?430*4/3:d.height)+'px';scroll.dataset.pageScroll='';}
 const footer=el('footer','kd-footer');
 const pageNumber=edit(el('span','kd-page-number',pageText(d.page)),'footer','编辑页码','page');pageNumber.hidden=!d.showPage;
 const progress=edit(el('span','kd-progress',progressText(d.progress)),'footer','编辑阅读进度','progress');progress.hidden=!d.showProgress;
 footer.hidden=!d.showPage&&!d.showProgress;footer.append(pageNumber,progress);
 reader.append(header,scroll,footer);
 const source=d.texture==='custom'?d.customTexture:kindleTextures[d.texture];
 if(source&&d.opacity>0){
  const texture=el('img','kd-texture');texture.alt='';texture.draggable=false;texture.loading='eager';texture.setAttribute('aria-hidden','true');texture.src=source;
  texture.style.opacity=String(d.opacity/100);texture.style.mixBlendMode=d.texture==='custom'?d.blend:'multiply';
  screen.append(texture);
 }
 const light=el('div','kd-light');light.setAttribute('aria-hidden','true');
 const reflection=el('div','kd-reflection');reflection.setAttribute('aria-hidden','true');
 screen.append(reader,light,reflection);shell.append(screen);
 if(device){const logo=el('div','kd-logo','kindle');logo.setAttribute('aria-hidden','true');shell.append(logo);}
 photo.append(shell);page.append(photo);
 const previous=root.firstElementChild;
 if(previous?.classList.contains('kd-page'))stopKindleMaterial(previous);
 root.replaceChildren(page);
 refreshRich(page);
 startKindleMaterial(page,{...d});
}
export async function prepareExport(page,{full,scale=1,data,signal,log,original}={}){
 log?.('Kindle 预览模块：LAB 13.7');
 const body=page.querySelector('.kd-body');
 if(body){
  body.removeAttribute('contenteditable');body.classList.remove('empty','rich-size-guard');
  for(const p of body.querySelectorAll(':scope > [data-kd-placeholder]')){
   if(!p.textContent.trim())p.remove();else{p.removeAttribute('data-kd-placeholder');p.classList.remove('kd-blank','kd-current');}
  }
 }
 if(full){
  page.classList.remove('page-fixed-height');page.style.removeProperty('height');
  const scroll=page.querySelector('.kd-scroll');if(scroll)scroll.removeAttribute('data-page-scroll');
 }else{
  const scroll=page.querySelector('.kd-scroll');
  if(scroll&&page.classList.contains('page-fixed-height')&&scroll.parentElement&&!scroll.parentElement.classList.contains('kd-reader')){
   scroll.style.minHeight=scroll.parentElement.style.height||'0px';
  }
 }
 const texture=page.querySelector('.kd-texture');
 if(texture&&(!texture.complete||!texture.naturalWidth))throw new Error('Kindle 纸张纹理未完成解码，请重新打开模板后重试');
 await new Promise(resolve=>requestAnimationFrame(resolve));
 const reader=page.querySelector('.kd-reader');
 if(!reader||!reader.offsetWidth||!page.offsetHeight)throw new Error('Kindle 导出副本尺寸异常，请重新打开模板后重试');
 await composeKindlePaper(page,{scale,data,signal,log,original});
}
