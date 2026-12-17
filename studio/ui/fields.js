import {icon} from '../icons.js';
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
export function renderFields(root,fields,data,change,open){
 root.replaceChildren();
 const values={...data};
 const conditionalFields=[];
 function syncVisibility(){
  for(const {node,condition} of conditionalFields){
   const visible=Object.entries(condition).every(([key,expected])=>Object.is(values[key],expected));
   node.hidden=!visible;
  }
 }
 function registerVisibility(node,field){
  if(field.visibleWhen&&typeof field.visibleWhen==='object'){
   conditionalFields.push({node,condition:field.visibleWhen});
  }
 }
 const applyChange=(key,value,merge=false)=>{
  values[key]=value;
  syncVisibility();
  change(key,value,merge);
 };
 for(const f of fields){
  if(f.type==='hint'){
   const hint=el('p','hint',f.label);
   registerVisibility(hint,f);
   root.append(hint);continue;
  }
  if(f.type==='link'){
   const button=el('button','action-row',f.label);
   button.type='button';
   button.insertAdjacentHTML('beforeend',icon('next'));
   button.onclick=()=>open(f.to);
   registerVisibility(button,f);
   root.append(button);continue;
  }
  const row=el('div','field');row.dataset.key=f.key;
  registerVisibility(row,f);
  const label=el('label','field-title',f.label);const id='field-'+f.key;label.htmlFor=id;
  if(f.type==='toggle'){
   const line=el('div','field-line');const input=el('input','switch');input.type='checkbox';input.id=id;input.checked=!!data[f.key];
   input.onchange=()=>{
    applyChange(f.key,input.checked);
    if(input.checked&&f.open)open(f.open);
   };
   line.append(label,input);row.append(line);
  }else if(f.type==='range'){
   const line=el('div','field-line');const stepper=el('div','stepper');const number=el('input');number.type='number';number.id=id;number.inputMode='decimal';
   const slider=el('input');slider.type='range';slider.setAttribute('aria-label',f.label);
   for(const input of [number,slider]){input.min=f.min;input.max=f.max;input.step=f.step;input.value=data[f.key];}
   let current=Number(data[f.key]);
   const presetButtons=[];
   function syncRange(){
    const span=Number(f.max)-Number(f.min);
    const ratio=span>0?Math.max(0,Math.min(1,(Number(slider.value)-Number(f.min))/span)):0;
    slider.style.setProperty('--range-fill',(ratio*100).toFixed(3)+'%');
    for(const [v,b] of presetButtons)b.setAttribute('aria-pressed',String(Math.abs(current-Number(v))<.0001));
   }
   const commit=(v,merge=false)=>{if(!Number.isFinite(v))return;current=Number(Math.min(f.max,Math.max(f.min,v)).toFixed(3));number.value=current;slider.value=current;syncRange();applyChange(f.key,current,merge);};
   const minus=el('button');minus.innerHTML=icon('minus');minus.setAttribute('aria-label','减小'+f.label);minus.onclick=()=>commit(current-f.step);
   const plus=el('button');plus.innerHTML=icon('plus');plus.setAttribute('aria-label','增大'+f.label);plus.onclick=()=>commit(current+f.step);
   let gesture=null;
   slider.onpointerdown=()=>{gesture=Symbol(f.key);};
   slider.onchange=slider.onpointercancel=slider.onblur=()=>{gesture=null;};
   slider.onkeydown=()=>{gesture=null;};
   slider.oninput=()=>commit(Number(slider.value),gesture||true);
   number.oninput=()=>{const v=number.valueAsNumber;if(Number.isFinite(v)&&v>=f.min&&v<=f.max){current=v;slider.value=v;syncRange();applyChange(f.key,v,true);}};
   number.onblur=()=>commit(Number.isFinite(number.valueAsNumber)?number.valueAsNumber:current,true);
   number.onkeydown=e=>{if(e.key==='Enter')number.blur();};
   stepper.append(minus,number,plus);line.append(label,stepper);row.append(line,slider);
   if(Number.isFinite(f.reset)){const reset=el('button','type-reset','恢复');reset.setAttribute('aria-label','恢复默认'+f.label);reset.onclick=()=>commit(f.reset);stepper.append(reset);}
   if(f.presets){
    const list=el('div','type-options');list.setAttribute('role','group');list.setAttribute('aria-label',f.label+'预设');
    for(const v of f.presets){const b=el('button','',String(v));b.type='button';b.onclick=()=>commit(v);presetButtons.push([v,b]);list.append(b);}
    row.append(list);
   }
   syncRange();
  }else{
   const input=el(f.type==='textarea'?'textarea':f.type==='select'?'select':'input');input.id=id;
   if(f.type==='select'){for(const [value,title] of f.options){input.add(new Option(title,value));}}else if(f.type==='text'){input.type='text';}
   input.value=data[f.key]??'';
   input.addEventListener(f.type==='select'?'change':'input',()=>applyChange(f.key,input.value,f.type!=='select'));
   row.append(label,input);
  }
  root.append(row);
 }
 syncVisibility();
}