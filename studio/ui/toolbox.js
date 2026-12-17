import {icon} from '../icons.js';

export const studioTools=[
 ['components','内容','contents'],
 ['typography','排版','type'],
 ['appearance','外观','appearance'],
 ['page','画布','canvas']
];

export function toolbox(groups){
 return {
  title:'内容',
  render(root,api){
   root.className='atelier-toolbox';
   const sections=typeof groups==='function'?groups(api.read()):groups;
   for(const [title,items] of sections){
    const section=document.createElement('section');
    section.className='atelier-group';
    if(title){
     const heading=document.createElement('h3');
     heading.textContent=title;section.append(heading);
    }
    const grid=document.createElement('div');
    grid.className='atelier-grid';
    grid.style.setProperty('--tool-count',String(Math.min(4,Math.max(1,items.length))));
    for(const [label,symbol,action,detail] of items){
     const button=document.createElement('button');
     button.type='button';button.className='atelier-tool';
     button.innerHTML=icon(symbol);
     const caption=document.createElement('span');caption.textContent=label;
     button.append(caption);
     button.onclick=()=>{
      if(!api.current())return;
      if(typeof action==='function')action(api);
      else api.open(action,detail||'');
     };
     grid.append(button);
    }
    section.append(grid);root.append(section);
   }
  }
 };
}

export function renderTemplatePicker(root,items,current,select){
 const grid=document.createElement('div');grid.className='atelier-templates';
 for(const item of items){
  const b=document.createElement('button');b.type='button';b.className='atelier-template';
  b.setAttribute('aria-pressed',String(item===current));
  const art=document.createElement('span');art.className='atelier-template-icon';art.innerHTML=icon(item.templateIcon||'page');
  const title=document.createElement('strong');title.textContent=item.name;
  const description=document.createElement('span');description.className='atelier-description';description.textContent=item.description||'';
  const mark=document.createElement('span');mark.className='atelier-check';if(item===current)mark.innerHTML=icon('check');
  b.append(art,title,description,mark);b.onclick=()=>select(item);grid.append(b);
 }
 root.replaceChildren(grid);
}
