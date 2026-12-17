import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {notesAssets} from './assets.js';
function el(tag,cls,text){const n=document.createElement(tag);n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function edit(cls,key,label,text){const n=el('button',cls,text);n.type='button';n.dataset.edit=key;n.setAttribute('aria-label',label);return n;}
function art(key,d){
 const img=el('img','rn-art');img.alt='';img.draggable=false;
 img.onerror=()=>{img.hidden=true;img.parentElement?.classList.add('rn-missing');};
 img.src=notesAssets[key][d.dark?'dark':'light'];return img;
}
function formatDate(d){
 const now=new Date();
 if(!d.timeSync){
  const date=d.date.match(/(\d{4})[\/\-年](\d{1,2})[\/\-月](\d{1,2})/);
  const time=d.time.match(/(\d{1,2})[:：](\d{2})/);
  if(date)now.setFullYear(Number(date[1]),Number(date[2])-1,Number(date[3]));
  if(time&&Number(time[1])<24&&Number(time[2])<60)now.setHours(Number(time[1]),Number(time[2]),0,0);
 }
 const pad=v=>String(v).padStart(2,'0');
 return now.getFullYear()+'年'+(now.getMonth()+1)+'月'+now.getDate()+'日 '+pad(now.getHours())+':'+pad(now.getMinutes());
}
export function tick(root,d){
 if(!d.showDate||!d.timeSync)return;
 const target=root.querySelector('.rn-date');const value=formatDate(d);
 if(target&&target.textContent!==value)target.textContent=value;
}
export function render(root,d){
 const page=el('article','rn-page'+(d.dark?' dark':''));
 page.style.fontFamily=ensureFont(d.font);
 const top=el('div','rn-top');const inner=el('div','rn-top-inner');
 inner.append(art('top',d),edit('rn-folder','folder','编辑文件夹名称',d.notesFolder.trim()||'备忘录'));top.append(inner);
 const main=el('div','rn-content');
 applyPageHeight(page,main,d);
 if(d.showDate)main.append(edit('rn-date','date','编辑日期时间',formatDate(d)));
 if(d.notesTitle.trim())main.append(edit('rn-title','title','编辑标题',d.notesTitle.trim()));
 const body=el('div','rn-body'+(d.indent?' indented':''));
 body.dataset.edit='body';body.tabIndex=0;body.setAttribute('role','textbox');body.setAttribute('aria-label','备忘录正文');body.setAttribute('aria-multiline','true');
 body.style.fontSize=d.size+'px';body.style.fontWeight=String(closestWeight(d.font,d.weight));body.style.lineHeight=String(Math.max(1.3,d.line));body.style.textAlign=d.align;body.style.letterSpacing=d.tracking+'px';body.style.setProperty('--rn-gap',d.gap+'em');
 fillRichBody(body,d);main.append(body);
 const bottom=el('div','rn-bottom');bottom.append(art('bottom',d));
 page.append(top,main,bottom);root.replaceChildren(page);
}
