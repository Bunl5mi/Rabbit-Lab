import {renderTypography,bindGrip} from './ui/typography.js?v=review-b75ddcf';
import {createRichEditor} from './ui/rich-editor.js';
import {templates} from './registry.js?v=138-sync-121a545';
import {createState} from './core/state.js?v=sync-121a545';
import {syncRole,resolveRoles} from './core/role-sync.js?v=sync-121a545';
import {renderFields} from './ui/fields.js';
import {icon} from './icons.js';
import {studioTools,renderTemplatePicker} from './ui/toolbox.js';
import {dollIcon} from './ui/doll-icons.js';
import {lastTemplate,rememberTemplate,readView,rememberView} from './core/preferences.js';
import {readSession,readDraft,selectDocument,writeDocument,storageMessage,preserveRoleBeforeErase} from './core/library.js?v=sync-121a545';
import {openLibrary} from './ui/library.js?v=sync-121a545';
import {openCharacters} from './ui/characters.js?v=sync-121a545';
const $=id=>document.getElementById(id);
const studio=$('studio'),stage=$('stage'),paper=$('paper'),wrap=$('paper-wrap'),sheet=$('sheet'),content=$('sheet-content'),dock=$('dock');
let template,state,panel='',trail=[],zoom=1,immersive=false,exitTimer,layoutFrame=0,toastTimer;
let guideVisible=false,guideTimer=0;
let viewTimer=0,pendingView=null,previewOrigin=null,viewSerial=0;
const panelHistory=[];
let activeDocument=null,switching=false,activeStorage=null;
function syncLibraryButton(){
 const button=$('work-library');
 button.dataset.linked=String(!!activeDocument&&!activeDocument.draft);
 const title=activeDocument&&!activeDocument.draft?'作品库 · '+activeDocument.name:'打开作品库';
 button.title=title;button.setAttribute('aria-label',title);
}
function blankDocument(item){
 const d=JSON.parse(JSON.stringify(item.defaults));
 const clear=keys=>{for(const key of keys)if(typeof d[key]==='string')d[key]='';};
 clear(['body','bodyHtml']);
 if(item.id==='notes')clear(['notesTitle']);
 if(item.id==='translate')clear(['sourceText','sourceHtml','resultText','resultHtml']);
 if(item.id==='tweet'){d.media=[];d.comments=[];d.commentsEnabled=false;}
 if(item.id==='wiki'){d.blocks=[];d.sources=[];d.cover='';d.entryId='';}
 if(item.id==='douban'){
  clear(['title','year','meta','body','bodyHtml','image','avatar']);
  if(d.other)for(const key of ['title','year','meta','body','bodyHtml','image','avatar'])if(typeof d.other[key]==='string')d.other[key]='';
 }
 if(item.id==='weread'){
  clear(['title','author','translator','description','cover','publisher']);d.reviews=[];d.tags=[];
 }
 return d;
}
function documentStorage(doc){
 let current=doc;
 let keepPrevious=true;
 return {
  data:doc.data,work:!doc.draft,
  adopt(next){if(next?.id===current.id)current=next;},
  async save(snapshot){
   try{
    const next=await writeDocument(current,snapshot,keepPrevious);
    keepPrevious=false;current=next;
    if(activeDocument?.id===next.id){activeDocument=next;syncLibraryButton();}
   }catch(error){throw new Error(storageMessage(error));}
  }
 };
}
async function flushBeforeSwitch(){
 if(rich.composing){toast('请先完成当前文字输入');return false;}
 if(rich.active)rich.finish();
 if(!state)return true;
 const ok=await state.flush();
 if(!ok)toast('当前内容未能保存，已暂停切换');
 return ok;
}
function showLibrary(filter=template?.id||'all'){
 if(switching||immersive||openingExport||!state||document.querySelector('dialog[open]'))return;
 if(rich.composing){toast('请先完成当前文字输入');return;}
 if(rich.active)rich.finish();
 document.activeElement?.blur();setGuide(false);closeSheet();
 openLibrary({
  templates,template:()=>template,data:()=>state.data,
  currentId:()=>activeDocument&&!activeDocument.draft?activeDocument.id:'',
  metadata:doc=>{if(doc?.id===activeDocument?.id){activeDocument=doc;syncLibraryButton();}},
  blank:blankDocument,flush:flushBeforeSwitch,toast,
  storageReady:()=>!!activeDocument,
  saveView:saveWorkspaceView,
  currentName:()=>activeDocument&&!activeDocument.draft?activeDocument.name:'',
  open:doc=>activate(templates.get(doc.template),doc,true),
  returnDraft:async()=>{const draft=await readDraft(template.id);return activate(template,draft,true);}
 },filter);
}

