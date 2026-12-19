import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {el,paintCover} from './common.js';
import {fillWiki,fillSmall,summary} from './rich.js';
import {revisionText,clamp} from './model.js';
function edit(node,panel,field='',label='编辑'){
 node.dataset.edit=panel;if(field)node.dataset.field=field;node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',label);
 node.onkeydown=e=>{if(e.target===node&&(e.key==='Enter'||e.key===' ')){e.preventDefault();node.click();}};return node;
}
function image(src,cls='',alt=''){const img=el('img',cls);img.src=src;img.alt=alt;img.draggable=false;return img;}
function pencil(){const p=el('span','wk-pencil');p.setAttribute('aria-hidden','true');p.innerHTML=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor'><path d='M3 17.2V21h3.8L18 9.8 14.2 6 3 17.2ZM21 6.8a1 1 0 0 0 0-1.5L18.7 3a1 1 0 0 0-1.5 0l-1.9 1.9 3.8 3.8L21 6.8Z'/></svg>`;return p;}
function topbar(d){
 const top=edit(el('header','wiki-preview-topbar'),'top','language','编辑顶栏');const english=d.language==='en';
 const img=image(english?'https://s3.bmp.ovh/2026/09/28/ATrZbEMM.jpg':'https://s3.bmp.ovh/2026/09/27/PSyAHdkk.jpg','','Wikipedia');
 const search=edit(el('span','wiki-preview-search-placeholder',d.searchText||(english?'Search Wikipedia':'搜索维基百科')),'top','searchText','编辑搜索文字');
 top.append(img,search,el('span','wiki-preview-search-button',english?'Search':'搜索'));return top;
}
function richBody(item,d,key){
 const node=el('div','wiki-preview-content'+(key==='body'?' wk-lead':' wiki-preview-paragraph'));
 node.dataset.edit='body';node.dataset.richKey=key;node.dataset.field=key;node.tabIndex=0;node.setAttribute('role','textbox');node.setAttribute('aria-multiline','true');node.setAttribute('aria-label',key==='body'?'开篇正文':'普通正文');
 node.style.fontSize=d.size+'px';node.style.fontWeight=String(closestWeight(d.font,d.weight));node.style.lineHeight=String(d.line);node.style.letterSpacing=d.tracking+'px';node.style.textAlign=d.align;node.style.setProperty('--wiki-paragraph-gap',d.gap+'em');
 fillWiki(node,item,d);return node;
}
function factsBlock(b,d){
 const items=b.items.filter(x=>x.type==='subtitle'?String(x.text||'').trim():String(x.key||'').trim()||summary(x.value));
 if(!b.title&&!b.summary&&!b.image&&!items.length)return null;
 const section=el('section','wiki-preview-facts');const button=el('button','wiki-preview-facts-button');button.type='button';
 const label=edit(el('span','wk-facts-label',b.title||(d.interfaceLanguage==='en'?'Quick facts':'事实速览')),'blocks',b.id,'编辑事实速览');
 if(b.summary)label.append(el('small','wiki-preview-facts-summary',' · '+b.summary));
 const arrow=el('span','wk-arrow','⌄');arrow.setAttribute('aria-hidden','true');button.append(label,arrow);
 const body=edit(el('div','wiki-preview-facts-body'),'blocks',b.id,'编辑事实资料');
 if(b.image){const figure=el('figure','wk-facts-figure ratio-'+b.imageRatio);const img=image(b.image,'',b.imageAlt);figure.append(img);if(summary(b.imageCaption))figure.append(fillSmall(el('figcaption'),b.imageCaption));body.append(figure);}
 items.forEach(item=>{
  if(item.type==='subtitle'){body.append(edit(el('div','wk-facts-subtitle',item.text),'blocks',item.id,'编辑分组小标题'));return;}
  const row=edit(el('div','wiki-preview-facts-row'),'blocks',item.id,'编辑事实资料');row.append(el('strong','wiki-preview-facts-key',item.key||''),fillSmall(el('div','wiki-preview-facts-value'),item.value));body.append(row);
 });
 function toggle(open){section.classList.toggle('open',open);button.setAttribute('aria-expanded',String(open));}
 toggle(!!b.open);arrow.hidden=!body.childElementCount;
 button.onclick=e=>{
  const immersive=!!section.closest('#studio.immersive');
  if(!immersive&&e.target.closest('[data-edit]'))return;
  if(!body.childElementCount)return;e.stopPropagation();toggle(!section.classList.contains('open'));
 };
 section.append(button,body);return section;
}
function renderBlock(b,d){
 if(b.type==='paragraph')return richBody(b,d,b.id);
 if(b.type==='section'||b.type==='subsection'){
  if(!b.text.trim())return null;const big=b.type==='section';const title=el(big?'h2':'h3',big?'wiki-preview-section-title':'wiki-preview-subsection-title',b.text);
  if(big&&d.showPencil)title.append(pencil());return edit(title,'blocks',b.id,'编辑章节标题');
 }
 if(b.type==='image'&&b.src){
  const figure=edit(el('figure','wiki-preview-figure'),'blocks',b.id,'编辑图片与说明');const img=image(b.src,'',b.alt);img.style.width=clamp(b.width,10,100,100)+'%';figure.append(img);
  if(summary(b.caption))figure.append(fillSmall(el('figcaption'),b.caption));return figure;
 }
 if(b.type==='notice'&&(summary(b.text)||b.icon||b.date)){
  const notice=edit(el('div','wiki-preview-notice'),'blocks',b.id,'编辑维护提示');notice.style.setProperty('--notice-color',b.color);notice.style.setProperty('--notice-bg',b.background);
  if(b.icon)notice.append(image(b.icon,'wiki-preview-notice-icon','维护提示图标'));
  const text=fillSmall(el('div','wiki-preview-notice-body'),b.text);if(b.date)text.append(el('small','wiki-preview-notice-date','（'+b.date+'）'));notice.append(text);return notice;
 }
 if(b.type==='facts')return factsBlock(b,d);
 if(b.type==='relations'){
  const people=b.items.filter(x=>x.name||x.relation||x.image);if(!people.length)return null;
  const section=el('section','wiki-preview-relations');section.append(edit(el('h2','wiki-preview-relations-title',b.title||(d.interfaceLanguage==='en'?'Relationships':'人物关系')),'blocks',b.id,'编辑人物关系'));
  const track=el('div','wiki-preview-relations-track');people.forEach(person=>{
   const item=edit(el('div','wiki-preview-relation-person'),'blocks',person.id,'编辑人物 '+(person.name||''));
   if(person.image)item.append(image(person.image,'',person.name||''));else item.append(el('div','wk-avatar-empty',d.interfaceLanguage==='en'?'No photo':'无头像'));
   item.append(el('strong','wiki-preview-relation-name',person.name||(d.interfaceLanguage==='en'?'Unnamed':'未命名')));
   if(person.relation)item.append(el('small','wiki-preview-relation-text',person.relation));track.append(item);
  });section.append(track);return section;
 }
 return null;
}
function renderSources(d){
 const sources=d.sources.filter(x=>x.label||summary(x.content));if(!sources.length)return null;
 const english=d.interfaceLanguage==='en';const section=el('section','wiki-preview-sources');const title=edit(el('h2','wiki-preview-sources-title',english?'References':'参考文献'),'sources','','管理注释与引用');if(d.showPencil)title.append(pencil());section.append(title);
 for(const type of ['note','reference']){
  const group=sources.filter(x=>x.type===type);if(!group.length)continue;
  const button=el('button','wk-source-toggle',type==='note'?(english?'Notes':'注释'):(english?'Citations':'引用'));button.type='button';button.setAttribute('aria-expanded','true');const list=el('div','wk-source-list');
  for(const source of group){const row=edit(el('div','wiki-preview-source-row'),'sources',source.id,'编辑注释或引用');row.append(el('strong','wiki-preview-source-label',source.label),fillSmall(el('div','wiki-preview-source-content'),source.content));list.append(row);}
  button.onclick=e=>{e.stopPropagation();list.hidden=!list.hidden;button.setAttribute('aria-expanded',String(!list.hidden));};section.append(button,list);
 }
 return section;
}
function footer(d){
 const english=d.interfaceLanguage==='en';const foot=edit(el('footer','wiki-preview-footer'),'footer','','编辑页脚');
 const revision=el('div','wk-revision',revisionText(d));foot.append(revision);if(d.footer)foot.append(el('div','wk-footer-extra',d.footer));
 const links=el('div','wk-footer-links');
 for(const [key,label] of [['privacyText',english?'Privacy policy':'隐私政策'],['aboutText',english?'About Wikipedia':'关于维基百科'],['disclaimerText',english?'Disclaimers':'免责声明']])links.append(edit(el('span','',d[key]||label),'footer',key,'编辑页脚文字'));
 foot.append(links);return foot;
}
export function render(root,d){
 const page=el('article','wiki-preview-page');page.lang=d.language==='en'?'en':'zh-CN';page.style.fontFamily=ensureFont(d.font);
 const scroll=el('div','wk-scroll');scroll.append(topbar(d));
 if(d.cover){const box=edit(el('div','wk-cover'),'cover','','编辑头图');const img=image(d.cover,'',d.title);paintCover(img,d.coverCrop);box.append(img);scroll.append(box);}
 const article=el('main','wiki-preview-article');const header=el('header','wiki-preview-header');
 const title=edit(el('h1','wiki-preview-title',d.title),'basic','title','编辑词条标题');if(!d.title)title.classList.add('wk-empty-title');header.append(title);
 if(d.subtitle)header.append(edit(el('div','wiki-preview-subtitle',d.subtitle),'basic','subtitle','编辑引言'));
 if(!d.title&&!d.subtitle)header.classList.add('wk-empty-header');article.append(header);
 if(summary(d.disambiguation))article.append(edit(fillSmall(el('div','wiki-preview-disambiguation'),d.disambiguation),'basic','disambiguation','编辑顶注'));
 const lead=richBody(d,d,'body');
 if(d.showPencil&&(d.body.trim()||summary(d.bodyHtml))){const p=pencil();p.classList.add('wk-lead-pencil');article.append(p);}
 article.append(lead);
 for(const block of d.blocks){const node=renderBlock(block,d);if(node){node.dataset.previewBlockId=block.id;article.append(node);}}
 const sources=renderSources(d);if(sources)article.append(sources);scroll.append(article);
 if(d.showFooter)scroll.append(footer(d));page.append(scroll);applyPageHeight(page,scroll,d);root.replaceChildren(page);
}
export function tick(root,d){if(!d.revisionSync||!d.showFooter)return;const n=root.querySelector('.wk-revision');const value=revisionText(d);if(n&&n.textContent!==value)n.textContent=value;}
export function prepareExport(page,{full}){
 for(const node of page.querySelectorAll('.wiki-preview-content.empty,.wk-empty-title'))node.remove();
 for(const node of page.querySelectorAll('.wk-empty-header'))node.remove();
 for(const node of page.querySelectorAll('[data-edit]')){node.removeAttribute('role');node.removeAttribute('data-edit');node.removeAttribute('data-field');}
 if(full){for(const track of page.querySelectorAll('.wiki-preview-relations-track'))track.classList.add('wk-export-wrap');}
}
