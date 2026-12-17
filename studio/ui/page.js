import {renderFields} from './fields.js';

export function applyPageHeight(page,scrollArea,data){
 if(data.autoHeight===true)return;
 const height=Number(data.height);
 if(!Number.isFinite(height)||height<=0)return;
 page.classList.add('page-fixed-height');
 page.style.height=height+'px';
 scrollArea.dataset.pageScroll='';
}

export function createPagePanel({min=320,max=1600,step=10,presets=[430,600,780,932]}={}){
 return {
  title:'页面',
  render(root,api){
   const container=document.createElement('div');
   container.className='page-controls';
   const heading=document.createElement('div');
   heading.className='field-title';heading.textContent='页面高度';
   const modes=document.createElement('div');modes.className='page-modes';
   modes.setAttribute('role','group');modes.setAttribute('aria-label','页面高度模式');
   const controls=document.createElement('div');controls.className='page-height-controls';
   const hint=document.createElement('p');hint.className='hint page-height-hint';
   const buttons=[];
   function sync(){
    const auto=api.read().autoHeight===true;
    for(const {button,value} of buttons){
     button.setAttribute('aria-pressed',String(auto===value));
    }
    controls.hidden=auto;
    hint.textContent=auto?'页面随内容自动伸缩，适合截完整长图。':'画布保持设定高度，超出的内容在画布内上下滑动。';
   }
   for(const [label,value] of [['适应内容',true],['固定高度',false]]){
    const button=document.createElement('button');
    button.type='button';button.textContent=label;
    button.onclick=()=>{
     if(!api.current()||(api.read().autoHeight===true)===value)return;
     api.change('autoHeight',value,false);sync();
    };
    buttons.push({button,value});modes.append(button);
   }
   renderFields(controls,[{
    type:'range',key:'height',label:'画布高度 · px',min,max,step,
    presets:presets.filter(v=>v>=min&&v<=max)
   }],api.read(),api.change);
   container.append(heading,modes,controls,hint);
   root.replaceChildren(container);sync();
  }
 };
}
