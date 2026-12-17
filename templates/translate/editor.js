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
   resultText:d.sourceText
  });
  api.toast('已交换语言与文字');
 }));
}
export function textPanel(side){
 return (root,api)=>{
  const source=side==='source';
  const key=source?'sourceText':'resultText';
  const language=source?'fromLanguage':'toLanguage';
  root.className='tr-editor';
  renderFields(root,[
   {type:'text',key:language,label:source?'原文语言':'译文语言'},
   {type:'textarea',key,label:source?'原文内容':'译文内容'}
  ],api.read(),api.change,api.open);
  const input=root.querySelector('textarea');
  if(input){
   input.placeholder=source?'输入原文……':'输入译文……';
   input.setAttribute('aria-label',source?'原文内容':'译文内容');
  }
  root.append(button(source?'切换到译文':'切换到原文',()=>api.open(source?'result':'source')));
 };
}
