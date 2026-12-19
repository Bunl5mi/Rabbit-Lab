import {renderFields} from '../../studio/ui/fields.js';
import {compressLocalImage} from '../../studio/core/images.js';
import {kindlePaperColors,kindleTextures,kindleDefaultInk,kindleDefaultPaper} from './assets.js';
import {originalMaterial,naturalMaterial,colorOK} from './model.js';
import {layouts,makeLayout,clearLayout,readKindle} from './rich.js';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
function btn(label,fn,cls='kd-button'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
function hint(root,text){root.append(el('p','hint',text));}
function group(root,label){const g=el('div','kd-group');if(label)g.append(el('div','field-title',label));root.append(g);return g;}
function fields(root,api,items){const box=el('div');root.append(box);renderFields(box,items,api.read(),api.change,api.open);return box;}
const range=(key,label,min,max,step,reset)=>({key,label,min,max,step,reset,type:'range'});
function choices(root,items,current,fn){
 const wrap=el('div','kd-choices');
 for(const [value,label] of items){const b=btn(label,()=>fn(value),'kd-choice');b.setAttribute('aria-pressed',String(current===value));wrap.append(b);}
 root.append(wrap);return wrap;
}
function colorRow(root,api,key,label){
 const row=el('div','kd-color-row');const title=el('label','field-title',label);const input=el('input');input.type='color';input.value=api.read()[key];input.id='field-'+key;title.htmlFor=input.id;
 const text=el('input');text.type='text';text.value=input.value.toUpperCase();text.maxLength=7;text.autocapitalize='characters';text.spellcheck=false;text.setAttribute('aria-label',label+' HEX');
 input.oninput=()=>{text.value=input.value.toUpperCase();api.change(key,input.value,true);};
 input.onchange=()=>api.refresh();
 const commit=()=>{let v=text.value.trim();if(!v.startsWith('#'))v='#'+v;if(!colorOK(v)){text.value=api.read()[key].toUpperCase();api.toast('请输入六位 HEX 颜色');return;}api.patch({[key]:v.toLowerCase()});};
 text.onchange=commit;text.onkeydown=e=>{if(e.key==='Enter')text.blur();};row.append(title,input,text);root.append(row);
}
export function paperPanel(root,api){
 root.className='kd-editor';const d=api.read();
 const palette=group(root,'纸张预设');const swatches=el('div','kd-swatches');palette.append(swatches);
 for(const value of kindlePaperColors){const b=btn('',()=>api.patch({paper:value}),'kd-swatch');b.style.setProperty('--swatch',value);b.setAttribute('aria-label',value);b.setAttribute('aria-pressed',String(d.paper.toLowerCase()===value));swatches.append(b);}
 const textures=group(root,'纸张纹理');const list=el('div','kd-textures');textures.append(list);
 const picker=el('input');picker.type='file';picker.accept='image/*';picker.hidden=true;root.append(picker);
 let loading=false;
 for(const [value,label] of [['none','无纹理'],['warm','米白'],['gray','浅灰'],['custom','自定义']]){
  const b=btn('',()=>{if(loading)return;if(value==='custom'&&!api.read().customTexture){picker.click();return;}api.patch({texture:value});},'kd-texture-choice');
  b.setAttribute('aria-pressed',String(d.texture===value));
  const sample=el('span','kd-texture-sample');sample.style.backgroundColor=d.paper;
  const src=value==='custom'?d.customTexture:kindleTextures[value];
  if(src){const img=el('img');img.src=src;img.alt='';img.loading='lazy';img.style.mixBlendMode=value==='custom'?d.blend:'multiply';sample.append(img);}else if(value==='custom')sample.textContent='＋';
  b.append(sample,el('span','',label));list.append(b);
 }
 picker.onchange=async()=>{
  const file=picker.files?.[0];picker.value='';if(!file||loading)return;loading=true;
  api.toast('正在准备纸张纹理…');
  try{
   let result='';
   for(const [maxSize,quality] of [[1800,.9],[1500,.86],[1250,.82],[1000,.78]]){
    result=await compressLocalImage(file,{maxSize,quality});
    if(!api.current())return;
    if(result.length<=1600000)break;
   }
   if(!result||result.length>1600000)throw new Error('纹理容量仍然较大，请选择较小的图片');
   if(api.current()){api.patch({customTexture:result,texture:'custom'});api.toast('自定义纸张已应用');}
  }catch(error){if(api.current())api.toast(error.message||'纸张处理失败');}
  finally{loading=false;}
 };
 if(d.texture==='custom'&&d.customTexture){
  const actions=el('div','kd-pair');actions.append(btn('更换图片',()=>picker.click()),btn('移除纹理',()=>{if(confirm('移除当前自定义纹理吗？可通过撤回恢复。'))api.patch({texture:'none',customTexture:''});}));root.append(actions);
  const blend=group(root,'混合方式');choices(blend,[['multiply','正片叠底'],['normal','普通叠加']],d.blend,v=>api.patch({blend:v}));
 }
 if(d.texture!=='none')fields(root,api,[range('opacity','纹理透明度 · %',0,100,1,25)]);
 colorRow(root,api,'paper','纸张底色');colorRow(root,api,'ink','文字墨色');
 root.append(btn('恢复原版纸张',()=>api.patch({paper:kindleDefaultPaper,ink:kindleDefaultInk,texture:'none',opacity:25,blend:'multiply'}),'kd-button primary'));
 hint(root,'自定义图片仅保存在本机草稿。恢复原版纸张不会删除已上传的自定义图片。');
}
export function materialPanel(root,api){
 root.className='kd-editor';const d=api.read();
 const matches=preset=>Object.entries(preset).every(([k,v])=>d[k]===v);
 const selected=matches(originalMaterial)?'original':matches(naturalMaterial)?'natural':'custom';
 choices(root,[['original','原版'],['natural','自然光'],['custom','自定义']],selected,key=>{
  if(key==='custom'){api.toast('调整下方参数即可自定义');return;}
  api.patch(key==='original'?originalMaterial:naturalMaterial);
 });
 const items=[];
 if(d.device==='device')items.push(range('shellGrain','机身磨砂 · %',0,70,1,22));
 items.push(range('screenGrain','屏幕颗粒 · %',0,25,.5,5.5),range('light','环境光 · %',0,15,.5,0),range('reflection','轻微反射 · %',0,15,.5,0),range('inkSpread','墨色扩散 · px',0,.8,.01,.22));
 if(d.device==='device')items.push(range('tilt','设备倾斜 · °',-1,1,.05,-.15));
 const box=el('div');root.append(box);
 renderFields(box,items,d,(key,value,merge)=>{
  api.change(key,value,merge);
  const now=api.read();const match=p=>Object.entries(p).every(([k,v])=>now[k]===v);
  const index=match(originalMaterial)?0:match(naturalMaterial)?1:2;
  root.querySelectorAll('.kd-choices button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 },api.open);
 hint(root,'原版保留旧版光影参数。自然光添加轻微的环境明暗和屏幕反射，不会模糊整张图片。');
}
export function layoutPanel(root,api){
 root.className='kd-editor';
 const list=el('div','kd-layouts');root.append(list);
 const confirmBox=el('div','kd-layout-confirm');confirmBox.hidden=true;root.append(confirmBox);
 function apply(key,append){
  if(!api.current())return;
  api.patch(makeLayout(api.read(),key,append),false);api.toast(layouts[key].name+'已应用');api.open('body');
 }
 for(const [key,item] of Object.entries(layouts)){
  const b=btn('',()=>{
   const existing=readKindle(api.read());
   if(!existing.textContent.trim()&&!existing.querySelector('[data-kd-placeholder]')){apply(key,false);return;}
   confirmBox.replaceChildren();confirmBox.hidden=false;
   confirmBox.append(el('div','field-title','应用「'+item.name+'」'));
   const actions=el('div','kd-pair');actions.append(btn('追加到末尾',()=>apply(key,true),'kd-button primary'),btn('替换正文',()=>{if(confirm('替换现有正文和排版吗？替换后可以撤回。'))apply(key,false);}));
   confirmBox.append(actions,btn('取消',()=>{confirmBox.hidden=true;}));
   confirmBox.scrollIntoView({block:'nearest'});
  },'kd-layout-item');
  const sample=el('div','kd-mini '+key);sample.append(el('small','',key==='essay'?'':'01'),el('strong','',key==='essay'?'十月来信':'章节标题'),el('span','','A LITTLE STORY'));
  for(let i=0;i<3;i++)sample.append(el('i'));
  b.append(sample,el('span','',item.name));list.append(b);
 }
 root.append(btn('清除模板，保留已输入文字',()=>{
  const current=readKindle(api.read());
  if(!current.querySelector('[data-kd-placeholder]')){api.toast('当前没有章节模板');return;}
  if(confirm('清除模板排版并移除空白占位区？已输入的文字会保留。')){api.patch(clearLayout(api.read()));api.toast('模板已清除');}
 }));
 hint(root,'点击模板后可以选择替换或追加。未填写的模板提示不会出现在成品预览和导出图片中。');
}
export function pagePanel(root,api){
 root.className='kd-editor';const d=api.read();
 const wrap=group(root,'画布模式');
 choices(wrap,[['original','原版比例'],['fixed','固定高度'],['auto','适应内容']],d.canvasMode,value=>api.patch({canvasMode:value,autoHeight:value==='auto'}));
 if(d.canvasMode==='fixed')fields(root,api,[{...range('height','画布高度 · px',320,2000,1,573),presets:[430,573,780,932]}]);
 const dimensions=el('div','page-size-info');const output=el('output');output.dataset.canvasDimensions='';dimensions.append(el('span','','当前画布尺寸'),output);root.append(dimensions);
 hint(root,d.canvasMode==='original'?'原版 3:4 比例，超出屏幕的正文可以上下滚动。':d.canvasMode==='auto'?'画布根据正文自动延伸，适合保存完整长图。':'保持设定高度，正文在屏幕内部滚动。');
}
export function contentTools(root,api){
 root.className='kd-editor';
 root.append(btn('进入专注写作',()=>api.open('focusBody'),'kd-button primary'));
 root.append(btn('清空正文',()=>{
  if(!confirm('确定清空 Kindle 的全部正文和局部格式吗？纸张、字体、页眉页脚仍然保留。可以通过撤回恢复。'))return;
  api.patch({body:'',bodyHtml:''});api.toast('正文已清空，可撤回');
 },'kd-button danger'));
 hint(root,'直接点击画面中的文字即可编辑。长按选中文字后，可以设置局部字号、墨色与灰色划线。');
}