function viewPosition(){
 const area=paper.querySelector('[data-page-scroll]');
 return {top:Math.max(0,stage.scrollTop),left:Math.max(0,stage.scrollLeft),inner:Math.max(0,area?.scrollTop||0)};
}
function saveWorkspaceView(){
 clearTimeout(viewTimer);viewTimer=0;
 if(!template||!state)return;
 const stored=readView(template.id);
 const position=immersive&&previewOrigin?previewOrigin:pendingView?.id===template.id?pendingView.position:studio.classList.contains('rich-focus')?stored:viewPosition();
 const rawHeight=parseFloat(sheet.style.getPropertyValue('--type-height'));
 rememberView(template.id,{zoom,top:position.top,left:position.left,inner:position.inner,tab:typeTab.index,height:Number.isFinite(rawHeight)?rawHeight:stored.height});
}
function queueWorkspaceView(){
 if(!template||immersive||pendingView||studio.classList.contains('rich-focus'))return;
 clearTimeout(viewTimer);viewTimer=setTimeout(saveWorkspaceView,450);
}
function cancelViewRestore(){
 if(!pendingView)return;
 viewSerial++;pendingView=null;
}
function restoreWorkspaceView(position){
 const serial=++viewSerial;
 const id=template.id;
 pendingView={id,position};
 const start=performance.now();let stable=0,last='';
 const apply=()=>{
  if(serial!==viewSerial||template.id!==id||immersive||!pendingView)return;
  const inner=paper.querySelector('[data-page-scroll]');
  stage.scrollTop=position.top;stage.scrollLeft=position.left;
  if(inner)inner.scrollTop=position.inner;
  const signature=[stage.scrollHeight,stage.scrollWidth,inner?.scrollHeight||0,paper.offsetHeight].join('/');
  stable=signature===last?stable+1:0;last=signature;
  const ready=Array.from(paper.querySelectorAll('img')).every(img=>img.complete||img.loading==='lazy');
  const fontsReady=!document.fonts||document.fonts.status!=='loading';
  if((ready&&fontsReady&&stable>=3)||performance.now()-start>3500){pendingView=null;return;}
  setTimeout(()=>requestAnimationFrame(apply),90);
 };
 requestAnimationFrame(()=>requestAnimationFrame(apply));
}
function setWorkspaceZoom(value){
 cancelViewRestore();
 const previous=zoom;
 const next=Math.max(.5,Math.min(1.5,Math.round(value*10)/10));
 if(previous===next&&next!==1)return;
 const owner=state;
 const centerX=stage.scrollLeft+stage.clientWidth/2;
 const centerY=stage.scrollTop+stage.clientHeight/2;
 zoom=next;requestLayout();
 requestAnimationFrame(()=>{
  if(owner!==state||immersive||zoom!==next)return;
  stage.scrollLeft=next===1?0:Math.max(0,centerX*next/previous-stage.clientWidth/2);
  stage.scrollTop=Math.max(0,centerY*next/previous-stage.clientHeight/2);
  queueWorkspaceView();
 });
}

