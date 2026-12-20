import {getFont,closestWeight} from '../core/fonts.js';
import {renderFields} from './fields.js';
function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b;}
export function renderTypography(root,config,defaults,read,change,tab){
 const tabs=document.createElement('div'),body=document.createElement('div');tabs.className='type-tabs';body.className='type-body';root.replaceChildren(tabs,body);
 function show(index){
  tab.index=index;body.replaceChildren();root.scrollTop=0;
  Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  for(const f of config.tabs[index][1]){
   if(f.type==='range'){const box=document.createElement('div');box.className='type-range';renderFields(box,[{...f,reset:defaults[f.key]}],read(),change);body.append(box);continue;}
   const group=document.createElement('div'),head=document.createElement('div'),list=document.createElement('div');group.className='type-choice';head.className='type-caption';list.className='type-options';
   const isFont=f.key==='font';
   const isWeight=f.key==='weight';
   if(isFont||isWeight)list.classList.add('type-options-scroll');
   const font=getFont(read().font);
   const options=isWeight?f.options.filter(([v])=>font.weights.includes(Number(v))||v==='580'):f.options;
   if(isWeight&&font.weights.length===1){
    const value=font.weights[0];
    const weightLabel=f.options.find(([v])=>Number(v)===value)?.[1]||'固定';
    head.textContent=f.label;
    const note=document.createElement('p');note.className='type-weight-note';
    note.textContent='当前字体库仅提供'+weightLabel+'字重（'+value+'）';
    group.append(head,note);body.append(group);continue;
   }
   function pick(value){
    change(f.key,value,false);
    if(isFont){show(index);return;}
    sync();
   }
   function sync(){
    const selected=isWeight&&read().weight!=='580'?String(closestWeight(read().font,read().weight)):read()[f.key];
    Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(options[i][0]===selected)));
   }
   const reset=button('恢复',()=>pick(defaults[f.key]));reset.className='type-reset';reset.setAttribute('aria-label','恢复默认'+f.label);head.append(f.label,reset);
   for(const [value,label] of options){const b=button(label,()=>pick(value));if(isWeight)b.style.fontWeight=value;list.append(b);}
   sync();group.append(head,list);body.append(group);
   if(isFont||isWeight){
    const updateEdges=()=>{
     const max=list.scrollWidth-list.clientWidth;
     list.classList.toggle('has-left',max>2&&list.scrollLeft>2);
     list.classList.toggle('has-right',max>2&&list.scrollLeft<max-2);
    };
    const centerSelected=()=>{
     if(!list.isConnected)return;
     const selected=list.querySelector('[aria-pressed=true]');
     if(selected){const a=selected.getBoundingClientRect(),b=list.getBoundingClientRect();list.scrollLeft+=a.left-b.left-(b.width-a.width)/2;}
     updateEdges();
    };
    list.addEventListener('scroll',updateEdges,{passive:true});
    list.addEventListener('click',()=>requestAnimationFrame(centerSelected));
    requestAnimationFrame(centerSelected);
   }
  }
 }
 config.tabs.forEach(([label],i)=>tabs.append(button(label,()=>show(i))));show(config.tabs[tab.index]?tab.index:0);
}
export function bindGrip(grip,sheet,studio,layout){
 let drag=null,suppress=false;
 function setHeight(px){
  const components=sheet.dataset.panel==='components';
  const h=studio.clientHeight;
  const max=Math.max(120,Math.min(h*(components?.72:.68),h-(components?155:185)));
  const min=Math.min(max,156);
  const key=components?'--components-height':sheet.dataset.panel==='typography'?'--type-height':'--editor-height';
  sheet.style.setProperty(key,Math.max(min,Math.min(max,px))+'px');layout();
 }
 grip.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;suppress=false;drag={id:e.pointerId,y:e.clientY,h:sheet.offsetHeight};grip.setPointerCapture(e.pointerId);};
 grip.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const delta=drag.y-e.clientY;if(!suppress&&Math.abs(delta)<4)return;suppress=true;setHeight(drag.h+delta);};
 grip.onlostpointercapture=grip.onpointercancel=grip.onpointerup=()=>{drag=null;};
 grip.onclick=e=>{if(suppress&&e.detail){suppress=false;return;}setHeight(sheet.offsetHeight>studio.clientHeight*.46?190:studio.clientHeight*.6);};
}
