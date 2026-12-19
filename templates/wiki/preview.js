import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';

function el(tag,cls,text){const node=document.createElement(tag);node.className=cls;if(text!==undefined)node.textContent=text;return node;}
function safeHtml(value){const box=document.createElement('div');box.textContent=String(value||'');return box.innerHTML;}
function richHtml(value){return String(value||'').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/ on[a-z]+="[^"]*"/gi,'');}
function topbar(data){
  const top=el('header','wiki-preview-topbar');
  const image=document.createElement('img');
  image.src=data.language==='en'?'https://s3.bmp.ovh/2026/09/28/ATrZbEMM.jpg':'https://s3.bmp.ovh/2026/09/27/PSyAHdkk.jpg';
  image.alt='Wikipedia';
  top.append(image,el('span','wiki-preview-search-placeholder',data.searchText||(data.language==='en'?'Search Wikipedia':'搜索维基百科')),el('span','wiki-preview-search-button',data.language==='en'?'Search':'搜索'));
  return top;
}
function renderBlock(block,data){
  if(block.type==='paragraph'){
    const node=el('div','wiki-preview-paragraph');node.innerHTML=richHtml(block.html||'');return node;
  }
  if(block.type==='section')return el('h2','wiki-preview-section-title',block.text||'');
  if(block.type==='subsection')return el('h3','wiki-preview-subsection-title',block.text||'');
  if(block.type==='image'&&block.src){
    const figure=el('figure','wiki-preview-figure');const image=document.createElement('img');image.src=block.src;image.alt=block.alt||'';image.style.width=Math.max(10,Math.min(100,Number(block.width)||100))+'%';figure.append(image);
    if(block.caption)figure.append(el('figcaption','',block.caption));
    return figure;
  }
  if(block.type==='notice'&&block.text){
    const notice=el('div','wiki-preview-notice');
    notice.style.setProperty('--notice-color',block.color||'#959392');
    notice.style.setProperty('--notice-bg',block.background||'#fafaf9');

    if(block.icon){
      const icon=document.createElement('img');
      icon.className='wiki-preview-notice-icon';
      icon.src=block.icon;
      icon.alt='';
      icon.onerror=()=>icon.remove();
      notice.append(icon);
    }

    const body=el('span','wiki-preview-notice-body',block.text);
    if(block.date)body.append(el('small','wiki-preview-notice-date','（'+block.date+'）'));
    notice.append(body);
    return notice;
  }
  if(block.type==='facts'){
    if(!block.title&&!block.summary&&!block.items?.length)return null;
    const section=el('section','wiki-preview-facts');const button=el('button','wiki-preview-facts-button',block.title|| (data.interfaceLanguage==='en'?'Quick facts':'事实速览'));
    button.type='button';const body=el('div','wiki-preview-facts-body');
    (block.items||[]).forEach(item=>{if(!item.key&&!item.value)return;const row=el('div','wiki-preview-facts-row');row.append(el('strong','wiki-preview-facts-key',item.key||''),el('span','wiki-preview-facts-value',item.value||''));body.append(row);});
    if(block.summary)button.append(el('small','wiki-preview-facts-summary',' · '+block.summary));
    if(block.open)section.classList.add('open');button.onclick=()=>{section.classList.toggle('open');};section.append(button,body);return section;
  }
  if(block.type==='relations'){
    if(!block.items?.length)return null;
    const section=el('section','wiki-preview-relations');section.append(el('h2','wiki-preview-relations-title',block.title||'人物关系'));const track=el('div','wiki-preview-relations-track');
    block.items.forEach(person=>{if(!person.name&&!person.relation&&!person.image)return;const item=el('div','wiki-preview-relation-person');if(person.image){const image=document.createElement('img');image.src=person.image;image.alt=person.name||'';item.append(image);}item.append(el('strong','wiki-preview-relation-name',person.name||'未命名'));if(person.relation)item.append(el('small','wiki-preview-relation-text',person.relation));track.append(item);});section.append(track);return section;
  }
  return null;
}
function renderSources(data){
  const sources=(data.sources||[]).filter(item=>item.label||item.content);if(!sources.length)return null;
  const section=el('section','wiki-preview-sources');section.append(el('h2','wiki-preview-sources-title',data.interfaceLanguage==='en'?'References':'参考文献'));
  sources.forEach(item=>{const row=el('div','wiki-preview-source-row');row.append(el('strong','wiki-preview-source-label',item.label||''),el('div','wiki-preview-source-content',item.content||''));section.append(row);});return section;
}
export function render(root,data){
  const page=el('article','wiki-preview-page');page.style.fontFamily=ensureFont(data.font);page.append(topbar(data));
  const article=el('main','wiki-preview-article');
  if(data.cover){const image=document.createElement('img');image.className='wiki-preview-cover';image.src=data.cover;image.alt=data.title||'';article.append(image);}
  if(data.title||data.subtitle){const header=el('header','wiki-preview-header');if(data.title)header.append(el('h1','wiki-preview-title',data.title));if(data.subtitle)header.append(el('div','wiki-preview-subtitle',data.subtitle));article.append(header);}
  if(data.disambiguation){const note=el('div','wiki-preview-disambiguation');note.innerHTML=richHtml(data.disambiguation);article.append(note);}
  const body=el('div','wiki-preview-content');body.style.fontSize=String(data.size||12)+'px';body.style.fontWeight=String(closestWeight(data.font,data.weight));body.style.lineHeight=String(data.line||1.65);body.style.letterSpacing=String(data.tracking||0)+'px';body.style.setProperty('--wiki-paragraph-gap',String(data.gap||.55)+'em');fillRichBody(body,{body:data.body||'',bodyHtml:data.bodyHtml||''});body.dataset.edit='body';body.dataset.richKey='body';body.setAttribute('role','textbox');body.setAttribute('aria-label','维基正文');article.append(body);
  (data.blocks||[]).forEach(block=>{const node=renderBlock(block,data);if(node)article.append(node);});
  const sources=renderSources(data);if(sources)article.append(sources);
  if(data.footer||data.privacyText||data.aboutText||data.disclaimerText){const footer=el('footer','wiki-preview-footer');const lines=[data.footer,data.privacyText||'隐私政策',data.aboutText||'关于维基百科',data.disclaimerText||'免责声明'].filter(Boolean);footer.textContent=lines.join('\n');article.append(footer);}
  page.append(article);applyPageHeight(page,article,data);root.replaceChildren(page);
}