function setGuide(value){
 clearTimeout(guideTimer);
 guideVisible=!!value&&!immersive&&!rich.active;
 studio.classList.toggle('show-edit-guide',guideVisible);
 const guide=$('edit-guide');
 guide.setAttribute('aria-pressed',String(guideVisible));
 guide.setAttribute('aria-label',guideVisible?'隐藏可编辑区域':'显示可编辑区域');
 guide.title=guideVisible?'隐藏可编辑区域':'显示可编辑区域';
 if(guideVisible)guideTimer=setTimeout(()=>setGuide(false),8000);
}
function showIntro(){
 const key='rabbit_lab_atelier_intro_v1';
 try{if(localStorage.getItem(key))return;}catch{return;}
 setTimeout(()=>{
  if(immersive||panel||rich.active||openingExport||document.getElementById('lab-export-dialog'))return;
  toast('轻点作品中的文字或图片即可编辑');
  try{localStorage.setItem(key,'1');}catch{}
 },750);
}
function saveStatus(text){
 const node=$('save-status');
 const failed=/失败|未能|暂存内存/.test(text);
 node.classList.toggle('save-error',failed);
 node.classList.toggle('saving',text.includes('正在'));
 node.textContent=failed?text:text.includes('正在')?'保存中':text.includes('作品')?'作品已保存':text.includes('恢复')?'已恢复':text.includes('保存')?'已保存':'本机草稿';
 node.title=text;
}
function syncHistoryPosition(){
 const actions=$('history-actions');
 const top=!!panel||studio.classList.contains('rich-active')||studio.classList.contains('typing');
 const host=$(top?'history-top':'history-bottom');
 if(actions&&host&&actions.parentElement!==host)host.append(actions);
}
function syncQuickAppearance(){
 const data=state.data;
 const theme=$('quick-theme'),colors=$('quick-colors');
 const hasTheme=typeof template.defaults.dark==='boolean';
 const hasColors=template.id==='translate'&&typeof template.defaults.native==='boolean';
 theme.hidden=!hasTheme;colors.hidden=!hasColors;
 if(hasTheme){
  for(const b of theme.querySelectorAll('button'))b.setAttribute('aria-pressed',String((b.dataset.dark==='true')===data.dark));
 }
 if(hasColors){
  for(const b of colors.querySelectorAll('button'))b.setAttribute('aria-pressed',String((b.dataset.native==='true')===data.native));
 }
 $('workspace-quick').hidden=!hasTheme&&!hasColors&&!template.modes;
}
function quickAppearance(key,value){
 if(!state||!template||immersive||openingExport)return;
 if(rich.composing){toast('请先完成当前文字输入');return;}
 if(typeof template.defaults[key]!=='boolean'||state.data[key]===value)return;
 if(key==='native'&&template.id!=='translate')return;
 if(rich.active)rich.finish();
 document.activeElement?.blur();setGuide(false);
 const refresh=panel==='appearance';
 change(key,value,false);
 if(refresh)drawPanel();
}
function syncModes(){
 syncQuickAppearance();
 const host=$('template-modes');const modes=template?.modes;
 if(!modes){host.hidden=true;host.replaceChildren();delete host.dataset.owner;return;}
 host.hidden=false;
 if(host.dataset.owner!==template.id||host.childElementCount!==modes.items.length){
  host.replaceChildren();host.dataset.owner=template.id;
  for(const [value,label] of modes.items){
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.onclick=()=>{
    if(immersive||rich.composing||openingExport)return;
    if(template.modes!==modes||state.data[modes.key]===value)return;
    if(rich.active)rich.finish();
    document.activeElement?.blur();setGuide(false);closeSheet();
    modes.select({read:()=>state.data,patch:values=>state.patch(values),toast},value);
    typeTab.index=0;draw();stage.scrollTop=0;stage.scrollLeft=0;
    const area=paper.querySelector('[data-page-scroll]');if(area)area.scrollTop=0;
   };
   host.append(b);
  }
 }
 Array.from(host.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(modes.items[i][0]===state.data[modes.key])));
}
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800);}
const rich=createRichEditor({
 data:()=>state.data,immersive:()=>immersive,closeSheet,openPanel,draw,toast,viewport,layout:requestLayout,
 save:(body,html,merge,textKey,htmlKey)=>{state.setBody(body,html,merge,textKey,htmlKey);$('undo').disabled=!state.canUndo;$('redo').disabled=!state.canRedo;},
 richFields:()=>template?.richFields||null,
 richExtension:()=>template?.richExtension||null,
 addWikiSource:item=>{
  if(template?.id!=='wiki'||!state||!item?.id)return false;
  const changed=state.patch({sources:[...state.data.sources,item]});
  if(changed){$('undo').disabled=!state.canUndo;$('redo').disabled=!state.canRedo;}
  return changed;
 },
 refreshRich:()=>{if(typeof template?.refreshRich==='function')template.refreshRich(paper.firstElementChild);},
 openRichType:key=>{
  const fields=template?.richFields;
  const config=typeof fields==='function'?fields(key,state.data):fields?.[key];
  if(Number.isInteger(config?.typeTab))typeTab.index=config.typeTab;
  openPanel('typography',false,config?key:'');
 }
});
function layout(){
 layoutFrame=0;
 if(!stage.clientWidth||!template||!state)return;
 const space=stage.clientWidth-(immersive?0:28);
 const scale=Math.min(1,Math.max(1,space)/template.width)*(immersive?1:zoom);
 paper.style.width=template.width+'px';paper.style.transform='scale('+scale+')';
 if(immersive)$('preview-scale').textContent=Math.round(scale*100)+'%';
 wrap.style.width=Math.ceil(template.width*scale)+'px';wrap.style.height=Math.ceil(paper.offsetHeight*scale)+'px';
 $('zoom-value').textContent=Math.round(zoom*100)+'%';$('zoom-out').disabled=zoom<=0.5;$('zoom-in').disabled=zoom>=1.5;
 if(panel==='page'){
  const dimensions=content.querySelector('[data-canvas-dimensions]');
  if(dimensions){const size=template.width+' × '+Math.round(paper.offsetHeight)+' px';if(dimensions.textContent!==size)dimensions.textContent=size;}
 }
 revealBody();
}
function requestLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layout);}
const typeTab={index:0};
bindGrip($('sheet-grip'),sheet,studio,requestLayout);
function revealBody(){
 if(panel!=='typography'||!stage.clientHeight)return;
 const bodies=Array.from(paper.querySelectorAll('[data-edit=body]'));
 const body=bodies.find(n=>panelDetail&&n.dataset.field===panelDetail)||bodies[0];if(!body)return;
 const a=body.getBoundingClientRect(),b=stage.getBoundingClientRect();
 if(a.bottom<b.top+12||a.top>b.bottom-32)stage.scrollTop+=a.top-b.top-12;
 else if(a.height<=b.height-24){if(a.bottom>b.bottom-12)stage.scrollTop+=a.bottom-b.bottom+12;else if(a.top<b.top+12)stage.scrollTop+=a.top-b.top-12;}
}
function markSelection(){
 paper.querySelectorAll('[data-edit]').forEach(node=>{
  const match=node.dataset.edit===(panel==='typography'?'body':panel);
  const precise=!panelDetail||!node.dataset.field||node.dataset.field===panelDetail;
  node.classList.toggle('selected',!immersive&&match&&precise&&!node.hidden);
 });
 const current=trail[0]||panel;
 const group=template?.panelGroups?.[current]||current;
 dock.querySelectorAll('button').forEach(node=>{
  const active=node.dataset.panel===group;
  node.classList.toggle('active',active);node.setAttribute('aria-pressed',String(active));
 });
 $('current-template').setAttribute('aria-expanded',String(panel==='templates'));
 studio.classList.toggle('sheet-open',!!panel);
 syncHistoryPosition();
}
let renderedTemplate=null;
function draw(){
 if(rich.active)return;
 const previous=renderedTemplate===template?paper.querySelector('[data-page-scroll]'):null;
 const scrollTop=previous?.scrollTop||0;
 template.render(paper,state.data);
 renderedTemplate=template;
 syncModes();
 const next=paper.querySelector('[data-page-scroll]');
 if(next&&scrollTop)next.scrollTop=scrollTop;
 rich.prepare();
 $('undo').disabled=!state.canUndo;$('redo').disabled=!state.canRedo;
 markSelection();requestLayout();
}
function change(key,value,merge){state.set(key,value,merge);draw();}
let panelDetail='';
let fitFrame=0,manualSheet=false,gripPending=false,gripStartY=0,gripMoved=false;
const sheetGrip=$('sheet-grip');
const sheetHint=document.createElement('button');
sheetHint.type='button';sheetHint.id='sheet-more-hint';sheetHint.hidden=true;
sheetHint.setAttribute('aria-label','向下滚动查看更多设置');
sheetHint.innerHTML='<span>下滑查看更多</span>'+icon('down');
sheet.append(sheetHint);
function autoSheetEnabled(){
 return !!panel&&panel!=='typography'&&panel!=='components'&&panel!=='templates'&&!sheet.hidden;
}
function updateSheetHint(){
 const more=!!panel&&!sheet.hidden&&panel!=='typography'&&content.clientHeight>0&&content.scrollHeight-content.clientHeight-content.scrollTop>8&&!studio.classList.contains('typing');
 sheetHint.hidden=!more;
}
function fitSheet(){
 fitFrame=0;
 if(!panel||sheet.hidden)return;
 if(autoSheetEnabled()&&!manualSheet&&!gripPending){
  const typing=studio.classList.contains('typing');
  const available=studio.clientHeight;
  const fixed=studio.querySelector('.topbar').offsetHeight+studio.querySelector('.workspace-label').offsetHeight+dock.offsetHeight;
  const reserve=typing?38:Math.min(105,Math.round(available*.15));
  const limit=Math.max(120,Math.floor(Math.min(available*(typing ? .78 : .70),available-fixed-reserve)));
  const height=limit+'px';
  if(sheet.style.getPropertyValue('--fit-limit')!==height)sheet.style.setProperty('--fit-limit',height);
  sheet.classList.add('fit-content-sheet');
  const chrome=sheetGrip.offsetHeight+sheet.querySelector('.sheet-head').offsetHeight;
  const children=Array.from(content.children).filter(node=>!node.hidden&&node.getClientRects().length);
  if(children.length){
   const styles=getComputedStyle(content);
   const first=children[0].getBoundingClientRect();
   const last=children[children.length-1].getBoundingClientRect();
   const before=parseFloat(getComputedStyle(children[0]).marginTop)||0;
   const after=parseFloat(getComputedStyle(children[children.length-1]).marginBottom)||0;
   const padding=(parseFloat(styles.paddingTop)||0)+(parseFloat(styles.paddingBottom)||0);
   const measured=Math.ceil(last.bottom-first.top+before+after+padding+chrome+2);
   const wanted=Math.min(limit,Math.max(chrome+44,measured))+'px';
   if(sheet.style.getPropertyValue('--fit-height')!==wanted)sheet.style.setProperty('--fit-height',wanted);
  }else sheet.style.removeProperty('--fit-height');
 }else if(!gripPending)sheet.classList.remove('fit-content-sheet');
 updateSheetHint();requestLayout();
}
function queueSheetFit(){if(!fitFrame&&panel&&!sheet.hidden)fitFrame=requestAnimationFrame(fitSheet);}
function resetSheetFit(){
 if(fitFrame)cancelAnimationFrame(fitFrame);fitFrame=0;manualSheet=false;gripPending=false;gripMoved=false;
 sheet.classList.remove('fit-content-sheet');sheet.style.removeProperty('--fit-limit');sheet.style.removeProperty('--fit-height');sheet.style.removeProperty('--editor-height');sheetHint.hidden=true;
}
sheetHint.onclick=()=>{
 content.scrollBy({top:Math.max(90,content.clientHeight*.7),behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
};
content.addEventListener('scroll',updateSheetHint,{passive:true});
content.addEventListener('input',queueSheetFit);content.addEventListener('change',queueSheetFit);
content.addEventListener('load',queueSheetFit,true);
if(window.ResizeObserver){
 const sheetObserver=new ResizeObserver(()=>queueSheetFit());
 sheetObserver.observe(content);sheetObserver.observe(studio);
}
if(window.MutationObserver){
 const sheetChanges=new MutationObserver(()=>queueSheetFit());
 sheetChanges.observe(content,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open']});
}
sheetGrip.addEventListener('pointerdown',e=>{
 if(!autoSheetEnabled()||manualSheet)return;
 gripPending=true;gripMoved=false;gripStartY=e.clientY;
},true);
sheetGrip.addEventListener('pointermove',e=>{
 if(!gripPending||gripMoved||Math.abs(e.clientY-gripStartY)<4)return;
 gripMoved=true;manualSheet=true;sheet.classList.remove('fit-content-sheet');
},true);
function finishSheetGrip(){
 if(!gripPending)return;gripPending=false;queueSheetFit();
}
window.addEventListener('pointerup',finishSheetGrip,true);window.addEventListener('pointercancel',finishSheetGrip,true);
sheetGrip.addEventListener('click',()=>{
 if(!autoSheetEnabled())return;manualSheet=true;gripPending=false;sheet.classList.remove('fit-content-sheet');queueSheetFit();
},true);

function closeSheet(){resetSheetFit();panel='';panelDetail='';trail=[];panelHistory.length=0;sheet.hidden=true;sheet.classList.remove('type-open');content.replaceChildren();markSelection();requestLayout();}
function drawPanel(){
 if(!panel)return;
 sheet.classList.toggle('type-open',panel==='components'||!!template.panels[panel]?.expandable||(panel==='typography'&&!!template.panels[panel]?.tabs));sheet.hidden=false;content.scrollTop=0;
 sheet.classList.toggle('fit-content-sheet',autoSheetEnabled()&&!manualSheet);sheetHint.hidden=true;
 $('sheet-back').innerHTML=icon(trail.length?'back':'close');
 $('sheet-back').setAttribute('aria-label',trail.length?'返回上一级':'关闭面板');
 $('sheet-done').hidden=!trail.length&&(panel==='templates'||panel==='components');
 sheet.dataset.panel=panel;
 if(panel==='components')sheet.style.removeProperty('--components-height');
 if(panel==='templates'){
  $('sheet-title').textContent='选择模板';
  renderTemplatePicker(content,templates.values(),template,item=>{if(item!==template)activate(item);else closeSheet();});
 }else{
  const config=template.panels[panel];if(!config){closeSheet();return;}
  $('sheet-title').textContent=panel==='page'?'画布':config.title;
  if(config.render){
   const owner=state;
   const host=document.createElement('div');
   content.replaceChildren(host);
   const current=()=>owner===state&&host.isConnected&&content.contains(host);
   config.render(host,{
    detail:panelDetail,
    read:()=>owner.data,
    change:(key,value,merge=false)=>{if(current())change(key,value,merge);},
    patch:(values,refresh=true)=>{
     if(!current())return false;
     const changed=owner.patch(values);
     if(changed)draw();
     if(refresh){const top=content.scrollTop;drawPanel();content.scrollTop=top;}
     return changed;
    },
    open:(key,detail='')=>{if(current())openPanel(key,true,detail);},
    back:()=>{if(current())$('sheet-back').click();},
    refresh:()=>{if(current()){const top=content.scrollTop;drawPanel();content.scrollTop=top;}},
    current,toast
   });
  }
  else if(config.tabs){
   renderTypography(content,config,template.defaults,()=>state.data,change,typeTab);
   if(panel==='typography'&&template.richFields&&typeof template.richFields!=='function'){
    const syncRichTab=()=>{
     const entry=Object.entries(template.richFields).find(([,item])=>item.typeTab===typeTab.index);
     if(entry)panelDetail=entry[0];
     markSelection();requestLayout();
    };
    content.querySelector('.type-tabs')?.addEventListener('click',syncRichTab);
    syncRichTab();
   }
  }
  else renderFields(content,config.fields,state.data,change,key=>openPanel(key,true));
 }
 if(panel==='components'){
  const toolbox=content.querySelector('.atelier-toolbox');
  if(toolbox){
   const styles=getComputedStyle(content);
   const padding=(parseFloat(styles.paddingTop)||0)+(parseFloat(styles.paddingBottom)||0);
   const required=Math.ceil(toolbox.getBoundingClientRect().height+padding+$('sheet-grip').offsetHeight+sheet.querySelector('.sheet-head').offsetHeight+2);
   if(required>0)sheet.style.setProperty('--components-height',required+'px');
  }
 }
 markSelection();fitSheet();queueSheetFit();requestLayout();
}
function openPanel(key,nested=false,field=''){
 if(immersive||switching)return;
 if(key==='library'){showLibrary(field||template.id);return;}
 setGuide(false);
 if(rich.composing)return;
 if(key==='focusBody'){rich.openFocus(field);return;}
 const richKey=template.panels[key]?.richKey;
 if(richKey){rich.open(richKey);return;}
 if(key==='typography')document.activeElement?.blur();
 if(key==='body'){rich.open(field);return;}
 if(rich.active)rich.finish();
 if(immersive)return;
 if(nested&&panel&&panel!==key){
  trail.push(panel);
  panelHistory.push({key:panel,detail:panelDetail,top:content.scrollTop});
 }else if(!nested){trail=[];panelHistory.length=0;}
 if(panel!==key||panelDetail!==field)resetSheetFit();
 panel=key;panelDetail=field;drawPanel();
 const target=field?Array.from(content.querySelectorAll('[id]')).find(node=>node.id==='field-'+field):null;
 if(target){
  const row=target.closest('.field')||target;
  const rect=row.getBoundingClientRect(),bounds=content.getBoundingClientRect();
  if(rect.bottom>bounds.bottom)content.scrollTop+=rect.bottom-bounds.bottom+8;
  else if(rect.top<bounds.top)content.scrollTop-=bounds.top-rect.top+8;
  row.classList.add('field-target');
  setTimeout(()=>row.classList.remove('field-target'),900);
 }
 requestAnimationFrame(()=>{
  const selected=Array.from(paper.querySelectorAll('.selected')).find(n=>panelDetail&&n.dataset.field===panelDetail)||paper.querySelector('.selected');if(!selected)return;
  const inner=selected.closest('[data-page-scroll]');
  if(inner&&inner.clientHeight){
   const rect=selected.getBoundingClientRect(),bounds=inner.getBoundingClientRect();
   const scale=bounds.height/inner.offsetHeight||1;
   if(rect.bottom<bounds.top+12||rect.top>bounds.bottom-25)inner.scrollTop+=(rect.top-bounds.top-12)/scale;
  }
  const a=selected.getBoundingClientRect(),b=stage.getBoundingClientRect();
  if(a.height>b.height-30){if(a.bottom<b.top||a.top>b.bottom-40)stage.scrollTop+=a.top-b.top-16;}
  else if(a.top<b.top+10)stage.scrollTop+=a.top-b.top-12;
  else if(a.bottom>b.bottom-10)stage.scrollTop+=a.bottom-b.bottom+12;
 });
}
async function activate(item,requested=null,fresh=false){
 if(!item||switching)return false;
 switching=true;studio.dataset.switching='true';
 const previousState=state,previousTemplate=template,previousDocument=activeDocument,previousStorage=activeStorage;
 let nextDocument=null,nextState=null,nextStorage=null;
 try{
  if(!await flushBeforeSwitch())return false;
  if(state)saveWorkspaceView();
  try{
   nextDocument=requested||await readSession(item.id);
   if(!nextDocument||nextDocument.template!==item.id||nextDocument.trashed)throw new Error('作品资料不可用');
   nextStorage=documentStorage(nextDocument);
   nextState=createState(item.id,item.defaults,text=>{if(state===nextState)saveStatus(text);},item.normalize,nextStorage);
   await selectDocument(nextDocument);
  }catch(error){
   if(previousState){toast('载入失败，已保留当前内容');return false;}
   if(requested)throw error;
   nextDocument=null;nextStorage=null;
   nextState=createState(item.id,item.defaults,saveStatus,item.normalize);
   toast('作品库暂不可用，正在使用旧版草稿');
  }
  if(['tweet','weread','douban','wiki'].includes(item.id)){
   try{
    const initial=nextState.data;
    const resolved=await resolveRoles(item.id,initial);
    if(resolved!==initial)nextState.rebase(snapshot=>snapshot===initial?resolved:snapshot);
   }catch{toast('角色库暂不可用，已保留作品中的人物资料');}
  }
  cancelViewRestore();previewOrigin=null;
  template=item;state=nextState;activeDocument=nextDocument;activeStorage=nextStorage;
  syncLibraryButton();
 const remembered=readView(item.id);
 if(fresh){remembered.top=0;remembered.left=0;remembered.inner=0;}
 zoom=remembered.zoom;
 typeTab.index=remembered.tab;
 sheet.style.removeProperty('--type-height');
 if(remembered.height){
  const limit=Math.max(120,Math.min(studio.clientHeight*.68,studio.clientHeight-185));
  sheet.style.setProperty('--type-height',Math.min(limit,remembered.height)+'px');
 }
 if(paper.rabbitTranslateFontCleanup){paper.rabbitTranslateFontCleanup();delete paper.rabbitTranslateFontCleanup;}
 setGuide(false);
 if(activeDocument&&!activeDocument.draft)saveStatus('作品已恢复');
 else if(activeDocument?.data)saveStatus('本机草稿已恢复');
 else if(activeDocument)saveStatus('本机草稿');
 $('current-template').textContent=template.name;$('current-template').insertAdjacentHTML('beforeend',icon('down'));
 $('current-template').setAttribute('aria-label','当前模板：'+template.name+'，点击切换');
 dock.replaceChildren();
 for(const [key,label,symbol] of template.tools||studioTools){
  const button=document.createElement('button');button.type='button';button.dataset.panel=key;
  button.innerHTML=dollIcon(symbol)||icon(symbol);const caption=document.createElement('span');caption.textContent=label;button.append(caption);
  button.setAttribute('aria-controls','sheet');button.setAttribute('aria-pressed','false');
  button.onclick=()=>{if(panel===key)closeSheet();else openPanel(key);};dock.append(button);
 }
 closeSheet();draw();stage.scrollTop=0;stage.scrollLeft=0;
 rememberTemplate(template.id);
 if(remembered.top||remembered.left||remembered.inner)restoreWorkspaceView(remembered);
 return true;
 }catch(error){
  console.error(error);
  if(previousState&&previousTemplate){
   state=previousState;template=previousTemplate;activeDocument=previousDocument;activeStorage=previousStorage;syncLibraryButton();
   if(previousDocument){try{await selectDocument(previousDocument);}catch{}}
   $('current-template').textContent=template.name;$('current-template').insertAdjacentHTML('beforeend',icon('down'));
   closeSheet();draw();
  }
  toast('无法打开这份内容，原有资料已保留');return false;
 }finally{switching=false;delete studio.dataset.switching;}
}
function hidePreviewTools(){
 clearTimeout(exitTimer);$('preview-tools').hidden=true;
}
function revealExit(){
 clearTimeout(exitTimer);
 if(!immersive||document.getElementById('lab-export-dialog'))return;
 $('preview-tools').hidden=false;
 exitTimer=setTimeout(hidePreviewTools,2600);
}
let openingExport=false;
async function openImageExport(){
 if(switching||!state||openingExport||document.getElementById('lab-export-dialog'))return;
 setGuide(false);
 if(!['tweet','notes'].includes(template.id)&&!template.exportStyles?.length){toast('当前模板暂未接入图片导出');return;}
 if(rich.composing){toast('请先完成当前文字输入');return;}
 const owner=state;
 openingExport=true;
 $('export-image').disabled=true;$('preview-export').disabled=true;
 try{
  const {openExport}=await import('./export/index.js?v=1316');
  if(owner!==state)return;
  if(rich.composing){toast('请先完成当前文字输入');return;}
  if(rich.active)rich.finish();
  document.activeElement?.blur();
  if(panel)closeSheet();
  if(immersive)hidePreviewTools();
  await new Promise(resolve=>requestAnimationFrame(resolve));
  if(owner!==state||rich.active||rich.composing)return;
  openExport({paper,template,data:state.data,toast,appVersion:'13.16',onClose:()=>{
   if(immersive)revealExit();
   requestAnimationFrame(()=>{
    if(owner!==state||document.getElementById('lab-export-dialog')||rich.active||panel)return;
    const target=$(immersive?'preview-export':'export-image');
    if(target?.isConnected&&!target.disabled&&window.matchMedia('(pointer:fine)').matches){
     try{target.focus({preventScroll:true});}catch{}
    }
   });
  }});
 }catch(error){
  console.error(error);toast('导出功能加载失败，请刷新后重试');
  if(immersive)revealExit();
 }finally{
  openingExport=false;
  $('export-image').disabled=false;$('preview-export').disabled=false;
 }
}
function setPreview(value){
 if(value===immersive)return;
 setGuide(false);cancelViewRestore();
 if(rich.active)rich.finish();
 document.activeElement?.blur();
 if(value){previewOrigin=viewPosition();saveWorkspaceView();}
 closeSheet();immersive=value;studio.classList.toggle('immersive',value);rich.prepare();
 hidePreviewTools();
 if(value){revealExit();stage.scrollTop=0;stage.scrollLeft=0;}
 markSelection();requestLayout();
 if(!value&&previewOrigin){const position=previewOrigin;previewOrigin=null;restoreWorkspaceView(position);}
}
for(const [id,symbol] of Object.entries({undo:'undo',redo:'redo','zoom-in':'plus','zoom-out':'minus','edit-guide':'guide','preview-back':'back','preview-export':'download'}))$(id).innerHTML=dollIcon(symbol)||icon(symbol);
for(const b of $('quick-theme').querySelectorAll('button')){
 const dark=b.dataset.dark==='true';
 b.innerHTML=dollIcon(dark?'moon':'sun');
 b.onclick=()=>quickAppearance('dark',dark);
}
for(const b of $('quick-colors').querySelectorAll('button')){
 b.onclick=()=>quickAppearance('native',b.dataset.native==='true');
}
function openTemplates(){
 if(immersive||switching||!state)return;
 if(rich.composing){
  document.activeElement?.blur();
  requestAnimationFrame(()=>{
   if(rich.composing){toast('请先完成当前文字输入');return;}
   openPanel('templates');
  });
  return;
 }
 if(panel==='templates'){closeSheet();return;}
 openPanel('templates');
}
$('current-template').onclick=openTemplates;
$('sheet-done').onclick=()=>{document.activeElement?.blur();closeSheet();};
$('sheet-back').onclick=()=>{
 document.activeElement?.blur();
 if(!trail.length){closeSheet();return;}
 resetSheetFit();
 const previous=panelHistory.pop();panel=trail.pop();
 panelDetail=previous?.key===panel?previous.detail:'';
 drawPanel();
 if(previous?.key===panel){
  const owner=state,key=panel,detail=panelDetail;
  content.scrollTop=previous.top;
  requestAnimationFrame(()=>{if(owner===state&&panel===key&&panelDetail===detail)content.scrollTop=previous.top;});
 }
};
$('undo').onclick=()=>{if(rich.composing)return;if(rich.active)rich.finish(false);state.undo();draw();drawPanel();toast('已撤回');};
$('redo').onclick=()=>{if(rich.composing)return;if(rich.active)rich.finish(false);state.redo();draw();drawPanel();toast('已重做');};
$('preview').onclick=()=>{if(rich.composing){toast('请先完成当前文字输入');return;}setPreview(true);};
$('preview-back').onclick=()=>setPreview(false);
$('export-image').onclick=openImageExport;
$('preview-export').onclick=openImageExport;
$('preview-tools').addEventListener('pointerdown',()=>clearTimeout(exitTimer));
$('preview-tools').addEventListener('pointercancel',revealExit);
$('preview-tools').addEventListener('pointerup',()=>{if(immersive)revealExit();});
$('zoom-out').onclick=()=>setWorkspaceZoom(zoom-.1);
$('zoom-in').onclick=()=>setWorkspaceZoom(zoom+.1);
$('zoom-value').onclick=()=>setWorkspaceZoom(1);
$('edit-guide').onclick=()=>{
 if(rich.active||immersive)return;
 if(panel)closeSheet();
 setGuide(!guideVisible);
 if(guideVisible)toast('虚线区域可以直接点击编辑');
};
paper.addEventListener('pointerdown',()=>{if(guideVisible)setGuide(false);},{passive:true});
paper.addEventListener('focusin',()=>{if(guideVisible)setGuide(false);});
studio.addEventListener('pointerdown',cancelViewRestore,{capture:true,passive:true});
studio.addEventListener('wheel',cancelViewRestore,{capture:true,passive:true});
studio.addEventListener('keydown',cancelViewRestore,true);
stage.addEventListener('scroll',queueWorkspaceView,{passive:true});
paper.addEventListener('scroll',e=>{if(e.target?.hasAttribute?.('data-page-scroll'))queueWorkspaceView();},{capture:true,passive:true});
$('sheet-grip').addEventListener('pointerup',queueWorkspaceView);
$('sheet-grip').addEventListener('click',queueWorkspaceView);
content.addEventListener('click',e=>{if(e.target.closest('.type-tabs'))queueWorkspaceView();});
let startPoint=null;
stage.addEventListener('pointerdown',e=>{startPoint={x:e.clientX,y:e.clientY};},{passive:true});
stage.addEventListener('click',e=>{
 if(e.detail&&startPoint&&Math.hypot(e.clientX-startPoint.x,e.clientY-startPoint.y)>12)return;
 if(immersive){if($('preview-tools').hidden)revealExit();else hidePreviewTools();return;}
 const target=e.target.closest('[data-edit]');if(!target){if(rich.active)rich.finish();closeSheet();return;}
 const reviewHeader=template?.id==='weread'?e.target.closest('[data-review-profile]'):null;
 if(reviewHeader){
  const id=reviewHeader.dataset.reviewProfile;
  if(!id||!state.data.reviews.some(entry=>entry.id===id))return;
  const focusName=!!e.target.closest('[data-review-name]');
  openPanel('review',false,id);
  if(panel==='review'&&panelDetail===id){
   const input=content.querySelector('#field-name');
   if(input){
    content.scrollTop=0;
    if(focusName){try{input.focus({preventScroll:true});}catch{input.focus();}revealFocusedField();}
   }
  }
  return;
 }
 openPanel(target.dataset.edit,false,target.dataset.field||'');
});
function viewport(){
 const vv=window.visualViewport;
 const active=document.activeElement;
 const typing=!!active?.matches('#sheet input[type=text],#sheet input[type=number],#sheet textarea');
 const editingColor=!!active?.matches('#notes-palette input[type=text]');
 const richActive=studio.classList.contains('rich-active');
 const visibleHeight=vv?vv.height:window.innerHeight;
 const zoomed=!!(vv&&Math.abs(vv.scale-1)>.02);
 const keyboard=!!(richActive&&vv&&!zoomed&&window.innerHeight-vv.height>100);
 const compact=richActive&&visibleHeight<335;
 studio.classList.toggle('typing',typing);
 studio.classList.toggle('rich-keyboard',keyboard);
 studio.classList.toggle('rich-compact',compact);
 syncHistoryPosition();
 if(vv&&!zoomed){
  studio.style.height=Math.round(vv.height)+'px';
  studio.style.top=Math.max(0,Math.round(vv.offsetTop))+'px';
 }else{studio.style.height='';studio.style.top='';}
 requestLayout();
 if(panel)queueSheetFit();
 if(richActive&&!editingColor&&!zoomed)requestCaretReveal();
}
let fieldRevealFrame=0;
function revealFocusedField(){
 if(fieldRevealFrame)return;
 fieldRevealFrame=requestAnimationFrame(()=>{
  fieldRevealFrame=0;
  const active=document.activeElement;
  if(!active||!content.contains(active)||!active.matches('input[type=text],input[type=number],textarea,select'))return;
  if(window.visualViewport&&Math.abs(window.visualViewport.scale-1)>.02)return;
  const rect=active.getBoundingClientRect(),bounds=content.getBoundingClientRect();
  if(rect.height>bounds.height-16)return;
  if(rect.bottom>bounds.bottom-12)content.scrollTop+=rect.bottom-bounds.bottom+12;
  else if(rect.top<bounds.top+8)content.scrollTop+=rect.top-bounds.top-8;
 });
}
content.addEventListener('focusin',revealFocusedField);
window.visualViewport?.addEventListener('resize',revealFocusedField);
let caretFrame=0;
function requestCaretReveal(){
 if(caretFrame)return;
 caretFrame=requestAnimationFrame(()=>{
  caretFrame=0;
  if(!rich.active||rich.composing)return;
  if(window.visualViewport&&Math.abs(window.visualViewport.scale-1)>.02)return;
  const active=document.activeElement;
  if(!active?.isContentEditable)return;
  const selection=window.getSelection();
  if(!selection||!selection.rangeCount||!selection.isCollapsed)return;
  const range=selection.getRangeAt(0);
  if(!active.contains(range.startContainer))return;
  const area=active.closest('#rich-slot')||active.closest('#stage');
  if(!area||!area.clientHeight)return;
  let rect=range.getClientRects()[0];
  if(!rect||!rect.height){
   const block=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
   if(!block||block===active)return;
   rect=block.getBoundingClientRect();
   if(rect.height>area.clientHeight)return;
  }
  const pageScroll=active.closest('[data-page-scroll]');
  if(pageScroll&&pageScroll.clientHeight){
   const inner=pageScroll.getBoundingClientRect();
   const scale=inner.height/pageScroll.offsetHeight;
   if(scale>0){
    const margin=Math.min(12,inner.height*.1);
    const delta=rect.bottom>inner.bottom-margin?rect.bottom-inner.bottom+margin:rect.top<inner.top+margin?rect.top-inner.top-margin:0;
    if(delta){
     const before=pageScroll.scrollTop;
     pageScroll.scrollTop+=delta/scale;
     const moved=(pageScroll.scrollTop-before)*scale;
     rect={top:rect.top-moved,bottom:rect.bottom-moved};
    }
   }
  }
  const bounds=area.getBoundingClientRect();
  const margin=Math.min(15,area.clientHeight*.1);
  if(rect.bottom>bounds.bottom-margin)area.scrollTop+=rect.bottom-bounds.bottom+margin;
  else if(rect.top<bounds.top+margin)area.scrollTop-=bounds.top+margin-rect.top;
 });
}
document.addEventListener('selectionchange',requestCaretReveal);
document.addEventListener('input',requestCaretReveal);
document.addEventListener('compositionend',requestCaretReveal);
document.addEventListener('focusin',viewport);document.addEventListener('focusout',()=>requestAnimationFrame(viewport));
window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);
function refreshLiveContent(){
 if(switching||!template||!state||document.hidden||typeof template.tick!=='function')return;
 template.tick(paper,state.data);
}
setInterval(refreshLiveContent,1000);
document.addEventListener('visibilitychange',refreshLiveContent);
function flushCurrent(){if(!state)return;rich.flush();state.flush();saveWorkspaceView();}
window.addEventListener('pagehide',flushCurrent);document.addEventListener('visibilitychange',()=>{if(document.hidden)flushCurrent();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(immersive)setPreview(false);else if(rich.active)rich.finish();else closeSheet();}});
$('work-library').onclick=()=>showLibrary();
function refreshRoleView(){
 if(!state||!template||rich.active)return;
 draw();
 if(panel&&['account','comment','comments','review','reviews','user','blocks'].includes(panel)){
  const top=content.scrollTop;drawPanel();content.scrollTop=top;
 }
}
function roleChanged(role){
 if(!state||!role?.id||!['tweet','weread','douban','wiki'].includes(template.id))return;
 const id=template.id;
 const changed=state.rebase(snapshot=>syncRole(id,snapshot,role),true);
 if(changed||['account','comment','review','user','blocks'].includes(panel))refreshRoleView();
}
async function preserveBeforeErase(role){
 if(switching||!state||!activeDocument||!activeStorage)throw new Error('作品库暂不可用，已暂停永久删除');
 const owner=state,docId=activeDocument.id,id=template.id;
 if(!await flushBeforeSwitch())throw new Error('当前作品未能保存，已暂停删除');
 if(owner!==state||docId!==activeDocument?.id||owner.dirty)throw new Error('当前作品发生变化，请重试');
 const result=await preserveRoleBeforeErase(role,activeDocument);
 if(owner!==state||docId!==activeDocument?.id)throw new Error('当前作品已切换，请重新打开角色库');
 if(result.current){activeDocument=result.current;activeStorage.adopt(result.current);syncLibraryButton();}
 const changed=owner.rebase(snapshot=>syncRole(id,snapshot,role,true));
 if(changed||['account','comment','review','user','blocks'].includes(panel))refreshRoleView();
}
$('character-library').innerHTML=icon('profile');
$('character-library').onclick=()=>{
 if(!state||switching||immersive||openingExport||document.querySelector('dialog[open]'))return;
 if(rich.composing){toast('请先完成当前文字输入');return;}
 if(rich.active)rich.finish();
 document.activeElement?.blur();setGuide(false);
 openCharacters({toast,onRoleChange:roleChanged,beforeErase:preserveBeforeErase});
};
async function startWorkspace(){
 const item=lastTemplate(templates);
 const ok=await activate(item);
 if(!ok&&!state){
  const fallback=templates.values().next().value;
  if(fallback!==item)await activate(fallback);
 }
 viewport();if(state)showIntro();
}
startWorkspace().catch(error=>{console.error(error);toast('工作室启动失败，请刷新后重试');});
if(window.ResizeObserver){const observer=new ResizeObserver(requestLayout);observer.observe(paper);observer.observe(stage);}
if(document.fonts)document.fonts.ready.then(requestLayout);
if(document.fonts)document.fonts.addEventListener('loadingdone',requestLayout);
paper.addEventListener('load',requestLayout,true);
paper.addEventListener('error',requestLayout,true);