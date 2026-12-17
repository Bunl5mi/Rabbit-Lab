import {renderFields} from '../../studio/ui/fields.js';

function el(tag,cls,text){
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(text!==undefined)n.textContent=text;
 return n;
}
function button(text,fn){
 const b=el('button','action-row',text);
 b.type='button';b.onclick=fn;return b;
}
export function renderContent(root,api){
 const list=el('div');root.append(list);
 renderFields(list,[
  {type:'link',label:'页面标题',to:'title'},
  {type:'link',label:'语言名称',to:'languages'},
  {type:'link',label:'原文',to:'source'},
  {type:'link',label:'译文',to:'result'}
 ],api.read(),api.change,api.open);
 root.append(button('交换原文与译文',()=>{
  if(!api.current())return;
  const d=api.read();
  api.patch({
   fromLanguage:d.toLanguage.trim()||'Russian',
   toLanguage:d.fromLanguage.trim()||'Chinese (Mandarin, Simplified)',
   sourceText:d.resultText,
   sourceHtml:d.resultHtml||'',
   resultText:d.sourceText,
   resultHtml:d.sourceHtml||''
  });
  api.toast('已交换语言与文字');
 }));
}
