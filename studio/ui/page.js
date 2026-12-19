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
   const dimensions=document.createElement('div');dimensions.className='page-size-info';
   const sizeTitle=document.createElement('span');sizeTitle.textContent='当前画布尺寸';
   const sizeValue=document.createElement('output');sizeValue.dataset.canvasDimensions='';
   dimensions.append(sizeTitle,sizeValue);
   const buttons=[];
   function sync(){
    const auto=api.read().autoHeight===true;
    for(const {button,value} of buttons){
     button.setAttribute('aria-pressed',String(auto===value));
    }
    controls.hidden=auto;
    hint.textContent=auto?'高度随内容自动调整，适合导出完整长图。':'画布高度固定，超出部分可在画布内上下滑动。';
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
   container.append(heading,modes,controls,dimensions,hint);
   root.replaceChildren(container);sync();
  }
 };
}
