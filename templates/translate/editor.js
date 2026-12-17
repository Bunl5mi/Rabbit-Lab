import {renderFields} from '../../studio/ui/fields.js';
import {translateAssets,assetNames,resolveAsset,storeAsset,restoreAsset} from './assets.js';
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,fn){const b=el('button','action-row',text);b.type='button';b.onclick=fn;return b;}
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
  api.patch({fromLanguage:d.toLanguage.trim()||'Russian',toLanguage:d.fromLanguage.trim()||'Chinese (Mandarin, Simplified)',sourceText:d.resultText,resultText:d.sourceText});
  api.toast('已交换语言与文字');
 }));
}
export function textPanel(side){
 return (root,api)=>{
  const source=side==='source';const key=source?'sourceText':'resultText';
  const language=source?'fromLanguage':'toLanguage';
  root.className='tr-editor';
  renderFields(root,[{type:'text',key:language,label:source?'原文语言':'译文语言'},{type:'textarea',key,label:source?'原文内容':'译文内容'}],api.read(),api.change,api.open);
  const input=root.querySelector('textarea');input.placeholder=source?'输入原文……':'输入译文……';
  const other=button(source?'切换到译文':'切换到原文',()=>api.open(source?'result':'source'));
  root.append(other);
 };
}
export function renderAssets(root,api){
 root.className='tr-assets-editor';
 root.append(el('p','hint','网页默认使用旧版原图。导出遇到跨域限制时，可打开对应原图并下载，再导入原始 PNG。每种配色单独保存。'));
 for(const [key,label] of Object.entries(assetNames)){
  const section=el('section','tr-asset-card');const line=el('div','tr-asset-line');
  const state=el('span','tr-asset-state','正在检查');line.append(el('strong','',label),state);
  const preview=el('div','tr-asset-sample'+(key.toLowerCase().includes('dark')?' dark':''));
  const img=el('img');img.alt='底部原版素材';preview.append(img);
  const controls=el('div','tr-asset-controls');
  const link=el('a','','打开原图');link.href=translateAssets[key];link.target='_blank';link.rel='noopener noreferrer';
  const picker=el('input');picker.type='file';picker.accept='image/png';picker.hidden=true;
  const upload=button('导入 PNG',()=>{picker.value='';picker.click();});
  const reset=button('恢复原图',async()=>{
   if(!window.confirm('移除当前配色的本地素材副本，恢复图床原图吗？'))return;
   try{await restoreAsset(key);if(api.current()){api.patch({assetRevision:(Number(api.read().assetRevision)||0)+1});api.toast('已恢复原图');}}catch{api.toast('恢复失败，请稍后重试');}
  });
  picker.onchange=async()=>{
   const file=picker.files?.[0];if(!file)return;
   upload.disabled=true;
   try{
    const saved=await storeAsset(key,file);
    if(api.current()){
     api.patch({assetRevision:(Number(api.read().assetRevision)||0)+1});
     api.toast(saved?'素材已保存在本机':'当前浏览器仅支持本次临时使用');
    }
   }catch(error){api.toast(error.message||'导入失败');}
   finally{upload.disabled=false;}
  };
  controls.append(link,upload,reset,picker);section.append(line,preview,controls);root.append(section);
  resolveAsset(key).then(value=>{
   if(!api.current())return;
   const local=value.startsWith('data:');state.textContent=local?'本地副本':'旧版图床';reset.hidden=!local;img.src=value;
  });
 }
}
