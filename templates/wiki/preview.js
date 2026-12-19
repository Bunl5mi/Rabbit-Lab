import {ensureFont,closestWeight} from '../../studio/core/fonts.js';
import {applyPageHeight} from '../../studio/ui/page.js';
import {fillRichBody} from '../../studio/ui/rich-editor.js';

function el(tag,cls,text){
  const node=document.createElement(tag);
  node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}

function createTopbar(data){
  const top=el('header','wiki-preview-topbar');
  const image=document.createElement('img');
  image.src=data.language==='en'
    ? 'https://s3.bmp.ovh/2026/09/28/ATrZbEMM.jpg'
    : 'https://s3.bmp.ovh/2026/09/27/PSyAHdkk.jpg';
  image.alt='Wikipedia';
  const search=el('span','wiki-preview-search-placeholder',data.searchText||(data.language==='en'?'Search Wikipedia':'搜索维基百科'));
  const button=el('span','wiki-preview-search-button',data.language==='en'?'Search':'搜索');
  top.append(image,search,button);
  return top;
}

function createNotes(data){
  const value=String(data.notes||'').trim();
  if(!value)return null;
  const section=el('section','wiki-preview-sources');
  const title=el('h2','wiki-preview-sources-title',data.interfaceLanguage==='en'?'References':'参考文献');
  section.append(title);
  value.split(/\n+/).filter(Boolean).forEach(line=>{
    const row=el('div','wiki-preview-source-row');
    const split=line.match(/^(［[^］]+］|\[[^\]]+\]|[^：:]+)[：:]\s*(.*)$/);
    if(split){
      row.append(el('strong','wiki-preview-source-label',split[1]),el('div','wiki-preview-source-content',split[2]));
    }else{
      row.append(el('div','wiki-preview-source-content',line));
    }
    section.append(row);
  });
  return section;
}

export function render(root,data){
  const page=el('article','wiki-preview-page');
  page.style.fontFamily=ensureFont(data.font);
  const top=createTopbar(data);
  const article=el('main','wiki-preview-article');
  const title=String(data.title||'').trim();
  const subtitle=String(data.subtitle||'').trim();
  if(title||subtitle){
    const header=el('header','wiki-preview-header');
    if(title)header.append(el('h1','wiki-preview-title',title));
    if(subtitle)header.append(el('div','wiki-preview-subtitle',subtitle));
    article.append(header);
  }
  const disambiguation=String(data.disambiguation||'').trim();
  if(disambiguation){
    const note=el('div','wiki-preview-disambiguation');
    note.textContent=disambiguation;
    article.append(note);
  }
  const body=el('div','wiki-preview-content');
  body.style.fontSize=String(data.size||12)+'px';
  body.style.fontWeight=String(closestWeight(data.font,data.weight));
  body.style.lineHeight=String(data.line||1.65);
  body.style.letterSpacing=String(data.tracking||0)+'px';
  body.style.setProperty('--wiki-paragraph-gap',String(data.gap||.55)+'em');
  fillRichBody(body,{body:data.body||'',bodyHtml:data.bodyHtml||''});
  body.dataset.edit='body';
  body.dataset.richKey='body';
  body.setAttribute('role','textbox');
  body.setAttribute('aria-label','维基正文');
  article.append(body);
  const notes=createNotes(data);
  if(notes)article.append(notes);
  const footerText=String(data.footer||'').trim();
  if(footerText)article.append(el('footer','wiki-preview-footer',footerText));
  page.append(top,article);
  applyPageHeight(page,article,data);
  root.replaceChildren(page);
}
