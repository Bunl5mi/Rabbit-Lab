import {heart,plus,smallPlus,down,more,repost,comment,share,bookmark,mute,picture} from './icons.js';
function el(tag,cls,text){
 const n=document.createElement(tag);n.className=cls;
 if(text!==undefined)n.textContent=text;
 return n;
}
function action(cls,key,label){
 const b=el('button',cls);b.type='button';b.dataset.edit=key;b.setAttribute('aria-label',label);return b;
}
function icon(cls,svg){const n=el('span','ig-svg '+cls);n.innerHTML=svg;return n;}
function image(src,name){
 if(src&&/^(?:blob:|data:image\/)/i.test(src)){
  const n=el('img','ig-image');n.src=src;n.alt='';n.draggable=false;return n;
 }
 return el('span','ig-avatar-fallback',Array.from(name||'兔')[0]);
}
function navigation(page,d){
 const nav=el('div','ig-nav');
 nav.append(icon('ig-nav-plus',plus));
 const brand=el('div','ig-brand');
 if(d.logoPath&&/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE.,+\s-]+$/.test(d.logoPath)){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 512 146');svg.setAttribute('class','ig-logo');
  const path=document.createElementNS(ns,'path');path.setAttribute('d',d.logoPath);path.setAttribute('fill','currentColor');svg.append(path);brand.append(svg);
 }else brand.append(el('span','ig-logo-fallback','Instagram'));
 brand.append(icon('ig-nav-down',down));
 const fav=icon('ig-nav-heart',heart(false,true));
 if(d.notification)fav.append(el('span','ig-nav-dot'));
 nav.append(brand,fav);page.append(nav);
}
function stories(page,d){
 const bar=el('div','ig-stories');
 d.stories.forEach((s,i)=>{
  const item=action('ig-story','story','编辑快拍 '+s.name);item.dataset.index=String(i);
  if(!i){
   const own=el('span','ig-story-own');const av=el('span','ig-story-own-avatar');av.append(image(s.src,s.name));
   own.append(av,icon('ig-story-add',smallPlus));item.append(own);
  }else{
   const ring=el('span','ig-story-ring');const inner=el('span','ig-story-inner');const av=el('span','ig-story-avatar');
   av.append(image(s.src,s.name));inner.append(av);ring.append(inner);item.append(ring);
  }
  item.append(el('span','ig-story-name',s.name));bar.append(item);
 });
 page.append(bar);
}
function account(post,d){
 const row=el('div','ig-post-head');
 const av=action('ig-post-avatar','avatar','更换头像');av.append(image(d.avatar,d.username));
 const info=action('ig-post-info','account','编辑账号');info.append(el('span','ig-post-name',d.username||'username'));
 if(d.subtitle)info.append(el('span','ig-post-sub',d.subtitle));
 const follow=action('ig-post-follow','follow','切换关注状态');follow.textContent=d.followed?'已关注':'关注';follow.style.borderRadius=d.radius+'px';
 row.append(av,info,follow,icon('ig-post-more',more));post.append(row);
}
function media(post,d){
 if(!d.images.length)return;
 const index=Math.min(d.images.length-1,Math.max(0,d.imageIndex));
 const frame=action('ig-post-image','media','更换帖子图片');
 const ratios={'1:1':'1 / 1','4:3':'4 / 3','3:4':'3 / 4','4:5':'4 / 5','16:9':'16 / 9'};
 const src=d.images[index];
 if(d.ratio!=='original'||!src)frame.style.aspectRatio=ratios[d.ratio]||'4 / 3';
 if(src){
  const img=image(src,'');if(d.ratio==='original')frame.classList.add('ig-original');frame.append(img);
 }else{
  const empty=el('span','ig-media-empty');empty.append(icon('ig-empty-icon',picture),el('span','ig-empty-text','点击选择测试图片'));frame.append(empty);
 }
 if(d.showCounter&&d.images.length>1)frame.append(el('span','ig-post-counter',`${index+1}/${d.images.length}`));
 if(d.showMute)frame.append(icon('ig-post-mute',mute));
 post.append(frame);
 if(d.images.length>1){
  const row=el('div','ig-post-dots');
  d.images.forEach((_,i)=>{const dot=action('ig-post-dot'+(i===index?' active':''),'slide','第 '+(i+1)+' 张');dot.dataset.index=String(i);row.append(dot);});post.append(row);
 }
}
function actions(post,d){
 const row=el('div','ig-post-actions');const left=el('div','ig-left-actions');
 const list=[['like',heart(d.liked),'点赞'],['comment',comment,'评论'],['repost',repost(d.repostStyle),'转发'],['share',share,'分享']];
 list.forEach(([key,art,label],i)=>{
  const g=action('ig-action-group ig-group-'+key,key,label);
  g.append(icon('ig-action-'+key+(key==='like'&&d.liked?' liked':''),art));
  if(d.metricVisible[i]&&d.metrics[i]!=='')g.append(el('span','ig-count',d.metrics[i]));left.append(g);
 });
 const save=action('ig-save','bookmark','收藏');save.append(icon('ig-action-save',bookmark(d.saved)));row.append(left,save);post.append(row);
}
function fillTags(node,text){
 const re=/(#[\p{L}\p{N}\p{M}_]+|@[A-Za-z0-9_.]+)/gu;
 let last=0;
 for(const match of String(text).matchAll(re)){
  node.append(document.createTextNode(text.slice(last,match.index)),el('span','ig-hashtag',match[0]));last=match.index+match[0].length;
 }
 node.append(document.createTextNode(text.slice(last)));
}
function caption(post,d){
 const text=d.translated?d.translation:d.caption;
 const row=el('div','ig-post-caption'+(d.expanded?' expanded':' collapsed'));
 const name=action('ig-caption-name','account','编辑用户名');name.textContent=d.username||'username';
 const body=el('span','ig-caption-body');body.dataset.edit='caption';fillTags(body,text||'');
 const toggle=action('ig-more-toggle','expand',d.expanded?'收起正文':'展开正文');toggle.textContent=d.expanded?'收起':'展开';
 row.append(name,body,toggle);post.append(row);
 const meta=el('div','ig-post-meta');const time=action('ig-meta-time','time','编辑发布时间');time.textContent=d.time;meta.append(time);
 if(d.showTranslation){const t=action('ig-translate','translate','切换翻译');t.textContent=d.translated?'查看原文':'查看翻译';meta.append(el('span','ig-meta-dot','·'),t);}
 post.append(meta);
 requestAnimationFrame(()=>{
  if(!row.isConnected)return;
  const measure=el('span','ig-caption-measure');measure.textContent=text||'';row.append(measure);
  const available=row.clientWidth-28-name.offsetWidth-4;
  const long=measure.getBoundingClientRect().width>available*(row.getBoundingClientRect().width/row.offsetWidth)+.5||String(text).includes('\n');
  measure.remove();toggle.hidden=!long;
 });
}
export function renderFeed(page,d){
 if(d.showNavigation)navigation(page,d);
 if(d.showStories)stories(page,d);
 const post=el('div','ig-post');account(post,d);media(post,d);actions(post,d);caption(post,d);page.append(post);
}
