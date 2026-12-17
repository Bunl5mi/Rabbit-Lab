import {getFont,ensureFont} from '../core/fonts.js';

const systemKeys=new Set(['system','serif','mono']);
const MAX_BYTES=13*1024*1024;
const MAX_FILES=120;
const memory=new Map();
let memoryBytes=0;
const MB=value=>(value/1048576).toFixed(2)+' MB';
const clean=value=>String(value||'').trim().replace(/^['"]|['"]$/g,'').trim();
const familyKey=value=>clean(value).toLowerCase();
const firstFamily=value=>familyKey(String(value||'').split(',')[0]);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function check(signal){if(signal.aborted)throw new Error('已取消');}
function limit(promise,ms,message){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms);})]).finally(()=>clearTimeout(timer));
}
async function waitForFontTask(task,first,extra,label,progress,log,signal){
 check(signal);
 const marker='RabbitFontWaitTimeout';
 try{
  return await limit(task,first,marker);
 }catch(error){
  check(signal);
  if(error.message!==marker)throw error;
  log('! '+label+'等待较久，继续等待原加载任务');
  progress(label+'较慢，正在继续等待…');
  try{
   const result=await limit(task,extra,label+'超时');
   check(signal);
   log('✓ '+label+'延长等待后成功');
   return result;
  }catch(next){check(signal);throw next;}
 }
}
function normalizeWeight(value){
 return String(value||'400').toLowerCase().trim().replace(/\bnormal\b/g,'400').replace(/\bbold\b/g,'700').replace(/\s+/g,' ');
}
function normalizeRange(value){
 return String(value||'U+0-10FFFF').toUpperCase().replace(/\s/g,'').replace(/U\+0+([0-9A-F])/g,'U+$1');
}
function rangeMatches(value,points){
 if(!value)return true;
 for(const part of value.split(',')){
  const item=part.trim().toUpperCase().replace(/^U\+/,'');
  let a,b;
  if(item.includes('?')){
   a=parseInt(item.replace(/\?/g,'0'),16);b=parseInt(item.replace(/\?/g,'F'),16);
  }else{
   const pair=item.split('-');a=parseInt(pair[0],16);b=parseInt(pair[1]||pair[0],16);
  }
  if(!Number.isFinite(a)||!Number.isFinite(b))continue;
  for(const point of points)if(point>=a&&point<=b)return true;
 }
 return false;
}
function readURL(src,base){
 const expression=/url\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/gi;
 let match;
 while((match=expression.exec(src))){
  try{
   const url=new URL(match[1]||match[2]||match[3],base);
   if(url.protocol==='https:'||url.origin===location.origin)return url.href;
  }catch{}
 }
 return '';
}
function fontRules(font){
 const names=new Set(font.family.split(',').map(familyKey));
 const rules=[];
 const seen=new Set();
 function walk(list,base){
  for(const rule of Array.from(list)){
   if(rule.type===5){
    const s=rule.style;
    const family=clean(s.getPropertyValue('font-family'));
    if(!names.has(familyKey(family)))continue;
    const url=readURL(s.getPropertyValue('src'),base);
    if(!url)continue;
    const weight=normalizeWeight(s.getPropertyValue('font-weight'));
    const style=s.getPropertyValue('font-style').trim()||'normal';
    const stretch=s.getPropertyValue('font-stretch').trim()||'normal';
    const range=s.getPropertyValue('unicode-range').trim();
    const id=[family,weight,style,stretch,range,url].join('|');
    if(seen.has(id))continue;
    seen.add(id);rules.push({family,weight,style,stretch,range,url});
   }else if(rule.type===3&&rule.styleSheet){
    try{walk(rule.styleSheet.cssRules,rule.styleSheet.href||base);}catch{}
   }else if(rule.type===4){
    if(matchMedia(rule.conditionText).matches)walk(rule.cssRules,base);
   }else if(rule.type===12&&rule.cssRules){
    if(CSS.supports(rule.conditionText))walk(rule.cssRules,base);
   }else if(rule.cssRules){
    try{walk(rule.cssRules,base);}catch{}
   }
  }
 }
 for(const sheet of Array.from(document.styleSheets)){
  if(sheet.disabled)continue;
  try{walk(sheet.cssRules,sheet.href||document.baseURI);}catch{}
 }
 return rules;
}
function collectText(root,font,rules){
 const candidates=new Set(rules.map(r=>familyKey(r.family)));
 const names=font.family.split(',').map(clean);
 const selected=names.find(name=>candidates.has(familyKey(name)));
 const groups=new Map();
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())){
  const parent=node.parentElement;
  const text=node.nodeValue||'';
  if(!parent||!text.trim()||parent.closest('[hidden],svg,script,style,template'))continue;
  if(!parent.getClientRects().length)continue;
  const css=getComputedStyle(parent);
  if(css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse')continue;
  const families=css.fontFamily.split(',').map(familyKey);
  const match=names.find(name=>families.includes(familyKey(name))&&candidates.has(familyKey(name)));
  if(!match)continue;
  const family=match||selected;
  const weight=String(Math.min(1000,Math.max(1,Number(css.fontWeight)||400)));
  const style=css.fontStyle==='italic'?'italic':'normal';
  const key=[family,weight,style].join('|');
  if(!groups.has(key))groups.set(key,{family,weight,style,letters:new Set()});
  const record=groups.get(key);
  for(const c of text)if(c!=='\n'&&c!=='\r'&&c!=='\t')record.letters.add(c);
 }
 return [...groups.values()];
}
function quoted(value){return JSON.stringify(String(value));}
function faceMatch(rule,face){
 return familyKey(rule.family)===familyKey(face.family)&&normalizeWeight(rule.weight)===normalizeWeight(face.weight)&&rule.style===String(face.style||'normal');
}
async function chooseRules(groups,rules,log,signal,progress){
 const chosen=new Set();
 const points=new Set();
 for(const group of groups){
  check(signal);
  const letters=[...group.letters];
  const text=letters.join('');
  const codes=letters.map(c=>c.codePointAt(0));
  for(const c of codes)points.add(c);
  const query=group.style+' '+group.weight+' 20px '+quoted(group.family);
  let faces;
  const fontTaskLabel=group.family+' · 字重 '+group.weight;
  log('正在加载：'+fontTaskLabel+' · '+letters.length+' 种字符');
  progress('正在准备 '+fontTaskLabel+'…');
  try{
   const task=document.fonts.load(query,text);
   faces=await waitForFontTask(task,20000,20000,fontTaskLabel+' 加载',progress,log,signal);
  }catch(error){
   check(signal);
   const reason=error.message||error.name||'未知字体加载错误';
   log('× '+fontTaskLabel+'：'+reason);
   const related=rules.filter(rule=>familyKey(rule.family)===familyKey(group.family)&&rangeMatches(rule.range,codes));
   const hosts=[...new Set(related.map(rule=>{try{return new URL(rule.url).hostname;}catch{return '未知来源';}}))];
   log('相关字体来源：'+(hosts.join('、')||'未找到匹配地址'));
   log('相关字体声明：'+related.length+' 条');
   if(familyKey(group.family)==='rabbit pingfang')log('建议：若使用 Kindle，可将时间与页脚改为设备苹方；正文使用苹方时也需要更换正文字体。');
   if(familyKey(group.family)==='wenyuan sans sc flex vf')log('建议：若使用 Kindle，可将机身标志改为设备字体。');
   throw new Error(fontTaskLabel+' 加载失败：'+reason);
  }
  check(signal);
  if(!faces.length){
   const relevant=rules.some(r=>familyKey(r.family)===familyKey(group.family)&&rangeMatches(r.range,codes));
   if(relevant)throw new Error('没有匹配到 '+fontTaskLabel+' 的字体资源');
   log('· 字重 '+group.weight+' 的字符由系统字体补充');continue;
  }
  const weights=new Set();
  for(const face of faces){
   if(face.status!=='loaded')throw new Error('字体尚未加载完成');
   weights.add(normalizeWeight(face.weight));
   const possible=rules.filter(rule=>faceMatch(rule,face));
   const exact=possible.filter(rule=>normalizeRange(rule.range)===normalizeRange(face.unicodeRange));
   const candidates=exact.length?exact:possible.filter(rule=>rangeMatches(rule.range,codes));
   if(!candidates.length)throw new Error('无法对应字体声明：'+group.family+' '+face.weight);
   for(const rule of candidates)if(rangeMatches(rule.range,codes))chosen.add(rule);
  }
  const actualWeights=[...weights];
  const requested=Number(group.weight);
  const exactWeight=actualWeights.some(value=>{
   const parts=value.split(/\s+/).map(Number);
   if(parts.length===1)return parts[0]===requested;
   return parts.length===2&&requested>=parts[0]&&requested<=parts[1];
  });
  log('✓ '+group.family+' · 请求 '+group.weight+(group.style==='italic'?' 斜体':'')+' → 字体声明 '+actualWeights.join('、'));
  if(!exactWeight)log('· '+group.family+' 未精确命中 '+group.weight+'，浏览器实际匹配 '+actualWeights.join('、'));
 }
 log('实际涉及字符种类：'+points.size);
 return [...chosen];
}
function toData(blob){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(String(reader.result));
  reader.onerror=()=>reject(new Error('字体数据编码失败'));
  reader.readAsDataURL(blob);
 });
}
function remember(url,item){
 const capacity=6*1024*1024;
 if(item.size>capacity||memory.has(url))return;
 while(memoryBytes+item.size>capacity&&memory.size){
  const key=memory.keys().next().value;memoryBytes-=memory.get(key).size;memory.delete(key);
 }
 memory.set(url,item);memoryBytes+=item.size;
}
async function fetchFont(url,signal,remaining){
 check(signal);
 const cached=memory.get(url);
 if(cached){
  if(cached.size>remaining)throw new Error('字体资源合计超过安全容量');
  return {...cached,cached:true};
 }
 const control=new AbortController();
 const abort=()=>control.abort();signal.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,25000);
 try{
  const response=await fetch(url,{mode:'cors',credentials:'omit',signal:control.signal,cache:'default'});
  if(!response.ok)throw new Error('字体请求 HTTP '+response.status);
  const size=Number(response.headers.get('content-length'))||0;
  if(size>remaining){control.abort();throw new Error('文件约 '+MB(size)+'，超出本轮字体安全容量');}
  let raw;
  if(response.body&&response.body.getReader){
   const reader=response.body.getReader();const chunks=[];let total=0;
   while(true){
    const item=await reader.read();if(item.done)break;
    total+=item.value.byteLength;
    if(total>remaining){await reader.cancel().catch(()=>{});throw new Error('字体资源合计超过安全容量');}
    chunks.push(item.value);
   }
   raw=new Blob(chunks);
  }else raw=await response.blob();
  check(signal);
  if(!raw.size||raw.size>remaining)throw new Error('字体文件为空或超过安全容量');
  const head=new Uint8Array(await raw.slice(0,4).arrayBuffer());
  const signature=String.fromCharCode(...head);
  let type='';
  if(signature==='wOF2')type='font/woff2';
  else if(signature==='wOFF')type='font/woff';
  else if(signature==='OTTO')type='font/otf';
  else if((head[0]===0&&head[1]===1&&head[2]===0&&head[3]===0)||signature==='true')type='font/ttf';
  if(!type)throw new Error('无法识别字体格式');
  const encoded=await toData(raw.slice(0,raw.size,type));
  const result={size:raw.size,encoded,type};remember(url,result);
  return result;
 }catch(error){
  if(signal.aborted)throw new Error('已取消');
  if(error.name==='AbortError')throw new Error('字体文件读取超时');
  if(error instanceof TypeError)throw new Error('网络或跨域限制阻止读取字体');
  throw error;
 }finally{clearTimeout(timer);signal.removeEventListener('abort',abort);}
}
async function fetchFontWithRetry(url,signal,remaining,index,total,progress,log){
 for(let attempt=1;attempt<=2;attempt++){
  check(signal);
  try{
   const file=await fetchFont(url,signal,remaining);
   check(signal);
   if(attempt>1)log('✓ 字体文件 '+index+' 自动重试成功');
   return file;
  }catch(error){
   check(signal);
   const message=String(error.message||'');
   const retryable=message.includes('超时')||message.includes('网络或跨域限制')||/HTTP (408|425|429|500|502|503|504)\b/.test(message);
   if(attempt===2||!retryable)throw error;
   log('! 字体文件 '+index+' / '+total+'：'+message+'，准备自动重试');
   progress('字体加载较慢，正在重试 '+index+' / '+total+'…');
   await wait(1200);check(signal);
  }
 }
 throw new Error('字体文件读取失败');
}
export async function prepareExportFonts({root,key,log,progress,signal}){
 const pageFont=getFont(key);
 const system=!key||systemKeys.has(key)||pageFont===getFont('system');
 const wereadPage=root.matches?.('.wr-page')?root:root.querySelector?.('.wr-page');
 const hasWereadNumbers=!!wereadPage?.classList.contains('wr-independent');
 const hasWereadBook=!!wereadPage?.classList.contains('wr-original-book')&&Array.from(wereadPage.querySelectorAll('.wr-title,.wr-author')).some(node=>node.textContent.trim());
 const numberFont={label:'微信读书数字字体',family:"'Weread Number'"};
 const bookFont={label:'微信读书原版宋体 Noto Serif SC',family:"'Noto Serif SC'"};
 const plans=[];
 const kindlePage=root.matches?.('.kd-page')?root:root.querySelector?.('.kd-page');
 if(kindlePage){
  if(key==='kindleSerif'||key==='kindleZhen'){
   ensureFont('kindleSerif');ensureFont('kindleZhen');
  }
  const hasUI=Array.from(kindlePage.querySelectorAll('.kd-header,.kd-footer')).some(node=>!node.hidden&&node.textContent.trim());
  const originalUI=kindlePage.classList.contains('kd-original-ui');
  const originalLogo=kindlePage.classList.contains('kd-original-logo');
  if(hasUI&&originalUI&&key!=='pingfang'){
   ensureFont('pingfang');
   plans.push({font:getFont('pingfang'),kind:'kindleUI'});
  }
  if(kindlePage.querySelector('.kd-logo')&&originalLogo&&key!=='wenyuan'){
   ensureFont('wenyuan');plans.push({font:getFont('wenyuan'),kind:'kindleLogo'});
  }
 }
 if(!system&&(!kindlePage||kindlePage.querySelector('.kd-body')?.textContent.trim()||(key==='pingfang'&&kindlePage.classList.contains('kd-original-ui')&&Array.from(kindlePage.querySelectorAll('.kd-header,.kd-footer')).some(node=>!node.hidden&&node.textContent.trim()))||(key==='wenyuan'&&kindlePage.classList.contains('kd-original-logo')&&kindlePage.querySelector('.kd-logo'))))plans.push({font:pageFont,kind:'page'});
 if(hasWereadNumbers)plans.push({font:numberFont,kind:'number'});
 if(hasWereadBook)plans.push({font:bookFont,kind:'book'});
 log('--- 导出字体准备 ---');
 log('页面字体：'+pageFont.label);
 if(kindlePage){
  const originalUI=kindlePage.classList.contains('kd-original-ui');
  const originalLogo=kindlePage.classList.contains('kd-original-logo');
  const hasLogo=!!kindlePage.querySelector('.kd-logo');
  log('Kindle：正文、时间页脚与机身标志独立匹配字体');
  log('阅读器信息：'+(originalUI?'原版 Rabbit PingFang · 请求 900':'设备苹方 / 系统字体，无需独立嵌入'));
  log('机身标志：'+(!hasLogo?'纯屏幕模式，无标志':originalLogo?'原版文渊黑体 · 请求 500':'设备字体，无需独立嵌入'));
  if(!originalUI&&key!=='pingfang')log('✓ 已跳过阅读器远程苹方 TTF');
 }
 if(wereadPage){
  log('书名与作者：'+(hasWereadBook?'Noto Serif SC · 700':wereadPage.classList.contains('wr-original-book')?'无书名或作者文字':'跟随页面字体'));
  log('数字字体：'+(hasWereadNumbers?'Weread Number':'跟随页面字体'));
 }
 if(!plans.length){
  log('✓ 使用设备系统字体，无需嵌入文件');
  return '';
 }
 if(!document.fonts||typeof document.fonts.load!=='function')throw new Error('当前浏览器不支持自定义字体检测');
 const font={label:plans.map(item=>item.font.label).join('＋'),family:plans.map(item=>item.font.family).join(',')};
 log('需要准备：'+font.label);
 ensureFont(key);check(signal);
 progress('正在读取字体声明…');
 let rules=fontRules(font);
 function matchingRules(plan){
  const names=new Set(plan.font.family.split(',').map(familyKey));
  return rules.filter(rule=>names.has(familyKey(rule.family)));
 }
 const missingRules=()=>plans.filter(plan=>!matchingRules(plan).length);
 for(let i=0;missingRules().length&&i<64;i++){
  if(i===24){
   log('! 字体声明加载较慢：'+missingRules().map(plan=>plan.font.label).join('、'));
   progress('字体声明加载较慢，正在继续等待…');
   ensureFont(key);
  }
  await wait(250);check(signal);rules=fontRules(font);
 }
 const missing=missingRules();
 if(missing.length){
  const names=missing.map(plan=>plan.font.label).join('、');
  if(missing.some(plan=>plan.kind==='book'))throw new Error(names+' 的字体声明不可读取，请检查网络，或将书名与作者改为跟随页面');
  throw new Error(names+' 的字体声明不可读取，请等待字体加载后重试');
 }
 const groups=[];
 for(const plan of plans){
  const relevant=matchingRules(plan);
  let collected=collectText(root,plan.font,relevant);
  if(kindlePage&&plan.kind==='page'&&kindlePage.querySelector('.kd-body')?.textContent.trim()&&!collected.length)throw new Error('未识别到 Kindle 正文字体：'+plan.font.label+'，请检查字体加载或改用系统宋体');
  if(plan.kind==='number'){
   collected=collected.map(group=>({...group,letters:new Set([...group.letters].filter(c=>/[0-9.]/.test(c)))})).filter(group=>group.letters.size>0);
  }
  if(plan.kind==='book'){
   if(!collected.length)throw new Error('未能识别书名与作者的原版宋体，请检查预览字体后重试');
   const characters=new Set(collected.flatMap(group=>[...group.letters]));
   log('✓ Noto Serif SC · 书名与作者字符种类：'+characters.size);
  }
  if(collected.length){
   log('✓ '+plan.font.label+' · 使用字重 '+[...new Set(collected.map(group=>group.weight))].join('、'));
   groups.push(...collected);
  }else log('· '+plan.font.label+' 暂无需要嵌入的字符');
 }
 if(!groups.length){
  if(!root.textContent.trim()||system){log('· 当前作品没有需要嵌入的文字');return '';}
  throw new Error('未能识别成品使用的字体，请重新选择字体后尝试');
 }
 log('页面使用字重：'+[...new Set(groups.map(g=>g.weight))].join('、'));
 progress('正在匹配实际使用的字体与字重…');
 const selected=await chooseRules(groups,rules,log,signal,progress);
 if(kindlePage){
  log('--- Kindle 字体资源匹配 ---');
  const families=[...new Set(groups.map(group=>familyKey(group.family)))];
  for(const family of families){
   const matched=selected.filter(rule=>familyKey(rule.family)===family);
   const groupItems=groups.filter(group=>familyKey(group.family)===family);
   const points=[...new Set(groupItems.flatMap(group=>[...group.letters].map(c=>c.codePointAt(0))))];
   const relevant=rules.some(rule=>familyKey(rule.family)===family&&rangeMatches(rule.range,points));
   if(relevant&&!matched.length)throw new Error('Kindle 字体未匹配到可嵌入资源：'+family);
   log('✓ '+family+' · 匹配声明 '+matched.length+' 条 · 文件 '+new Set(matched.map(rule=>rule.url)).size+' 个');
  }
 }
 if(hasWereadBook){
  const bookRules=selected.filter(rule=>familyKey(rule.family)==='noto serif sc');
  if(!bookRules.length)throw new Error('未匹配到 Noto Serif SC 的实际字体分片，请重新加载字体或切换为跟随页面');
  log('✓ 微信读书原版宋体：已匹配 '+bookRules.length+' 个字体声明');
 }
 if(hasWereadNumbers){
  const numberRules=selected.filter(rule=>familyKey(rule.family)==='weread number');
  log('✓ 微信读书专用数字字体：已匹配 '+numberRules.length+' 个字体声明');
 }
 if(!selected.length){log('· 当前字符未命中自定义字体分片，使用系统回退字体');return '';}
 const urls=[...new Set(selected.map(rule=>rule.url))];
 log('需嵌入字体文件：'+urls.length+' 个');
 if(urls.length>MAX_FILES)throw new Error('字体分片过多，请先尝试较短的作品');
 const files=new Map();let used=0,hits=0;
 for(let i=0;i<urls.length;i++){
  check(signal);
  progress('正在准备字体 '+(i+1)+' / '+urls.length+'…');
  try{
   const file=await fetchFontWithRetry(urls[i],signal,MAX_BYTES-used,i+1,urls.length,progress,log);
   used+=file.size;files.set(urls[i],file);
   if(file.cached)hits++;
   if(urls.length<=12)log('✓ 字体文件 '+(i+1)+'：'+file.type+' · '+MB(file.size)+(file.cached?' · 缓存':''));
  }catch(error){
   check(signal);
   log('已完成字体体积：'+MB(used));
   log('× 第 '+(i+1)+' / '+urls.length+' 个字体文件：'+error.message);
   throw new Error(font.label+' 嵌入失败：'+error.message);
  }
 }
 let css='';
 for(const rule of selected){
  const file=files.get(rule.url);
  const range=rule.range?'unicode-range:'+rule.range+';':'';
  if(css.length+file.encoded.length>19000000)throw new Error('字体声明体积过大，需要进一步压缩或制作字体子集');
  css+='@font-face{font-family:'+quoted(rule.family)+';src:url('+quoted(file.encoded)+');font-weight:'+rule.weight+';font-style:'+rule.style+';font-stretch:'+rule.stretch+';font-display:block;'+range+'}\n';
 }
 if(kindlePage){
  const sizes=new Map();
  const counted=new Set();
  for(const rule of selected){
   const file=files.get(rule.url);if(!file||counted.has(rule.url))continue;
   counted.add(rule.url);
   const family=clean(rule.family);
   sizes.set(family,(sizes.get(family)||0)+file.size);
  }
  for(const [family,bytes] of sizes)log('· '+family+' 嵌入容量：'+MB(bytes));
  if(used>10*1024*1024)log('! 字体占用较大，请留意后续 SVG 与图片合计容量');
 }
 log('✓ 字体资源合计：'+MB(used));
 log('✓ 内存缓存命中：'+hits+' / '+urls.length);
 log('✓ 已准备 '+selected.length+' 条内嵌字体声明');
 log('· 字体文件已嵌入，最终字形仍需通过导出图片确认');
 return css;
}
