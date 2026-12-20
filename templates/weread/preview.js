import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {applySquircle} from '../../studio/core/squircle.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';
import {wereadAssets,wereadRanks,wereadBadges} from './assets.js';
import {rating,readingTime,month} from './model.js';

const bookFontURL='https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@700&display=swap';
let bookFontSheet=null;
let bookFontRetryAt=0;
function loadBookFontSheet(){
 if(bookFontSheet)return bookFontSheet;
 if(Date.now()<bookFontRetryAt)return Promise.reject(new Error('书名字体暂时无法连接'));
 bookFontSheet=new Promise((resolve,reject)=>{
  const old=document.getElementById('wr-original-book-font');
  if(old?.sheet){resolve();return;}
  const link=old||document.createElement('link');
  link.id='wr-original-book-font';link.rel='stylesheet';link.crossOrigin='anonymous';
  let timer=0,settled=false;
  const finish=error=>{
   if(settled)return;settled=true;clearTimeout(timer);
   link.onload=null;link.onerror=null;
   if(error){link.remove();bookFontSheet=null;bookFontRetryAt=Date.now()+5000;reject(error);}
   else{bookFontRetryAt=0;resolve();}
  };
  link.onload=()=>finish();
  link.onerror=()=>finish(new Error('无法加载微信读书原版宋体样式'));
  timer=setTimeout(()=>finish(new Error('微信读书原版宋体样式加载超时')),18000);
  if(!old){link.href=bookFontURL;document.head.append(link);}
 });
 return bookFontSheet;
}
function bookText(page){
 return Array.from(page.querySelectorAll('.wr-title,.wr-author')).map(node=>node.textContent||'').join('').trim();
}
async function ensureBookFont(page){
 if(!page?.classList.contains('wr-original-book'))return;
 const text=bookText(page);if(!text)return;
 await loadBookFontSheet();
 if(!document.fonts?.load)throw new Error('当前浏览器不支持字体检测');
 const sample=Array.from(new Set(Array.from(text))).join('');
 let timer=0;
 try{
  const faces=await Promise.race([
   document.fonts.load('700 18px "Noto Serif SC"',sample),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('微信读书原版宋体加载超时')),25000);})
  ]);
  if(!faces.length||faces.some(face=>face.status!=='loaded'))throw new Error('微信读书原版宋体未能正确加载');
 }finally{clearTimeout(timer);}
}


