import {capture} from './capture.js?v=1316';
import {createImageViewer} from './viewer.js';
import {icon} from '../icons.js';

function readPreference(key){
 try{
  const item=JSON.parse(localStorage.getItem(key)||'null');
  return {full:item?.full===true,multiplier:[1,2,3].includes(item?.multiplier)?item.multiplier:3};
 }catch{return {full:false,multiplier:3};}
}
function savePreference(key,full,multiplier){
 try{localStorage.setItem(key,JSON.stringify({full,multiplier}));}catch{}
}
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
export function openExport({paper,template,data,toast,onClose,appVersion}){
 if(document.getElementById('lab-export-dialog'))return;
 const css=document.getElementById('lab-export-css');
 if(!css?.sheet){
  toast('导出界面样式尚未就绪，请稍后重试');
  if(typeof onClose==='function')onClose();
  return;
 }
 const dialog=el('dialog','re-dialog');dialog.id='lab-export-dialog';
 const box=el('div','re-box');
 const header=el('div','re-head');
 const title=el('strong','','导出图片');

 title.id='rabbit-export-title';title.tabIndex=-1;
 title.setAttribute('autofocus','');title.setAttribute('role','heading');title.setAttribute('aria-level','2');
 dialog.setAttribute('aria-labelledby',title.id);
 const ornament=el('div','re-ornament');ornament.setAttribute('aria-hidden','true');
 const ornamentDot=el('span');ornament.append(ornamentDot);
 const tag=el('span','re-head-space');tag.setAttribute('aria-hidden','true');
 const close=button('',dispose,'re-close');close.setAttribute('aria-label','关闭导出');close.innerHTML=icon('close');
 header.append(close,title,tag);
 const body=el('div','re-body');
 const label=el('div','re-label','导出范围');
 const modes=el('div','re-modes');
 modes.setAttribute('role','group');modes.setAttribute('aria-label','导出范围');
 const preferenceKey='rabbit_lab_export_preferences_v1_'+template.id;
 const preference=readPreference(preferenceKey);
 let full=preference.full,busy=false,url='',result=null,closed=false,controller=null,multiplier=preference.multiplier,viewing=false;
 const logs=[];
 const current=button('当前画面',()=>choose(false));
 const long=button('完整长图',()=>choose(true));
 modes.append(current,long);
 const description=el('p','re-desc');
 const qualityLabel=el('div','re-label re-quality-label','清晰度');
 const quality=el('div','re-quality');
 quality.setAttribute('role','group');quality.setAttribute('aria-label','图片清晰度');
 const qualityButtons=[];
 const edgeAvailable=template.id==='kindle'&&paper.firstElementChild?.matches('.kd-device.page-fixed-height');
 const advanced=el('details','re-advanced');
 const advancedTitle=el('summary','','高级设置');
 const advancedBody=el('div','re-advanced-body');
 function advancedOption(title,description){
  const row=el('label','re-advanced-row');
  const box=el('input','switch');box.type='checkbox';box.checked=false;
  const text=el('div','re-advanced-text');text.append(el('strong','',title),el('small','',description));
  row.append(text,box);return {row,box};
 }
 const surfaceOption=advancedOption('原版屏幕整体渲染','尝试整体绘制屏幕底色与边缘，失败时自动使用兼容方案。');
 const edgeOption=advancedOption('屏幕光影检测','额外检查屏幕边缘与阴影，生成时间会更长。');
 const surfaceBox=surfaceOption.box,edgeBox=edgeOption.box;
 const surfaceRow=surfaceOption.row,edgeRow=edgeOption.row;
 advancedBody.append(surfaceRow,edgeRow);advanced.append(advancedTitle,advancedBody);
 const info=el('div','re-info');
 const resolution=el('strong');
 info.setAttribute('aria-label','预计输出尺寸');info.setAttribute('aria-live','polite');
 info.append(resolution,el('span','re-format','PNG'));
 function updateResolution(){
  const available=!!edgeAvailable&&!full&&multiplier===3;
  advanced.hidden=!available;
  edgeRow.hidden=!available;surfaceRow.hidden=!available;
  if(!available){advanced.open=false;edgeBox.checked=false;surfaceBox.checked=false;}
  const page=paper.firstElementChild;
  const fixed=!!page?.querySelector('[data-page-scroll]');
  const w=template.width*multiplier;
  let logicalHeight=page?Math.ceil(page.offsetHeight):0;
  if(page&&template.id==='wiki'&&!fixed){
   const measure=document.createElement('div');measure.className='lab-export-root';
   measure.setAttribute('aria-hidden','true');measure.inert=true;
   measure.style.cssText='position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;width:'+template.width+'px;height:auto;';
   const clone=page.cloneNode(true);
   clone.querySelectorAll('[contenteditable]').forEach(n=>n.removeAttribute('contenteditable'));
   clone.querySelectorAll('.rich-size-guard,.selected').forEach(n=>n.classList.remove('rich-size-guard','selected'));
   clone.querySelectorAll('.wiki-preview-content.empty,.wk-empty-title,.wk-empty-header').forEach(n=>n.remove());
   if(full)clone.querySelectorAll('.wiki-preview-relations-track').forEach(n=>n.classList.add('wk-export-wrap'));
   const originalImages=Array.from(page.querySelectorAll('img'));
   Array.from(clone.querySelectorAll('img')).forEach((img,i)=>{
    const source=originalImages[i];
    if(source?.naturalWidth&&source.naturalHeight){img.setAttribute('width',String(source.naturalWidth));img.setAttribute('height',String(source.naturalHeight));}
   });
   measure.append(clone);document.body.append(measure);
   try{const h=Math.ceil(clone.getBoundingClientRect().height);if(h>0)logicalHeight=h;}finally{measure.remove();}
  }
  const h=logicalHeight*multiplier;
  resolution.textContent=full&&fixed?w+' px 宽 · 自动长图':w+' × '+h+' px';
  for(const item of qualityButtons)item.button.setAttribute('aria-pressed',String(item.value===multiplier));
 }
 function changeQuality(value){
  if(busy||value===multiplier)return;
  multiplier=value;savePreference(preferenceKey,full,multiplier);clearResult();status.textContent='';details.hidden=true;
  generate.textContent='生成图片';updateResolution();
 }
 for(const [value,label] of [[1,'原生'],[2,'高清'],[3,'超清']]){
  const b=button('',()=>changeQuality(value));
  const strong=el('strong','',value+'×');
  const small=el('span','',label);b.append(strong,small);
  b.setAttribute('aria-label',value+'倍'+label);
  qualityButtons.push({button:b,value});quality.append(b);
 }
 const generate=button('生成图片',run,'re-primary');
 const status=el('div','re-status');status.setAttribute('role','status');
 const progressLine=el('div','re-progress');progressLine.hidden=true;
 const reopen=button('查看已生成的图片',showViewer,'re-reopen');reopen.hidden=true;
 const preview=el('section','re-viewer');preview.hidden=true;
 const viewerHead=el('div','re-head re-viewer-head');
 const back=button('',showSettings,'re-close');back.innerHTML=icon('back');back.setAttribute('aria-label','返回导出设置');
 const viewTitle=el('strong','','成品预览');viewTitle.id='rabbit-result-title';viewTitle.tabIndex=-1;
 viewTitle.setAttribute('role','heading');viewTitle.setAttribute('aria-level','2');
 const viewerClose=button('',dispose,'re-close');viewerClose.innerHTML=icon('close');viewerClose.setAttribute('aria-label','关闭成品预览');
 viewerHead.append(back,viewTitle,viewerClose);
 const stage=el('div','re-image-stage');
 const imageSpace=el('div','re-image-space');
 const image=el('img');image.alt='导出的高清 PNG 成品';image.draggable=false;
 imageSpace.append(image);stage.append(imageSpace);
 const footer=el('div','re-viewer-footer');
 const metadata=el('div','re-metadata');
 const size=el('span','re-size');
 const resetZoom=button('',null,'re-zoom-reset');
 resetZoom.setAttribute('aria-label','恢复图片显示比例');
 resetZoom.innerHTML=icon('fit')+'<span class="re-zoom-value">100%</span>';
 metadata.append(size);
 const actions=el('div','re-actions');
 const viewerStatus=el('p','re-viewer-status','双指缩放 · 双击放大 · 长按保存');viewerStatus.setAttribute('role','status');
 const save=button('',()=>{
  if(!url||!result)return;
  try{
   const a=el('a');a.href=url;a.download='Rabbit-'+template.id+'-'+Date.now()+'.png';
   preview.append(a);a.click();a.remove();
   viewerStatus.textContent='若未出现下载提示，可长按图片保存。';
  }catch{viewerStatus.textContent='请长按图片，或使用系统分享保存。';}
 },'re-save');
 save.innerHTML=icon('download')+'<span>保存</span>';
 save.setAttribute('aria-label','下载 PNG 原图');
 const share=button('',async()=>{
  if(!result||share.disabled)return;
  try{
   const file=new File([result.blob],'Rabbit-'+template.id+'-'+Date.now()+'.png',{type:'image/png'});
   if(!navigator.share||(navigator.canShare&&!navigator.canShare({files:[file]}))){viewerStatus.textContent='当前环境不支持文件分享，请长按图片保存。';return;}
   share.disabled=true;
   await navigator.share({files:[file]});
  }catch(error){if(error.name!=='AbortError')viewerStatus.textContent='分享未完成，请长按图片保存。';}
  finally{share.disabled=false;}
 },'re-share');
 share.innerHTML=icon('share')+'<span>分享</span>';
 share.setAttribute('aria-label','系统分享');
 actions.append(share,save,resetZoom);
 footer.append(metadata,actions,viewerStatus);
 preview.append(viewerHead,stage,footer);
 const viewer=createImageViewer(stage,image,resetZoom);
 function showViewer(){
  if(!result||!url||closed)return;
  viewing=true;dialog.classList.add('re-viewing');
  box.hidden=true;preview.hidden=false;
  dialog.setAttribute('aria-labelledby',viewTitle.id);
  viewerStatus.textContent='双指缩放 · 双击放大 · 长按保存';
  viewer.reset();
  try{viewTitle.focus({preventScroll:true});}catch{}
  requestAnimationFrame(()=>{
   if(!viewing||closed)return;
   viewer.reset();
  });
 }
 function showSettings(){
  if(closed)return;
  viewing=false;dialog.classList.remove('re-viewing');
  preview.hidden=true;box.hidden=false;
  dialog.setAttribute('aria-labelledby',title.id);
  reopen.hidden=!result;
  try{title.focus({preventScroll:true});}catch{}
 }
 const details=el('details','re-report');details.hidden=true;
 const summary=el('summary','','导出检测报告');const report=el('pre');
 const copy=button('复制检测报告',async()=>{
  const ok=await copyText(logs.join('\n'));
  if(ok){copy.textContent='已复制';setTimeout(()=>{copy.textContent='复制检测报告';},1400);}
  else status.textContent='请长按报告文字复制';
 },'re-copy');
 details.append(summary,report,copy);
 body.append(label,modes,description,qualityLabel,quality,info,generate,progressLine,status,reopen,details);
 if(edgeAvailable)body.insertBefore(advanced,generate);
 surfaceBox.addEventListener('change',()=>{if(!busy){clearResult();details.hidden=true;status.textContent='';generate.textContent='生成图片';}});
 edgeBox.addEventListener('change',()=>{if(!busy){clearResult();details.hidden=true;status.textContent='';generate.textContent='生成图片';}});
 box.append(ornament,header,body);dialog.append(box,preview);document.body.append(dialog);
 function clearResult(){
  if(viewing&&!closed)showSettings();
  if(url)URL.revokeObjectURL(url);
  url='';result=null;image.removeAttribute('src');preview.hidden=true;reopen.hidden=true;
 }
 function choose(value){
  if(busy)return;
  if(value!==full){clearResult();status.textContent='';details.hidden=true;}
  full=value;savePreference(preferenceKey,full,multiplier);
  current.setAttribute('aria-pressed',String(!full));long.setAttribute('aria-pressed',String(full));
  updateResolution();generate.textContent='生成图片';
  const fixed=!!paper.firstElementChild?.querySelector('[data-page-scroll]');
  description.textContent=full?'展开画布，导出完整作品':fixed?'保留当前画布高度与滚动位置':'按照当前画布尺寸导出';
 }
 function log(text){logs.push(String(text));}
 function updateReport(){report.textContent=logs.join('\n');}
 function dispose(){
  if(closed)return;closed=true;controller?.abort();clearResult();
  viewer.destroy();
  if(dialog.open)dialog.close();dialog.remove();
  if(typeof onClose==='function')onClose();
 }
 async function run(){
  if(busy||closed)return;
  busy=true;clearResult();logs.length=0;report.textContent='';details.hidden=true;details.open=false;
  progressLine.hidden=false;status.textContent='正在准备作品…';generate.textContent='正在生成…';
  dialog.setAttribute('aria-busy','true');
  generate.disabled=true;current.disabled=true;long.disabled=true;
  for(const item of qualityButtons)item.button.disabled=true;
  controller=new AbortController();
  log('Bunny Doll · 本地导出检测');
  log('工作室入口：'+(appVersion||'未识别旧版'));
  log('导出界面模块：LAB 13.16');
  if(template.id==='kindle')log('Kindle 模板模块：'+(template.runtimeVersion||'未识别旧版'));
  log('浏览器：'+browserName());log('屏幕：'+window.innerWidth+' × '+window.innerHeight);log('像素倍率：'+window.devicePixelRatio);
  const progress=text=>{
   if(closed)return;
   const value=String(text||'');
   let message='正在生成图片…';
   if(/字体|排版/.test(value))message='正在整理文字排版…';
   else if(/素材|图标|解码|资源/.test(value))message='正在准备图片素材…';
   else if(/光影|屏幕|边缘|机身/.test(value))message='正在处理屏幕质感…';
   else if(/浏览器|绘制能力/.test(value))message='正在准备作品…';
   else if(/高清 PNG/.test(value))message='正在生成高清图片…';
   if(status.textContent!==message)status.textContent=message;
  };
  try{
   const edgeTest=!!(edgeAvailable&&!edgeRow.hidden&&edgeBox.checked);
   edgeBox.disabled=true;
   const surfaceTest=!!(edgeAvailable&&!surfaceRow.hidden&&surfaceBox.checked);
   surfaceBox.disabled=true;
   const output=await capture({paper,template,data,full,log,progress,signal:controller.signal,multiplier,edgeTest,surfaceTest});
   if(closed)return;
   result=output;url=URL.createObjectURL(output.blob);
   image.width=output.width;image.height=output.height;image.src=url;
   if(image.decode){try{await image.decode();}catch{if(!image.naturalWidth)throw new Error('成品图片预览加载失败');}}
   if(closed)return;
   size.textContent=output.width+' × '+output.height+' · PNG · '+(output.blob.size/1048576).toFixed(2)+' MB';
   status.textContent='';generate.textContent='重新生成';
   details.hidden=!(edgeTest||surfaceTest);details.open=false;summary.textContent='查看渲染详情';
   if(!details.hidden)updateReport();
   reopen.hidden=false;showViewer();
  }catch(error){
   if(closed)return;
   clearResult();
   const message=error.message||'图片生成失败，请重新尝试';
   log('× 导出失败：'+message);updateReport();
   status.textContent=message;
   summary.textContent='查看错误详情';details.hidden=false;details.open=false;generate.textContent='重新尝试';
  }finally{
   busy=false;generate.disabled=false;current.disabled=false;long.disabled=false;
   edgeBox.disabled=false;
   surfaceBox.disabled=false;
   progressLine.hidden=true;dialog.removeAttribute('aria-busy');
   for(const item of qualityButtons)item.button.disabled=false;
  }
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(viewing)showSettings();else dispose();});
 dialog.addEventListener('click',e=>{if(e.target===dialog&&!busy&&!viewing)dispose();});
 dialog.addEventListener('close',()=>{if(!closed)dispose();});
 choose(full);
 try{
  dialog.showModal();
  try{title.focus({preventScroll:true});}catch{}
 }catch{dispose();toast('当前浏览器不支持导出窗口');}
}
