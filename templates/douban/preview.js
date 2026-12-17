import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {applySquircle} from '../../studio/core/squircle.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {activePalette} from './palette.js';
import {stars,brand} from './graphics.js';
import {today} from './editor.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function edit(n,key,field,label){n.dataset.edit=key;if(field)n.dataset.field=field;n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',label||'编辑');n.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target===n){e.preventDefault();n.click();}};return n;}
function round(n,r,s){n.dataset.dbRadius=String(r);n.dataset.dbSmoothing=String(s);n.style.borderRadius=r+'px';return n;}
function refresh(page){
 if(!page?.isConnected)return;
 for(const n of page.querySelectorAll('[data-db-radius]'))applySquircle(n,Number(n.dataset.dbRadius),Number(n.dataset.dbSmoothing));
}
function image(src,cls,crop){
 const img=el('img',cls);img.alt='';img.draggable=false;img.loading='eager';img.src=src;
 if(crop){
  img.style.width=crop.zoom*100+'%';img.style.height=crop.zoom*100+'%';
  img.style.left=(1-crop.zoom)*crop.x+'%';img.style.top=(1-crop.zoom)*crop.y+'%';
  img.style.objectPosition=crop.x+'% '+crop.y+'%';
 }
 return img;
}
function renderHero(d,movie){
 const hero=el('header','db-hero');
 if(movie)hero.classList.add(d.movieTextColor==='black'?'black':'white');
 const art=edit(el('div',movie?'db-movie-art':'db-cover'),'cover','','编辑作品图片');
 const frame=el('div','db-art-frame');
 if(!movie)round(frame,8,.9);
 if(d.image)frame.append(image(d.image,'db-art-image',d.crop));
 else frame.classList.add('empty');
 art.append(frame);hero.append(art);
 const info=el('div','db-info');
 const title=edit(el('h2','db-title',d.title),'info','title',movie?'编辑电影名称':'编辑书名');
 info.append(title);
 const year=String(d.year||'').trim().replace(/^[（(]\s*|\s*[）)]$/g,'').trim();
 if(movie&&year)info.append(edit(el('p','db-year','('+year+')'),'info','year','编辑年份'));
 info.append(edit(el('p','db-meta',d.meta),'info','meta','编辑作品资料'));
 const score=round(edit(el('aside','db-score'),'score','score','编辑豆瓣评分'),9,.8);
 const label=el('div','db-score-label','豆瓣评分');label.append(el('sup','','TM'));
 score.append(label,el('div','db-score-number',Number(d.score).toFixed(1)),stars(Math.round(d.score)*10,'豆瓣评分 '+Number(d.score).toFixed(1)+' 分'));
 hero.append(info,score);return hero;
}
function renderReview(d,movie){
 const shadow=el('div','db-review-shadow');
 const review=round(el('article','db-review'),17,.8);
 const header=el('div','db-review-header');
 const avatar=edit(el('div','db-avatar'),'user','','编辑头像');
 if(d.avatar)avatar.append(image(d.avatar,'db-avatar-image'));
 else avatar.textContent=Array.from(d.name.trim())[0]||'';
 const user=el('div','db-user-info');
 user.append(edit(el('div','db-user-name',d.name),'user','name','编辑昵称'));
 const meta=el('div','db-user-meta');
 const time=edit(el('time','db-date',d.dateSync?today():d.date),'date','date','编辑日期');
 const status=edit(el('span','db-status',d.status.trim()||(movie?'看过':'读过')),'date','status','编辑状态');
 const personal=edit(stars(d.stars*20,'个人评分 '+d.stars+' 星'),'stars','stars','编辑个人星级');
 meta.append(time,status,personal);user.append(meta);header.append(avatar,user);
 const body=el('div','db-body');
 body.dataset.edit='body';body.dataset.richKey='body';body.dataset.field='body';
 body.tabIndex=0;body.setAttribute('role','textbox');body.setAttribute('aria-multiline','true');body.setAttribute('aria-label',movie?'影评正文':'书评正文');
 body.style.fontSize=d.size+'px';body.style.fontWeight=String(closestWeight(d.font,d.weight));
 body.style.lineHeight=String(d.line);body.style.letterSpacing=d.tracking+'px';body.style.textAlign=d.align;
 body.style.setProperty('--db-gap',d.gap+'em');
 fillRichBody(body,d);
 const footer=edit(el('p','db-footer',d.footer.trim()||(movie?'在豆瓣标记了56部影视':'在豆瓣标记了56本图书')),'footer','footer','编辑底部文字');
 review.append(header,body,footer);shadow.append(review);return shadow;
}
export function render(root,d){
 const movie=d.format==='movie';
 const page=el('div','db-page');page.dataset.format=d.format;
 page.style.fontFamily=ensureFont(d.font);
 for(const [key,value] of Object.entries(activePalette(d)))page.style.setProperty(key,value);
 const scroll=el('div','db-scroll');const inner=el('div','db-inner');
 const logo=edit(brand(),'appearance','','编辑主题配色');
 const sheet=round(el('div','db-sheet'),12,.8);
 sheet.append(renderHero(d,movie),renderReview(d,movie));
 inner.append(logo,sheet);scroll.append(inner);page.append(scroll);
 applyPageHeight(page,scroll,d);root.replaceChildren(page);
 refresh(page);requestAnimationFrame(()=>refresh(page));
 if(document.fonts)document.fonts.ready.then(()=>refresh(page));
 for(const img of page.querySelectorAll('img'))img.addEventListener('load',()=>refresh(page),{once:true});
}
export function tick(root,d){
 if(!d.dateSync)return;
 const time=root.querySelector('.db-date');const date=today();
 if(time&&time.textContent!==date)time.textContent=date;
}
export function refreshRich(page){refresh(page);}
export async function prepareExport(page){
 if(document.fonts)await document.fonts.ready;
 const body=page.querySelector('.db-body');
 if(body){body.classList.remove('rich-size-guard');body.removeAttribute('contenteditable');}
 refresh(page);
}