const smile=`<svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='12' cy='12' r='9'/><path d='M8 14c1.8 3 6.2 3 8 0'/><circle cx='8.5' cy='8.5' r='1.1' fill='currentColor' stroke='none'/><circle cx='15.5' cy='8.5' r='1.1' fill='currentColor' stroke='none'/></svg>`;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function edit(n,key,label,field=''){
 n.dataset.edit=key;if(field)n.dataset.field=field;n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',label);
 n.onkeydown=e=>{if(e.target===n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();n.click();}};return n;
}
function img(source,cls='',alt=''){
 const n=el('img',cls);n.alt=alt;n.draggable=false;n.loading='eager';n.src=source;
 n.onerror=()=>{n.classList.add('wr-image-error');};return n;
}
function numberNode(value){return el('span','wr-number',value);}
function book(d){
 const section=el('section','wr-book');
 const cover=edit(el('div','wr-cover'),'cover','编辑书籍封面');
 if(d.cover)cover.append(img(d.cover));else cover.classList.add('empty');
 const info=el('div','wr-book-info');
 const title=edit(el('h1','wr-title',d.title),'book','编辑书名','title');
 const author=el('div','wr-author');
 author.append(edit(el('span','',d.author),'book','编辑作者','author'));
 if(d.translator.trim())author.append(el('span','wr-role',' / '),edit(el('span','',d.translator),'book','编辑译者','translator'),el('span','wr-role',' 译'));
 info.append(title,author);
 if(d.rank!=='不显示'&&wereadRanks[d.rank]){
  const rank=edit(el('div','wr-rank'),'rank','选择书籍榜单');rank.append(img(wereadRanks[d.rank],'',d.rank));info.append(rank);
 }
 info.append(edit(el('p','wr-description',d.description),'description','编辑书籍简介','description'));
 section.append(cover,info);return section;
}
function stats(d){
 const section=el('section','wr-stats');
 function column(label,key,field){
  const wrap=edit(el('div','wr-stat'),key,'编辑'+label,field);
  const value=el('div','wr-stat-value'),detail=el('div','wr-stat-detail');
  wrap.append(el('div','wr-stat-label',label),value,detail);section.append(wrap);return {value,detail};
 }
 const people=column('阅读','readers','readers');
 people.value.append(numberNode(d.readers||'5.8'),el('small','','万人'));
 people.detail.textContent=d.friends.trim()||'1 个朋友在读';
 const time=column('我的阅读','reading','hours');const t=readingTime(d);
 if(t.hours)time.value.append(numberNode(t.hours),el('small','','小时'));
 if(t.minutes||!t.hours)time.value.append(numberNode(t.minutes),el('small','','分钟'));
 time.detail.classList.add('wr-progress');time.detail.append(img(wereadAssets.progress),el('span','','已读到 '+(d.progress||'35')+'%'));
 const words=column('字数','publish','words');
 words.value.append(numberNode(d.words||'10.2'),el('small','','万字'));
 words.detail.classList.add('wr-published');words.detail.textContent=d.publishSync||!d.publish.trim()?month():d.publish;
 const copyright=column('版权信息','copyright','publisher');copyright.value.classList.add('wr-copyright');
 copyright.value.append(img(wereadAssets.copyright,'','版权'));copyright.detail.textContent=d.publisher;
 return section;
}
function recommendation(d){
 const card=el('section','wr-rating wr-round');const result=rating(d);
 const header=el('div','wr-rating-header');
 const title=edit(el('h2','wr-rating-title','微信读书推荐值 '),'rating','编辑推荐值');
 title.append(numberNode(result.score),el('small','','%'));
 header.append(title,edit(el('span','wr-write','写点评'),'addReview','添加书评'));
 const summary=el('div','wr-rating-summary');
 const badge=edit(el('div','wr-badge'),'badge','选择推荐徽章');
 badge.append(img(wereadBadges[d.badge],'',d.badge));
 const bars=edit(el('div','wr-bars'),'rating','编辑评价比例');
 ['推荐','一般','不行'].forEach((label,i)=>{
  const row=el('div','wr-bar-row'),track=el('div','wr-track'),fill=el('div','wr-fill');
  fill.style.width=(result.total?result.counts[i]/result.total*100:0)+'%';
  track.append(fill);row.append(el('span','',label),track);bars.append(row);
 });
 summary.append(badge,bars);
 const tabs=el('div','wr-tabs');const hasCounts=[d.good,d.average,d.bad].some(v=>v!=='');
 const values=[hasCounts?String(result.total):'',d.good,d.average,d.bad];
 ['全部','推荐','一般','不行'].forEach((text,index)=>{
  const chip=edit(el('span','wr-chip'),'rating','编辑'+text+'人数',['','good','average','bad'][index]);
  chip.append(document.createTextNode(text+'('),numberNode(values[index]),document.createTextNode(')'));tabs.append(chip);
 });
 card.append(header,summary,tabs);
 const available=d.tags.filter(tag=>tag.name.trim());
 if(available.length){
  const wrap=el('div','wr-tags-wrap');const list=el('div','wr-tags');
  for(const tag of available){
   const text=tag.name.trim()+(tag.count!==''?'('+tag.count+')':'');
   list.append(edit(el('span','wr-chip',text),'tag','编辑标签 '+tag.name,tag.id));
  }
  list.addEventListener('scroll',()=>wrap.classList.toggle('scrolled',list.scrollLeft>1),{passive:true});
  wrap.append(list);card.append(wrap);
 }
 return card;
}
function reviewCard(review,index,d){
 const card=el('article','wr-review wr-round');card.dataset.reviewId=review.id;
 const header=edit(el('div','wr-review-header'),'review','编辑第 '+(index+1)+' 条书评的头像和名称',review.id);
 header.dataset.reviewProfile=review.id;
 const avatar=el('span','wr-avatar'+(index%2?' pink':''));
 if(review.avatar)avatar.append(img(review.avatar));else avatar.textContent=Array.from(review.name.trim())[0]||'';
 const name=el('span','wr-review-name',review.name);
 name.dataset.reviewName=review.id;
 if(!review.name.trim())name.classList.add('wr-name-empty');
 const status=el('span','wr-review-status');status.innerHTML=smile;status.append(el('span','',review.status.trim()||'读完推荐'));
 header.append(avatar,name,status);
 const body=el('div','wr-body');body.dataset.edit='body';body.dataset.richKey=review.id;body.dataset.field=review.id;
 body.tabIndex=0;body.setAttribute('role','textbox');body.setAttribute('aria-multiline','true');body.setAttribute('aria-label','书评 '+(index+1));
 body.style.fontSize=d.size+'px';body.style.lineHeight=String(d.line);
 body.style.fontWeight=String(closestWeight(d.font,d.weight));body.style.textAlign=d.align;body.style.letterSpacing=d.tracking+'px';body.style.setProperty('--wr-gap',d.gap+'em');
 fillRichBody(body,review);
 const actions=edit(el('div','wr-review-actions'),'review','编辑点赞和评论数量',review.id);
 const art=el('div','wr-review-art');
 art.append(img(wereadAssets.reviewActions,'wr-action-image'),el('span','wr-count wr-like',review.like),el('span','wr-count wr-comment',review.comment));
 actions.append(art);card.append(header,body,actions);return card;
}
export function refreshRich(page){
 if(!page?.isConnected||!page.offsetWidth)return;
 for(const card of page.querySelectorAll('.wr-round'))applySquircle(card,14,.8);
}
export function render(root,d){
 const previous=root.querySelector('.wr-tags');const tagScroll=previous?.scrollLeft||0;
 const page=el('article','wr-page'+(d.numberFont==='independent'?' wr-independent':'')+(d.bookFont!=='follow'?' wr-original-book':''));
 page.style.setProperty('--wr-font',ensureFont(d.font));
 const top=edit(el('header','wr-topbar'),'readers','编辑今日在读人数','todayReading');
 top.append(img(wereadAssets.topbar),el('span','wr-top-number',d.todayReading||'249'));
 const content=el('div','wr-content');applyPageHeight(page,content,d);
 content.append(book(d),stats(d));
 if(d.showRating)content.append(recommendation(d));
 if(d.reviews.length){
  const list=el('section','wr-reviews');
  d.reviews.forEach((review,index)=>list.append(reviewCard(review,index,d)));
  content.append(list);
 }
 const bottom=el('footer','wr-bottom');bottom.append(img(wereadAssets.bottom),el('span','wr-read-text','阅 读'));
 page.append(top,content,bottom);root.replaceChildren(page);
 const tags=page.querySelector('.wr-tags');if(tags&&tagScroll){tags.scrollLeft=tagScroll;tags.parentElement.classList.toggle('scrolled',tags.scrollLeft>1);}
 let frame=0;const refresh=()=>{
  if(frame||!page.isConnected)return;
  frame=requestAnimationFrame(()=>{frame=0;refreshRich(page);});
 };
 page.addEventListener('load',refresh,true);page.addEventListener('error',refresh,true);
 refreshRich(page);refresh();
 if(d.bookFont!=='follow'){
  ensureBookFont(page).then(()=>{
   if(!page.isConnected)return;
   page.dataset.bookFontStatus='loaded';refresh();
  }).catch(error=>{
   if(!page.isConnected)return;
   page.dataset.bookFontStatus='failed';
   console.warn('[Bunny Doll] '+error.message);refresh();
  });
 }
 if(document.fonts)document.fonts.ready.then(refresh);
 if(window.ResizeObserver){
  const observer=new ResizeObserver(()=>{if(!page.isConnected){observer.disconnect();return;}refresh();});
  page.querySelectorAll('.wr-round').forEach(n=>observer.observe(n));
 }
}
export function tick(root,d){
 if(!d.publishSync&&d.publish.trim())return;
 const target=root.querySelector('.wr-published');const value=month();
 if(target&&target.textContent!==value)target.textContent=value;
}
export async function prepareExport(page){
 if(!page)return;
 const bookPage=page.matches?.('.wr-page')?page:page.querySelector('.wr-page');
 for(const node of page.querySelectorAll('.wr-name-empty'))node.classList.remove('wr-name-empty');
 if(bookPage?.classList.contains('wr-original-book')){
  try{await ensureBookFont(bookPage);}
  catch(error){throw new Error('书名宋体加载失败：'+error.message+'。请稍后重试，或在排版中将书名与作者改为跟随页面。');}
 }
 for(const body of page.querySelectorAll('.wr-body')){body.removeAttribute('contenteditable');body.classList.remove('rich-size-guard');}
 const images=Array.from(page.querySelectorAll('img'));
 for(const image of images){
  if(!image.complete&&image.decode){try{await image.decode();}catch{}}
  if(!image.naturalWidth)throw new Error('微信读书素材尚未加载完成，请检查图片后重试');
 }
 if(document.fonts)await document.fonts.ready;
 refreshRich(page);
}
