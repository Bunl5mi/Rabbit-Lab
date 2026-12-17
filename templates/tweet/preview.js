import {icon} from '../../studio/icons.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';
import {isLocalImage} from '../../studio/core/images.js';
import {ensureFont,getFont,closestWeight} from '../../studio/core/fonts.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {applySquircle} from '../../studio/core/squircle.js';
import {paintMeta} from './social.js';
import {renderMedia} from './media.js';
import {renderComments} from './comments.js';
import {tweetImage} from './assets.js';
import {grokIcon,verifiedIcon} from './icons.js';

function el(tag,cls,text){
 const node=document.createElement(tag);node.className=cls;
 if(text!==undefined)node.textContent=text;
 return node;
}
function editable(cls,panel,label,field=''){
 const node=el('button',cls);node.type='button';node.dataset.edit=panel;
 node.setAttribute('aria-label',label);if(field)node.dataset.field=field;return node;
}
function svgWrap(cls,svg){const n=el('span',cls);n.innerHTML=svg;return n;}

function renderNavigation(page,d){
 const nav=el('div','tw-nav');
 nav.append(tweetImage('navigation',d.dark,'tw-nav-img'));
 nav.append(el('span','tw-nav-title','帖子'),svgWrap('tw-nav-grok',grokIcon));
 const fallback=svgWrap('tw-nav-fallback',icon('back'));nav.append(fallback);
 page.append(nav);
}

function renderAccount(host,d){
 const head=el('div','tw-head');
 const avatar=editable('tw-avatar','account','编辑头像');
 if(isLocalImage(d.avatar)){
  const image=el('img','tw-avatar-img');image.alt='';image.draggable=false;
  image.onerror=()=>{avatar.textContent=Array.from(d.name.trim())[0]||'兔';};
  image.src=d.avatar;avatar.append(image);
 }else avatar.textContent=Array.from(d.name.trim())[0]||'兔';
 const info=editable('tw-info','account','编辑账号','name');
 const name=el('span','tw-name',d.name.trim()||'用户名');
 if(d.verified)name.append(svgWrap('tw-badge',verifiedIcon));
 const handle=el('span','tw-handle','@'+(d.handle.trim().replace(/^@+/,'')||'username'));
 info.append(name,handle);
 const subscribe=el('div','tw-subscribe');
 subscribe.append(tweetImage('subscribe',d.dark,'tw-subscribe-img'),el('span','tw-subscribe-label','订阅'));
 head.append(avatar,info,subscribe);host.append(head);
}

function renderActions(host,d){
 const actions=el('div','tw-actions');
 actions.append(tweetImage('actions',d.dark,'tw-actions-img'));
 const items=[['reply','comment','回复',7],['retweet','retweet','转发',30.5],['like','heart','点赞',53.5],['bookmark','bookmark','书签',77]];
 for(const [key,symbol,label,x] of items){
  const button=editable('tw-action-hit','metrics','编辑'+label,key);
  button.style.left=(x-7)+'%';
  const count=el('span','tw-action-number',d[key]);
  count.style.left=x+'%';
  const fallback=svgWrap('tw-action-fallback',icon(symbol));fallback.style.left=(x-6.5)+'%';
  actions.append(button,count,fallback);
 }
 host.append(actions);
}

export function render(root,d){
 const page=el('article','lab-tweet'+(d.dark?' dark':''));
 page.style.fontFamily=ensureFont(d.font);
 renderNavigation(page,d);
 const host=el('div','tw-content');page.append(host);
 applyPageHeight(page,host,d);
 renderAccount(host,d);
 const translation=editable('tw-translation','translation','翻译设置','language');
 translation.hidden=!d.translation;
 translation.append(svgWrap('tw-translation-grok',grokIcon),el('span','tw-language','由 Grok 翻译自'+(d.language.trim()||'英语')));
 host.append(translation);
 const body=el('div','tw-body');body.dataset.edit='body';body.tabIndex=0;
 body.setAttribute('role','textbox');body.setAttribute('aria-label','推文正文');body.setAttribute('aria-multiline','true');
 body.style.fontSize=d.size+'px';body.style.lineHeight=String(d.line);
 body.style.fontWeight=d.weight==='580'&&getFont(d.font).weights.length>1?'580':String(closestWeight(d.font,d.weight));
 body.style.setProperty('--rich-gap',d.gap+'em');body.style.letterSpacing=d.tracking+'px';body.style.textAlign=d.align;
 fillRichBody(body,d);host.append(body);
 const rate=editable('tw-rate','translation','评价此翻译','rate');rate.hidden=!d.rate;
 rate.append(document.createTextNode('评价此翻译：'),tweetImage('rate',d.dark,'tw-rate-img'));host.append(rate);
 renderMedia(host,d);
 const meta=editable('tw-meta','meta','编辑发布时间与浏览量');paintMeta(meta,d);host.append(meta);
 renderActions(host,d);
 renderComments(host,d);
 if(d.showBottom){
  const bottom=editable('tw-bottom','bottom','编辑底部回复文字','replyText');
  bottom.append(tweetImage('bottom',d.dark,'tw-bottom-img'),el('span','tw-bottom-label',d.replyText.trim()||'发布你的回复'));
  page.append(bottom);
 }
 root.replaceChildren(page);
 if(d.media.length)requestAnimationFrame(()=>{
  if(!page.isConnected)return;
  page.querySelectorAll('.lab-media-frame').forEach(frame=>applySquircle(frame,10,.8));
 });
}
