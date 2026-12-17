import {capture} from './capture.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function button(label,fn,cls=''){
 const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;
}
function browserName(){
 const ua=navigator.userAgent;
 if(/CriOS/.test(ua))return 'Chrome iOS';
 if(/iPhone|iPad|iPod/.test(ua))return 'iOS WebKit';
 if(/Chrome/.test(ua))return 'Chrome';
 if(/Safari/.test(ua))return 'Safari';
 return '其他浏览器';
}
async function copyText(text){
 try{await navigator.clipboard.writeText(text);return true;}catch{}
 const area=document.createElement('textarea');area.value=text;
 area.style.cssText='position:fixed;left:-9999px;top:0;font-size:16px;';document.body.append(area);area.select();
 let ok=false;try{ok=document.execCommand('copy');}catch{}
 area.remove();return ok;
}
export function openExport({paper,template,data,toast}){
 if(document.getElementById('lab-export-dialog'))return;
 if(!document.getElementById('lab-export-css')){
  const css=el('link');css.id='lab-export-css';css.rel='stylesheet';css.href=new URL('./export.css',import.meta.url).href;document.head.append(css);
 }
 const dialog=el('dialog','re-dialog');dialog.id='lab-export-dialog';
 const box=el('div','re-box');
 const header=el('div','re-head');
 const title=el('strong','','高清导出');
 const tag=el('span','re-lab','LAB');
 const close=button('×',dispose,'re-close');close.setAttribute('aria-label','关闭导出');
 header.append(close,title,tag);
 const body=el('div','re-body');
 const label=el('div','re-label','导出范围');
 const modes=el('div','re-modes');
 let full=false,busy=false,url='',result=null,closed=false,controller=null,multiplier=3;
 const logs=[];
 const current=button('当前画面',()=>choose(false));
 const long=button('完整长图',()=>choose(true));
 modes.append(current,long);
 const description=el('p','re-desc');
 const qualityLabel=el('div','re-label re-quality-label','清晰度');
 const quality=el('div','re-quality');
 quality.setAttribute('role','group');quality.setAttribute('aria-label','图片清晰度');
 const qualityButtons=[];
 const info=el('div','re-info');
 const resolution=el('strong');
 info.append(el('span','','输出尺寸'),resolution);
 const note=el('p','re-note','PNG 无损格式 · 本机生成，不上传作品。较长的作品建议使用较低倍率。');
 function updateResolution(){
  const page=paper.firstElementChild;
  const fixed=!!page?.querySelector('[data-page-scroll]');
  const w=template.width*multiplier;
  const h=page?Math.ceil(page.offsetHeight)*multiplier:0;
  resolution.textContent=full&&fixed?w+' px 宽 · 自动长图':w+' × '+h+' px';
  for(const item of qualityButtons)item.button.setAttribute('aria-pressed',String(item.value===multiplier));
 }
 function changeQuality(value){
  if(busy||value===multiplier)return;
  multiplier=value;clearResult();status.textContent='';details.hidden=true;
  generate.textContent='生成高清图片';updateResolution();
 }
 for(const [value,label] of [[1,'原生'],[2,'高清'],[3,'超清']]){
  const b=button('',()=>changeQuality(value));
  const strong=el('strong','',value+'×');
  const small=el('span','',label);b.append(strong,small);
  b.setAttribute('aria-label',value+'倍'+label);
  qualityButtons.push({button:b,value});quality.append(b);
 }
 const generate=button('生成高清图片',run,'re-primary');
 const status=el('div','re-status');status.setAttribute('role','status');
 const preview=el('div','re-preview');preview.hidden=true;
 const image=el('img');image.alt='导出图片预览';
 const size=el('p','re-desc');
 const actions=el('div','re-actions');
 const save=button('下载 PNG',()=>{
  if(!url)return;
  const a=el('a');a.href=url;a.download='Rabbit-'+template.id+'-'+Date.now()+'.png';document.body.append(a);a.click();a.remove();
 });
 const share=button('系统分享',async()=>{
  if(!result)return;
  try{
   const file=new File([result.blob],'Rabbit-'+template.id+'.png',{type:'image/png'});
   if(!navigator.share||(navigator.canShare&&!navigator.canShare({files:[file]}))){status.textContent='当前浏览器不支持文件分享，请长按图片保存';return;}
   await navigator.share({files:[file]});
  }catch(error){if(error.name!=='AbortError')status.textContent='分享未完成，请长按图片保存';}
 });
 actions.append(save,share);preview.append(image,size,actions,el('p','re-desc','也可以长按上方图片保存到相册。'));
 const details=el('details','re-report');details.hidden=true;
 const summary=el('summary','','导出检测报告');const report=el('pre');
 const copy=button('复制检测报告',async()=>{
  const ok=await copyText(logs.join('\n'));
  if(ok){copy.textContent='已复制';setTimeout(()=>{copy.textContent='复制检测报告';},1400);}
  else status.textContent='请长按报告文字复制';
 },'re-copy');
 details.append(summary,report,copy);
 body.append(label,modes,description,qualityLabel,quality,info,note,generate,status,preview,details);
 box.append(header,body);dialog.append(box);document.body.append(dialog);
 function clearResult(){
  if(url)URL.revokeObjectURL(url);url='';result=null;image.removeAttribute('src');preview.hidden=true;
 }
 function choose(value){
  if(busy)return;
  if(value!==full){clearResult();status.textContent='';details.hidden=true;}
  full=value;
  current.setAttribute('aria-pressed',String(!full));long.setAttribute('aria-pressed',String(full));
  updateResolution();generate.textContent='生成高清图片';
  description.textContent=full?'展开全部正文、图片和评论，生成完整长图。':'保留当前画布高度及内部滚动位置，不包含工作室界面。';
 }
 function log(text){logs.push(String(text));report.textContent=logs.join('\n');}
 function dispose(){
  if(closed)return;closed=true;controller?.abort();clearResult();
  if(dialog.open)dialog.close();dialog.remove();
 }
 async function run(){
  if(busy||closed)return;
  busy=true;clearResult();logs.length=0;report.textContent='';details.hidden=false;details.open=false;
  generate.disabled=true;current.disabled=true;long.disabled=true;
  for(const item of qualityButtons)item.button.disabled=true;
  controller=new AbortController();
  log('Rabbit Studio · 本地导出检测');log('浏览器：'+browserName());log('屏幕：'+window.innerWidth+' × '+window.innerHeight);log('像素倍率：'+window.devicePixelRatio);
  const progress=text=>{if(!closed)status.textContent=text;};
  try{
   const output=await capture({paper,template,data,full,log,progress,signal:controller.signal,multiplier});
   if(closed)return;
   result=output;url=URL.createObjectURL(output.blob);image.src=url;preview.hidden=false;
   size.textContent=output.width+' × '+output.height+' px · '+(output.blob.size/1048576).toFixed(2)+' MB';
   progress('图片已生成，请检查排版及素材是否正确。');
   generate.textContent='重新生成';
  }catch(error){
   if(closed)return;
   log('× 导出失败：'+(error.message||'未知错误'));progress(error.message||'生成失败');details.open=true;generate.textContent='重新尝试';
  }finally{
   busy=false;generate.disabled=false;current.disabled=false;long.disabled=false;
   for(const item of qualityButtons)item.button.disabled=false;
  }
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();dispose();});
 dialog.addEventListener('click',e=>{if(e.target===dialog)dispose();});
 choose(false);
 try{dialog.showModal();}catch{dispose();toast('当前浏览器不支持导出窗口');}
}
