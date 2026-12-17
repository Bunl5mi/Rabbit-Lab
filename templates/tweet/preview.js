import {icon} from '../../studio/icons.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';
import {isLocalImage} from '../../studio/core/images.js';
import {formatMeta} from './social.js';
import {renderMedia} from './media.js';
import {renderComments} from './comments.js';
export function render(root,d){
 const fonts={system:'-apple-system,BlinkMacSystemFont,PingFang SC,sans-serif',serif:'Songti SC,SimSun,serif',mono:'monospace'};
 const page=document.createElement('article');
 page.className='lab-tweet'+(d.dark?' dark':'');
 page.style.minHeight=d.height+'px';
 page.innerHTML=`<div class='tw-nav'>${icon('back')}<strong>帖子</strong>${icon('more')}</div><div class='tw-head'><button class='tw-avatar' data-edit='account' aria-label='编辑账号'></button><button class='tw-info' data-edit='account'><span class='tw-name'></span><span class='tw-handle'></span></button><span class='tw-subscribe'>订阅</span></div><button class='tw-translation' data-edit='translation'></button><div class='tw-body' data-edit='body' role='textbox' aria-label='推文正文' aria-multiline='true' tabindex='0'></div><button class='tw-rate' data-edit='translation'>评价此翻译　♡　♧</button><button class='tw-meta' data-edit='meta'></button><div class='tw-actions'></div>`;
 const q=s=>page.querySelector(s);
 const avatar=q('.tw-avatar');
 if(isLocalImage(d.avatar)){
  const image=document.createElement('img');image.alt='';image.draggable=false;
  image.onerror=()=>{avatar.textContent=Array.from(d.name.trim())[0]||'兔';};
  image.src=d.avatar;avatar.append(image);
 }else avatar.textContent=Array.from(d.name.trim())[0]||'兔';
 q('.tw-info').dataset.field='name';
 q('.tw-name').textContent=d.name||'用户名';
 if(d.verified){const badge=document.createElement('span');badge.className='tw-badge';badge.innerHTML=icon('check');q('.tw-name').append(badge);}
 q('.tw-handle').textContent='@'+(d.handle.trim().replace(/^@+/,'')||'username');
 q('.tw-translation').hidden=!d.translation;
 q('.tw-translation').textContent='由 Grok 翻译自'+(d.language.trim()||'英语');
 q('.tw-rate').hidden=!d.rate;
 const body=q('.tw-body');
 body.style.fontFamily=fonts[d.font]||fonts.system;body.style.fontSize=d.size+'px';body.style.lineHeight=d.line;body.style.fontWeight=d.weight;
 body.style.setProperty('--rich-gap',d.gap+'em');
 body.style.letterSpacing=d.tracking+'px';body.style.textAlign=d.align;
 fillRichBody(body,d);
 if(d.media.length){
  const media=document.createElement('div');
  renderMedia(media,d);
  q('.tw-meta').before(media);
 }
 q('.tw-meta').textContent=formatMeta(d);
 q('.tw-meta').setAttribute('aria-label','编辑发布时间与浏览量');
 for(const [key,symbol,label] of [['reply','comment','回复'],['retweet','retweet','转发'],['like','heart','点赞'],['bookmark','bookmark','书签']]){
  const button=document.createElement('button');button.dataset.edit='metrics';button.dataset.field=key;button.setAttribute('aria-label','编辑'+label);button.innerHTML=icon(symbol);button.append(document.createTextNode(d[key]));q('.tw-actions').append(button);
 }
 const share=document.createElement('span');share.innerHTML=icon('share');q('.tw-actions').append(share);
 renderComments(page,d);
 root.replaceChildren(page);
}