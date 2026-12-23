import * as art from './profile-icons.js';
import {isProfileSample} from './profile-model.js';
function el(tag,cls,text){
 const n=document.createElement(tag);n.className=cls;
 if(text!==undefined)n.textContent=text;
 return n;
}
function button(cls,key,label,index){
 const b=el('button',cls);b.type='button';b.dataset.edit=key;b.setAttribute('aria-label',label);
 if(index!==undefined)b.dataset.index=String(index);
 return b;
}
function icon(cls,svg){const n=el('span','igp-icon '+cls);n.innerHTML=svg;return n;}
function image(src,name=''){
 const fallback=()=>el('span','igp-fallback',Array.from(name||'')[0]||'');
 if(!src||(!/^(?:blob:|data:image\/)/i.test(src)&&!isProfileSample(src)))return fallback();
 const img=el('img','igp-image');img.alt='';img.draggable=false;
 if(isProfileSample(src))img.referrerPolicy='no-referrer';
 img.onerror=()=>{if(img.parentElement)img.replaceWith(fallback());};img.src=src;return img;
}
function navigation(host,p){
 const bar=el('div','igp-nav');
 const left=el('div','igp-nav-left');left.append(icon('igp-back',art.back));
 const username=button('igp-username','profile-account','编辑主页账号');username.textContent=p.username||'username';left.append(username);
 const right=el('div','igp-nav-right');
 if(p.showBell)right.append(icon('igp-bell',art.bell));
 right.append(icon('igp-menu',art.menu));bar.append(left,right);host.append(bar);
}
function account(host,p){
 const row=el('div','igp-account');
 const avatar=button('igp-avatar','profile-avatar','更换主页头像');avatar.append(image(p.avatar,p.name));
 const info=el('div','igp-info');
 if(p.name){const name=button('igp-name','profile-account','编辑名称');name.textContent=p.name;info.append(name);}
 const stats=el('div','igp-stats');
 [['posts','帖子'],['followers','粉丝'],['following','关注']].forEach(([key,label])=>{
  const item=button('igp-stat','profile-account','编辑'+label);item.dataset.field=key;
  item.append(el('span','igp-stat-num',p[key]),el('span','igp-stat-label',label));stats.append(item);
 });
 info.append(stats);row.append(avatar,info);host.append(row);
}
function biography(host,p){
 const bio=el('div','igp-bio');
 if(p.bio){const text=button('igp-bio-text','profile-bio','编辑个人简介');text.textContent=p.bio;bio.append(text);}
 if(p.showLink&&p.link){
  const link=button('igp-link','profile-bio','编辑外部链接');link.append(icon('igp-link-icon',art.link),el('span','igp-link-text',p.link));bio.append(link);
 }
 if(p.showThreads&&p.threads){
  const threads=button('igp-threads','profile-bio','编辑 Threads');threads.append(icon('igp-threads-icon',art.threads),el('span','igp-link-text',p.threads));bio.append(threads);
 }
 if(bio.childElementCount)host.append(bio);
}
function actions(host,p){
 const row=el('div','igp-actions');
 const follow=button('igp-action igp-follow'+(p.followed?' followed':''),'profile-follow','切换关注状态');
 follow.append(el('span','igp-follow-label',p.followed?p.followedText:p.followText));
 if(p.followed)follow.append(icon('igp-follow-arrow',art.arrow));
 const message=button('igp-action igp-message','profile-actions','编辑操作按钮');message.textContent=p.messageText;
 row.append(follow,message);
 if(p.showAdd){const add=button('igp-add','profile-actions','操作栏设置');add.append(icon('igp-add-icon',art.addUser));row.append(add);}
 host.append(row);
}
function highlights(host,p){
 const bar=el('div','igp-highlights');
 p.highlights.forEach((item,i)=>{
  const b=button('igp-highlight','profile-highlight','编辑精选快拍 '+(i+1),i);
  const ring=el('span','igp-highlight-ring');const circle=el('span','igp-highlight-circle');
  circle.append(image(item.src));ring.append(circle);
  b.append(ring,el('span','igp-highlight-label',item.label));bar.append(b);
 });
 host.append(bar);
}
function tabs(host,p){
 const row=el('div','igp-tabs');
 [[art.grid,'帖子'],[art.reels,'Reels'],[art.tagged,'被标记的帖子']].forEach(([svg,label],i)=>{
  const b=button('igp-tab'+(p.tab===i?' active':''),'profile-tab',label,i);
  b.setAttribute('aria-pressed',String(p.tab===i));b.append(icon('igp-tab-icon',svg));row.append(b);
 });host.append(row);
}
function gallery(host,p){
 const grid=el('div','igp-grid');
 const ratios={'5:7':'5 / 7','3:4':'3 / 4','4:5':'4 / 5','1:1':'1 / 1'};
 grid.style.setProperty('--igp-grid-ratio',ratios[p.gridRatio]||'5 / 7');
 const rows=p.gridRows==='auto'?Math.ceil(p.grid.length/3):Math.max(1,Math.min(12,Number(p.gridRows)||1));
 const count=Math.max(3,rows*3);
 for(let i=0;i<count;i++){
  const item=p.grid[i];
  const cell=button('igp-grid-cell'+(item?' has-image':' empty'),'profile-grid',item?'编辑照片 '+(i+1):'添加照片',i);
  if(item){
   cell.append(image(item.src));
   if(item.corner==='album'||item.corner==='pin')cell.append(icon('igp-corner '+item.corner,art[item.corner]));
  }
  grid.append(cell);
 }
 if(!p.grid.length&&p.gridRows==='auto')grid.classList.add('igp-grid-blank');
 host.append(grid);
}
export function renderProfile(page,d){
 const p=d.profile;
 const host=el('div','igp-profile');
 if(p.showNavigation)navigation(host,p);
 account(host,p);biography(host,p);
 if(p.showActions)actions(host,p);
 if(p.showHighlights&&p.highlights.length)highlights(host,p);
 if(p.showTabs)tabs(host,p);
 if(p.showGrid)gallery(host,p);
 page.append(host);
}
