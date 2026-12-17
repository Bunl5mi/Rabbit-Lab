const NS='http://www.w3.org/2000/svg';
const XHTML='http://www.w3.org/1999/xhtml';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
function timeout(promise,ms,message){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
function asData(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result);
  reader.onerror=()=>reject(new Error('资源读取失败'));
  reader.readAsDataURL(blob);
 });
}
function imageName(img,index){
 const names={
  'tw-nav-img':'推文顶栏','tw-subscribe-img':'订阅按钮','tw-rate-img':'评价翻译','tw-actions-img':'推文互动栏','tw-bottom-img':'底部回复栏','tw-avatar-img':'账号头像','lab-tw-comment-actions-img':'评论互动栏'
 };
 for(const [key,value] of Object.entries(names))if(img.classList.contains(key))return value;
 if(img.closest('.rn-top'))return '备忘录顶栏';
 if(img.closest('.rn-bottom'))return '备忘录底栏';
 if(img.closest('.lab-tw-comment-avatar'))return '评论头像';
 if(img.closest('.lab-media-frame'))return '推文图片';
 if(img.hasAttribute('data-rn-image'))return '备忘录正文图片';
 return '图片 '+(index+1);
}
function resourceLabel(src){
 if(/^data:/i.test(src))return '本地图片';
 if(/^blob:/i.test(src))return '临时图片';
 try{const u=new URL(src,location.href);return u.hostname+'/'+u.pathname.split('/').pop();}catch{return '未知资源';}
}
async function embedImage(src){
 if(/^data:image\/(png|jpeg|jpg|webp|gif|avif);/i.test(src))return src;
 const url=new URL(src,location.href);
 if(!['https:','http:','blob:'].includes(url.protocol))throw new Error('不支持的图片格式');
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),14000);
 try{
  const response=await fetch(url.href,{mode:'cors',credentials:'omit',signal:controller.signal});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const blob=await response.blob();
  if(!/^image\/(png|jpeg|jpg|webp|gif|avif)$/i.test(blob.type))throw new Error('图片类型不支持');
  if(blob.size>12582912)throw new Error('单张素材超过 12MB');
  return await asData(blob);
 }catch(error){
  if(error.name==='AbortError')throw new Error('读取超时');
  if(error instanceof TypeError)throw new Error('跨域限制或网络请求失败');
  throw error;
 }finally{clearTimeout(timer);}
}
function readStyles(log){
 const result=[];
 let count=0;
 function walk(rules){
  for(const rule of Array.from(rules)){
   if(rule.type===1){
    const css=rule.cssText;
    if(/url\(\s*['"]?(?:https?:|\/\/)/i.test(css))continue;
    result.push(css);
   }else if(rule.type===4){
    if(window.matchMedia(rule.conditionText).matches)walk(rule.cssRules);
   }else if(rule.type===12&&rule.cssRules){
    if(CSS.supports(rule.conditionText))walk(rule.cssRules);
   }
  }
 }
 for(const sheet of Array.from(document.styleSheets)){
  if(sheet.disabled)continue;
  if(sheet.href&&new URL(sheet.href,location.href).origin!==location.origin)continue;
  try{walk(sheet.cssRules);count++;}catch{log('! 一个样式表不可读取');}
 }
 if(!count||!result.length)throw new Error('无法读取本地成品样式');
 log('✓ 本地样式表：'+count+' 份');
 return result.join('\n');
}
function measure(el){return Math.ceil(el.getBoundingClientRect().height);}
function prepareClone(original,full){
 const clone=original.cloneNode(true);
 clone.querySelectorAll('[contenteditable]').forEach(n=>n.removeAttribute('contenteditable'));
 clone.querySelectorAll('.selected,.rn-picked,.rich-size-guard').forEach(n=>n.classList.remove('selected','rn-picked','rich-size-guard'));
 clone.querySelectorAll('[tabindex]').forEach(n=>n.removeAttribute('tabindex'));
 clone.querySelectorAll('button').forEach(n=>n.setAttribute('type','button'));
 const scroll=clone.querySelector('[data-page-scroll]');
 const live=original.querySelector('[data-page-scroll]');
 if(scroll&&live){
  if(full){
   clone.classList.remove('page-fixed-height');clone.style.removeProperty('height');clone.style.removeProperty('min-height');
   scroll.removeAttribute('data-page-scroll');
  }else{
   const clip=document.createElement('div');
   clip.style.cssText='position:relative;overflow:hidden;flex:0 0 '+live.offsetHeight+'px;height:'+live.offsetHeight+'px;width:100%;min-height:0;box-sizing:border-box;';
   scroll.replaceWith(clip);clip.append(scroll);
   scroll.removeAttribute('data-page-scroll');
   scroll.style.setProperty('position','relative','important');
   scroll.style.setProperty('top',-live.scrollTop+'px','important');
   scroll.style.setProperty('overflow','visible','important');
   scroll.style.setProperty('flex','none','important');
   scroll.style.setProperty('height','auto','important');
   scroll.style.setProperty('width','100%','important');
  }
 }
 return clone;
}
function createStage(width,clone){
 const host=document.createElement('div');
 host.setAttribute('aria-hidden','true');host.inert=true;
 host.style.cssText='position:fixed;left:-99999px;top:0;pointer-events:none;visibility:hidden;width:'+width+'px;height:auto;overflow:visible;z-index:-1;';
 const holder=document.createElement('div');holder.className='lab-export-root';
 holder.style.cssText='display:block;position:relative;width:'+width+'px;height:auto;margin:0;padding:0;transform:none;';
 holder.append(clone);host.append(holder);document.body.append(host);
 return {host,holder};
}
function loadSvg(url){
 return timeout(new Promise((resolve,reject)=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=()=>reject(new Error('浏览器无法解析 SVG 成品'));img.src=url;
 }),15000,'SVG 渲染超时');
}
async function renderPNG(holder,css,width,height,scale,log,signal){
 const w=width*scale,h=height*scale;
 if(w*h>12500000||h>14500||w>8192)throw new Error('图片过长，超过本次实验的安全尺寸，请尝试当前画面');
 const svg=document.createElementNS(NS,'svg');
 svg.setAttribute('width',String(w));svg.setAttribute('height',String(h));svg.setAttribute('viewBox','0 0 '+width+' '+height);
 const foreign=document.createElementNS(NS,'foreignObject');
 foreign.setAttribute('x','0');foreign.setAttribute('y','0');foreign.setAttribute('width',String(width));foreign.setAttribute('height',String(height));
 const shell=document.createElementNS(XHTML,'div');
 shell.style.cssText='display:block;width:'+width+'px;height:'+height+'px;margin:0;padding:0;overflow:hidden;position:relative;visibility:visible;box-sizing:border-box;';
 const style=document.createElementNS(XHTML,'style');
 style.textContent=css+'\n.lab-export-root,.lab-export-root *{animation:none!important;transition:none!important;caret-color:transparent!important} .lab-export-root [hidden]{display:none!important} .lab-export-root button{outline:none!important} .lab-export-root{visibility:visible!important;transform:none!important}';
 shell.append(style,holder.cloneNode(true));foreign.append(shell);svg.append(foreign);
 const xml=new XMLSerializer().serializeToString(svg);
 if(xml.length>24000000)throw new Error('嵌入资源过大，请减少图片数量后测试');
 const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
 log('✓ SVG 成品已构建');
 const image=await loadSvg(src);
 if(signal.aborted)throw new Error('已取消');
 await delay(150);
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 try{
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('手机无法创建图片画布');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,w,h);
  await delay(100);
  ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
  let hasPixels=false;
  try{
   for(const y of [.1,.3,.5,.7,.9]){
    const pixel=ctx.getImageData(Math.floor(w*.45),Math.floor(h*y),1,1).data;
    if(pixel[3]>0){hasPixels=true;break;}
   }
  }catch(error){
   if(error.name==='SecurityError')throw new Error('浏览器安全策略阻止读取渲染画布');
   throw error;
  }
  if(!hasPixels)throw new Error('渲染结果为空，当前浏览器可能不支持此方式');
  const blob=await timeout(new Promise((resolve,reject)=>{
   canvas.toBlob(value=>value?resolve(value):reject(new Error('PNG 编码失败')),'image/png');
  }),20000,'PNG 编码超时');
  log('✓ PNG 已生成：'+w+' × '+h);
  return {blob,width:w,height:h};
 }finally{canvas.width=1;canvas.height=1;}
}
export async function capture({paper,template,data,full,log,progress,signal}){
 const original=paper.firstElementChild;
 if(!original)throw new Error('没有找到成品');
 const width=template.width;
 const fixed=!!original.querySelector('[data-page-scroll]');
 const scroll=original.querySelector('[data-page-scroll]');
 const scale=2;
 log('模板：'+template.name);
 log('模式：'+(full?'完整长图':'当前画面'));
 log('页面：'+(fixed?'固定高度':'适应内容'));
 log('画布宽度：'+width+' px');
 log('工作室显示比例：'+Math.round(original.getBoundingClientRect().width/width*100)+'%');
 if(scroll)log('内部滚动：'+Math.round(scroll.scrollTop)+' px');
 log('字体：'+(data.font||'system'));
 if(data.font&&data.font!=='system')log('! 当前为自定义字体，实验版未嵌入字体文件，可能回退');
 progress('正在准备字体与资源…');
 if(document.fonts){
  await timeout(document.fonts.ready,10000,'字体加载超时');
  log('✓ 浏览器字体加载队列已完成');
 }
 await frame();
 const originalImgs=Array.from(original.querySelectorAll('img'));
 await Promise.allSettled(originalImgs.map(img=>timeout(img.decode?img.decode():Promise.resolve(),8000,'图片加载超时')));
 if(signal.aborted)throw new Error('已取消');
 const clone=prepareClone(original,full);
 const {host,holder}=createStage(width,clone);
 try{
  const css=readStyles(log);
  const imgs=Array.from(clone.querySelectorAll('img'));
  const cache=new Map();let ok=0,failed=0,skipped=0;
  const jobs=[];
  for(let i=0;i<imgs.length;i++){
   const img=imgs[i];const source=originalImgs[i];
   const name=imageName(img,i);
   const src=source?.currentSrc||source?.getAttribute('src')||img.getAttribute('src')||'';
   if(img.parentElement?.closest('[hidden]')||(source&&!source.getClientRects().length&&!source.parentElement?.classList.contains('tw-asset-missing')&&!source.parentElement?.classList.contains('rn-missing'))){
    img.removeAttribute('src');img.removeAttribute('srcset');skipped++;continue;
   }
   jobs.push({img,source,name,src});
  }
  log('待检查图片：'+jobs.length+' 张');
  let cursor=0,done=0;
  async function worker(){
   while(cursor<jobs.length){
    if(signal.aborted)return;
    const {img,source,name,src}=jobs[cursor++];
    try{
     if(!src)throw new Error('没有图片地址');
     if(!cache.has(src))cache.set(src,embedImage(src));
     const embedded=await cache.get(src);
     if(signal.aborted)return;
     img.removeAttribute('srcset');img.removeAttribute('crossorigin');img.loading='eager';img.src=embedded;
     if(img.decode)await timeout(img.decode(),8000,'图片解码超时');
     if(!img.naturalWidth)throw new Error('图片尺寸无效');
     if(source?.hidden&&source.parentElement?.matches('.tw-asset-missing,.rn-missing'))throw new Error('原页面素材加载失败，请刷新后再试');
     const size=img.naturalWidth+'×'+img.naturalHeight;
     const shown=(source?.offsetWidth||img.offsetWidth)+'×'+(source?.offsetHeight||img.offsetHeight);
     log('✓ '+name+' '+size+' → '+shown);ok++;
    }catch(error){
     failed++;log('× '+name+'：'+error.message+' ['+resourceLabel(src)+']');
    }finally{done++;progress('正在嵌入素材 '+done+' / '+jobs.length);}
   }
  }
  await Promise.all([worker(),worker(),worker()]);
  if(signal.aborted)throw new Error('已取消');
  log('素材：成功 '+ok+'，失败 '+failed+'，隐藏 '+skipped);
  if(failed)throw new Error('有 '+failed+' 张素材未能嵌入，请复制检测报告');
  await frame();await frame();
  const height=measure(clone);
  if(!height||height<1)throw new Error('无法取得成品高度');
  log('成品尺寸：'+width+' × '+height);
  log('预计输出：'+width*scale+' × '+height*scale);
  const masks=Array.from(clone.querySelectorAll('*')).filter(n=>n.style?.maskImage||n.style?.webkitMaskImage).length;
  if(masks)log('保留图片遮罩：'+masks+' 个');
  if(clone.classList.contains('dark'))log('保留深色主题与滤镜');
  progress('正在生成 2× 高清 PNG…');
  return await renderPNG(holder,css,width,height,scale,log,signal);
 }finally{host.remove();}
}
