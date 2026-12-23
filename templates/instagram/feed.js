import {heart,plus,smallPlus,down,more,repost,comment,share,bookmark,music,mute,sound,picture} from './icons.js';
import {instagramWordmark} from './wordmark.js';
import {modernWordmark,modernMore,modernBookmark} from './modern.js';
import {isSampleImage} from './assets.js';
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
 const fallback=()=>el('span','ig-avatar-fallback',Array.from(name||'兔')[0]);
 if(src&&(/^(?:blob:|data:image\/)/i.test(src)||isSampleImage(src))){
  const n=el('img','ig-image');n.alt='';n.draggable=false;
  if(isSampleImage(src))n.referrerPolicy='no-referrer';
  n.onerror=()=>{
   if(!n.parentElement)return;
   if(n.parentElement.classList.contains('ig-post-slide')){
    const empty=el('span','ig-media-empty');empty.append(icon('ig-empty-icon',picture),el('span','ig-empty-text','图片加载失败，点击更换'));
    n.parentElement.classList.add('ig-slide-missing');n.replaceWith(empty);
   }else n.replaceWith(fallback());
  };
  n.src=src;return n;
 }
 return fallback();
}
function navigation(page,d){
 const nav=el('div','ig-nav');
 nav.append(icon('ig-nav-plus',plus));
 const brand=el('div','ig-brand');
 if(d.edition==='modern'){
  const wordmark=el('span','ig-modern-wordmark');
  wordmark.innerHTML=modernWordmark;
  brand.append(wordmark);
 }else{
  brand.innerHTML=instagramWordmark;
  brand.append(icon('ig-nav-down',down));
 }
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
 if(d.subtitleMode==='music'){
  const track=[String(d.musicArtist||'').trim(),String(d.musicTitle||'').trim()].filter(Boolean).join(' · ');
  if(track){
   const sub=el('span','ig-post-sub ig-post-music');
   sub.append(icon('ig-music-note',music),el('span','ig-music-title',track));
   info.append(sub);
  }
 }else if(d.subtitleMode!=='hidden'&&d.subtitle){
  info.append(el('span','ig-post-sub',d.subtitle));
 }
 const follow=action('ig-post-follow','follow','切换关注状态');follow.textContent=d.followed?'已关注':'关注';follow.style.borderRadius=d.radius+'px';
 row.append(av,info,follow,icon('ig-post-more',d.edition==='modern'?modernMore:more));post.append(row);
}
function media(post,d){
 if(!d.images.length)return;
 const index=Math.min(d.images.length-1,Math.max(0,d.imageIndex));
 const mediaWrap=el('div','ig-media-wrap');
 const frame=action('ig-post-image','media','更换帖子图片');
 const ratios={'1:1':'1 / 1','4:3':'4 / 3','3:4':'3 / 4','4:5':'4 / 5','16:9':'16 / 9'};
 const original=d.ratio==='original';
 if(original)frame.classList.add('ig-original');
 const slider=el('span','ig-post-slider');
 slider.style.transform=`translateX(-${index*100}%)`;
 d.images.forEach(source=>{
  const slide=el('span','ig-post-slide');
  if(!original||!source)slide.style.aspectRatio=ratios[d.ratio]||'4 / 3';
  if(source)slide.append(image(source,''));
  else{
   const empty=el('span','ig-media-empty');empty.append(icon('ig-empty-icon',picture),el('span','ig-empty-text','点击选择测试图片'));slide.append(empty);
  }
  slider.append(slide);
 });
 frame.append(slider);
 if(d.showCounter&&d.images.length>1)frame.append(el('span','ig-post-counter',`${index+1}/${d.images.length}`));
 mediaWrap.append(frame);
 if(d.soundMode==='muted'||d.soundMode==='sound'){
  const muted=d.soundMode==='muted';
  const speaker=action('ig-post-sound','sound',muted?'切换为有声图标':'切换为静音图标');
  speaker.setAttribute('aria-pressed',String(!muted));
  speaker.append(icon('ig-speaker-icon',muted?mute:sound));
  mediaWrap.append(speaker);
 }
 post.append(mediaWrap);
 if(d.images.length>1){
  const row=el('div','ig-post-dots');
  d.images.forEach((_,i)=>{const dot=action('ig-post-dot'+(i===index?' active':''),'slide','第 '+(i+1)+' 张');dot.dataset.index=String(i);row.append(dot);});post.append(row);
 }
}
export function likeCount(value,liked){
 const raw=String(value??'');
 if(!liked||!/^\d{1,3}(?:,\d{3})*$|^\d+$/.test(raw))return raw;
 const count=Number(raw.replace(/,/g,''));
 if(!Number.isSafeInteger(count)||count>=Number.MAX_SAFE_INTEGER)return raw;
 return (count+1).toLocaleString('en-US');
}
function actions(post,d){
 const row=el('div','ig-post-actions');const left=el('div','ig-left-actions');
 const list=[['like',heart(d.liked),'点赞'],['comment',comment,'评论'],['repost',repost(d.repostStyle),'转发'],['share',share,'分享']];
 list.forEach(([key,art,label],i)=>{
  const g=action('ig-action-group ig-group-'+key,key,label);
  g.append(icon('ig-action-'+key+(key==='like'&&d.liked?' liked':''),art));
  if(d.metricVisible[i]&&d.metrics[i]!=='')g.append(el('span','ig-count',i===0?likeCount(d.metrics[i],d.liked):d.metrics[i]));left.append(g);
 });
 const save=action('ig-save','bookmark','收藏');save.append(icon('ig-action-save',d.edition==='modern'?modernBookmark(d.saved):bookmark(d.saved)));row.append(left,save);post.append(row);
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
 const row=el('div','ig-post-caption');
 const name=action('ig-caption-name','account','编辑用户名');name.textContent=d.username||'username';
 const body=el('span','ig-caption-body');body.dataset.edit='caption';fillTags(body,d.caption||'');
 row.append(name,body);post.append(row);
 const meta=el('div','ig-post-meta');
 const time=action('ig-meta-time','time','编辑发布时间');time.textContent=d.time||'';
 if(time.textContent)meta.append(time);
 if(d.translationPrompt!=='hidden'){
  const t=action('ig-translate','translate','切换翻译提示文字');
  t.textContent=d.translationPrompt==='original'?'查看原文':'查看翻译';
  if(time.textContent)meta.append(el('span','ig-meta-dot'));
  meta.append(t);
 }
 if(meta.childElementCount)post.append(meta);
}
export function renderFeed(page,d){
 if(d.showNavigation)navigation(page,d);
 if(d.showStories)stories(page,d);
 const post=el('div','ig-post');account(post,d);media(post,d);actions(post,d);caption(post,d);page.append(post);
}
