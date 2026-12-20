import {el,btn,actions,hint,field,fields,text,toggle,range,select,move,locate,colorField,imageControl,paintCover} from './common.js';
import {uid,names,newBlock,clamp,revisionText,sourceLabel} from './model.js';
import {smallRich,summary} from './rich.js';
import {characterPicker} from '../../studio/ui/characters.js?v=sync-121a545';
import {localWikiRoleEdit} from '../../studio/core/role-sync.js?v=sync-121a545';
export function basicPanel(root,api){
 const d=api.read();root.className='wk-editor';
 const box=fields(root,[text('title','词条标题 · 这篇文章介绍的对象'),text('subtitle','引言 · 用一句话介绍它')],d,api.change);
 box.querySelector('#field-title').placeholder='例如：兔';box.querySelector('#field-subtitle').placeholder='例如：兔形目的一科哺乳动物';
 const note=smallRich(root,api,'顶注 · 正文上方的补充说明',d.disambiguation,v=>api.change('disambiguation',v),'例如：关于其他同名条目，请参见……');note.id='field-disambiguation';
 root.append(hint('没有需要补充的说明，顶注留空即可。'));
 fields(root,[toggle('showPencil','显示维基编辑铅笔')],d,api.change);
}
export function topPanel(root,api){
 const box=fields(root,[select('language','顶栏样式',[['zh','中文维基百科'],['en','English Wikipedia']]),select('interfaceLanguage','固定文字语言',[['zh','中文'],['en','English']]),text('searchText','搜索框文字')],api.read(),api.change);
 box.querySelector('#field-searchText').placeholder='留空自动显示默认搜索文字';
}
export function coverPanel(root,api){
 root.className='wk-editor';const d=api.read();
 if(d.cover){
  const frame=el('div','wk-crop');const img=el('img');img.src=d.cover;img.alt='头图构图';img.draggable=false;frame.append(img);root.append(frame);paintCover(img,d.coverCrop);
  const update=(crop,merge)=>{if(!api.current())return;api.change('coverCrop',crop,merge);paintCover(img,crop);};
  const controls=fields(root,[{...range('zoom','头图缩放',1,3,.05),reset:1}],d.coverCrop,(k,v,m)=>update({...api.read().coverCrop,zoom:v},m));
  const pointers=new Map();let gesture=null;
  function begin(){
   if(!pointers.size||!img.naturalWidth){gesture=null;return;}
   const [a,b]=Array.from(pointers.values());const c=api.read().coverCrop;const rect=frame.getBoundingClientRect();const k=Math.max(rect.width/img.naturalWidth,rect.height/img.naturalHeight);
   gesture={c,rect,iw:img.naturalWidth*k,ih:img.naturalHeight*k,x:(b?(a.x+b.x)/2:a.x)-rect.left,y:(b?(a.y+b.y)/2:a.y)-rect.top,dist:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,group:Symbol('wiki-crop')};
  }
  frame.onpointerdown=e=>{if(pointers.size>=2)return;frame.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});begin();};
  frame.onpointermove=e=>{
   if(!gesture||!pointers.has(e.pointerId)||!api.current())return;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const [a,b]=Array.from(pointers.values());const g=gesture;
   const px=(b?(a.x+b.x)/2:a.x)-g.rect.left,py=(b?(a.y+b.y)/2:a.y)-g.rect.top;
   const z=b&&g.dist?clamp(g.c.zoom*Math.hypot(a.x-b.x,a.y-b.y)/g.dist,1,3,1):g.c.zoom;
   const dx=g.iw*z-g.rect.width,dy=g.ih*z-g.rect.height;
   const x=dx>.5?clamp(((g.x+(g.iw*g.c.zoom-g.rect.width)*g.c.x/100)*z/g.c.zoom-px)*100/dx,0,100,50):50;
   const y=dy>.5?clamp(((g.y+(g.ih*g.c.zoom-g.rect.height)*g.c.y/100)*z/g.c.zoom-py)*100/dy,0,100,50):50;
   update({x,y,zoom:z},g.group);
   for(const input of controls.querySelectorAll('input'))input.value=String(Math.round(z*100)/100);
  };
  const end=e=>{if(!pointers.delete(e.pointerId))return;if(pointers.size)begin();else{gesture=null;if(api.current())api.refresh();}};
  frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=end;
  root.append(btn('恢复居中',()=>api.patch({coverCrop:{x:50,y:50,zoom:1}})),hint('单指拖动，双指或滑块缩放。画布按 430 × 210 的比例显示。'));
 }
 imageControl(root,api,{value:d.cover,label:'头图',maxSize:1500,thumb:false,save:src=>api.patch({cover:src,coverCrop:{x:50,y:50,zoom:1}})});
}
export function footerPanel(root,api){
 const d=api.read();const box=fields(root,[toggle('showFooter','显示维基页脚'),toggle('revisionSync','实时更新最后修订时间'),{...text('revision','自定义最后修订说明'),visibleWhen:{revisionSync:false}},{type:'textarea',key:'footer',label:'额外底部说明'},text('privacyText','隐私政策文字'),text('aboutText','关于维基百科文字'),text('disclaimerText','免责声明文字')],d,(k,v,m)=>{
  if(k==='revisionSync'&&!v&&!api.read().revision){api.patch({revisionSync:false,revision:revisionText({...api.read(),revisionSync:true})});return;}
  api.change(k,v,m);
 });
 box.querySelector('#field-footer').placeholder='额外说明，可留空';root.append(hint('底部链接留空时，自动使用对应语言的默认文字。'));
}
export function addBlock(api,type){
 const block=newBlock(type);api.patch({blocks:[...api.read().blocks,block]},false);api.open('blocks',block.id);api.toast(names[type]+'已添加');
}
function blockSummary(b){
 if(b.type==='paragraph')return summary(b.bodyHtml)||b.body||'点击打开正文编辑器';
 if(b.type==='image')return summary(b.caption)||b.alt||(b.src?'已添加图片':'选择本地图片');
 if(b.type==='notice')return summary(b.text)||(b.icon?'已添加提示图标':'填写提示内容');
 if(b.type==='facts'||b.type==='relations')return (b.title||names[b.type])+' · '+b.items.length+' 项';
 return b.text||'填写章节标题';
}
export function blocksPanel(root,api){
 root.className='wk-editor';const data=api.read();const detail=api.detail;
 const target=data.blocks.find(b=>b.id===detail||b.items.some(x=>x.id===detail));
 const add=el('div','wk-add-grid');
 for(const [type,name] of Object.entries(names))add.append(btn('＋ '+name,()=>addBlock(api,type)));
 root.append(add);
 if(!data.blocks.length){root.append(hint('从上方添加内容。添加后会自动打开对应编辑卡片。'));return;}
 const list=el('div','wk-list');root.append(list);let located=null;
 const groups=new Map();
 data.blocks.forEach((b,index)=>{
  const groupIndex=Math.floor(index/6);let parent=list;
  if(data.blocks.length>6){
   if(!groups.has(groupIndex)){
    const group=el('details','wk-group');group.open=target?Math.floor(data.blocks.indexOf(target)/6)===groupIndex:groupIndex===0;
    const title=el('summary','','第 '+(groupIndex+1)+' 组 · '+(groupIndex*6+1)+'—'+Math.min(groupIndex*6+6,data.blocks.length));group.append(title);list.append(group);groups.set(groupIndex,group);
   }
   parent=groups.get(groupIndex);
  }
  const card=el('section','wk-card');card.dataset.wikiBlockId=b.id;
  const head=el('div','wk-card-head');const label=btn('',()=>api.open('blocks',target?.id===b.id?'':b.id),'wk-card-label');
  label.setAttribute('aria-expanded',String(target?.id===b.id));label.append(el('strong','',(index+1)+' · '+names[b.type]),el('span','',blockSummary(b).slice(0,45)));
  const reorder=delta=>{const current=api.read().blocks;const i=current.findIndex(x=>x.id===b.id);api.patch({blocks:move(current,i,i+delta)},false);api.open('blocks',b.id);};
  const up=btn('↑',()=>reorder(-1),'wk-icon-btn');up.disabled=index===0;up.setAttribute('aria-label','上移板块');
  const down=btn('↓',()=>reorder(1),'wk-icon-btn');down.disabled=index===data.blocks.length-1;down.setAttribute('aria-label','下移板块');
  const remove=btn('×',()=>{if(!confirm('删除这个'+names[b.type]+'板块吗？可撤回。'))return;api.patch({blocks:api.read().blocks.filter(x=>x.id!==b.id)});api.toast('板块已删除，可撤回');},'wk-icon-btn wk-danger');remove.setAttribute('aria-label','删除板块');
  head.append(label,up,down,remove);card.append(head);parent.append(card);
  if(target?.id!==b.id)return;
  card.classList.add('expanded');located=card;
  const body=el('div','wk-card-body');card.append(body);
  const get=()=>api.read().blocks.find(x=>x.id===b.id);
  const change=(patch,merge=true)=>{
   if(!api.current()||!get())return;
   const blocks=api.read().blocks.map(x=>x.id===b.id?{...x,...patch}:x);api.change('blocks',blocks,merge);
   label.lastElementChild.textContent=blockSummary(get()).slice(0,45);
  };
  const refresh=patch=>{change(patch,false);if(api.current())api.refresh();};
  const addText=(key,title,placeholder)=>field(body,title,b[key],v=>change({[key]:v}),placeholder);
  const rich=(key,title,placeholder)=>smallRich(body,api,title,b[key],v=>change({[key]:v},false),placeholder);
  if(b.type==='paragraph'){
   body.append(btn('打开正文编辑器',()=>api.open('focusBody',b.id),'wk-btn wk-primary'),hint('也可以直接点击画布中的这一段文字，使用底部格式工具栏。'));
  }else if(b.type==='section'||b.type==='subsection'){
   addText('text',names[b.type]+'标题',b.type==='section'?'例如：生活习性':'例如：食物');
  }else if(b.type==='image'){
   imageControl(body,api,{value:b.src,label:'图片',maxSize:1500,save:src=>refresh({src})});
   rich('caption','图片说明','例如：草地上的兔子');addText('alt','图片替代文字','可留空');
   fields(body,[{...range('width','图片宽度 · %',10,100,1),presets:[25,50,75,100]}],b,(k,v,m)=>change({[k]:v},m));
  }else if(b.type==='notice'){
   imageControl(body,api,{value:b.icon,label:'提示图标',maxSize:320,save:icon=>refresh({icon})});
   rich('text','提示内容','例如：此条目需要补充更多来源');addText('date','日期或补充文字','例如：2026年9月，留空隐藏');
   const colors=el('div','wk-colors');body.append(colors);colorField(colors,'左侧色条',b.color,v=>change({color:v}));colorField(colors,'提示框底色',b.background,v=>change({background:v}));
   body.append(btn('恢复默认颜色',()=>refresh({color:'#959392',background:'#fafaf9'})));
  }else if(b.type==='facts'||b.type==='relations'){
   const people=b.type==='relations';addText('title',people?'板块标题':'折叠栏标题',people?'人物关系':'事实速览');
   if(!people){
    addText('summary','标题旁摘要','例如：基本资料、科学分类');
    fields(body,[toggle('open','预览时默认展开')],b,(k,v)=>change({[k]:v},false));
    imageControl(body,api,{value:b.image,label:'事实图片',maxSize:1400,save:image=>refresh({image,open:image?true:get().open})});
    fields(body,[select('imageRatio','图片比例',[['4-3','横版 4:3'],['3-4','竖版 3:4'],['original','保留原始比例']])],b,(k,v)=>change({[k]:v},false));
    rich('imageCaption','事实图片说明','点击编辑图片说明');
   }
   const addItem=type=>{
    const item=people?{id:uid('person'),name:'',relation:'',image:''}:type==='subtitle'?{id:uid('fact'),type,text:''}:{id:uid('fact'),type:'row',key:'',value:''};
    change({items:[...get().items,item],...(people?{}:{open:true})},false);api.open('blocks',item.id);api.toast(people?'人物已添加':type==='subtitle'?'分组小标题已添加':'资料行已添加');
   };
   body.append(el('div','wk-subhead',(people?'人物':'事实资料')+' · '+b.items.length+' 项'));
   body.append(people?btn('＋ 添加人物',()=>addItem('person'),'wk-btn wk-primary'):actions(btn('＋ 资料行',()=>addItem('row')),btn('＋ 分组小标题',()=>addItem('subtitle'))));
   b.items.forEach((item,i)=>{
    const sub=el('section','wk-subcard');if(item.id===detail)located=sub;body.append(sub);
    const save=(patch,merge=true)=>change({items:get().items.map(x=>x.id===item.id?{...x,...patch}:x)},merge);
    const itemHead=el('div','wk-card-head');itemHead.append(el('strong','wk-grow',(i+1)+' · '+(people?'人物':item.type==='subtitle'?'分组小标题':'资料行')));
    const shift=delta=>{const items=get().items;const pos=items.findIndex(x=>x.id===item.id);change({items:move(items,pos,pos+delta)},false);api.open('blocks',item.id);};
    const before=btn('↑',()=>shift(-1),'wk-icon-btn');before.disabled=i===0;
    const after=btn('↓',()=>shift(1),'wk-icon-btn');after.disabled=i===b.items.length-1;
    const del=btn('删除',()=>{if(!confirm('确定删除这一项吗？'))return;change({items:get().items.filter(x=>x.id!==item.id)},false);api.open('blocks',b.id);},'wk-icon-btn wk-danger');
    itemHead.append(before,after,del);sub.append(itemHead);
    if(people){
     const readPerson=()=>get()?.items.find(x=>x.id===item.id);
     const savePerson=(patch,merge=false)=>{
      const person=readPerson();if(!api.current()||!person)return;
      save(localWikiRoleEdit(person,patch),merge);
     };
     imageControl(sub,api,{value:item.image,label:'人物头像',square:true,maxSize:400,save:image=>{savePerson({image});if(api.current())api.refresh();}});
     const choose=characterPicker(api,{
      read:()=>{
       const person=readPerson();if(!person)return null;
       return {roleId:person.roleId||'',roleSync:person.roleSync||'',name:person.name||'',avatar:person.image||''};
      },
      label:'从公共角色库选择人物',
      apply:values=>{
       if(!api.current()||!readPerson())return;
       const patch={roleId:values.roleId,roleSync:values.roleSync};
       if(Object.hasOwn(values,'name'))patch.name=values.name;
       if(Object.hasOwn(values,'avatar'))patch.image=values.avatar;
       save(patch,false);if(api.current())api.refresh();
      }
     });
     sub.append(choose);
     field(sub,'姓名',item.name,v=>savePerson({name:v},true),'例如：熊二');field(sub,'人物关系',item.relation,v=>save({relation:v}),'例如：朋友');
    }else if(item.type==='subtitle')field(sub,'分组小标题',item.text,v=>save({text:v}),'例如：基本资料');
    else{
     field(sub,'项目名称',item.key,v=>save({key:v}),'例如：平均寿命');
     smallRich(sub,api,'资料内容',item.value||'',v=>save({value:v},false),'例如：8—12 年');
    }
   });
  }
  body.append(btn('收起此板块',()=>api.open('blocks',''),'wk-btn wk-collapse'));
 });
 if(located)locate(located);
}
export function sourcesPanel(root,api){
 root.className='wk-editor';const d=api.read();let located=null;
 fields(root,[toggle('autoWrapSourceLabel','自动给标记添加［］')],d,api.change);
 const label=field(root,'新标记','',()=>{},'例如：注 1、兔兔、①');
 function create(type){const value=sourceLabel(label.value,api.read().autoWrapSourceLabel);if(!value){api.toast('请先填写标记');label.focus();return;}const item={id:uid('source'),type,label:value,content:''};api.patch({sources:[...api.read().sources,item]},false);api.open('sources',item.id);api.toast(type==='note'?'注释已添加':'引用已添加');}
 root.append(actions(btn('＋ 添加注释',()=>create('note')),btn('＋ 添加引用',()=>create('reference'))),hint('编辑正文时，点击格式栏中的“插入注释或引用”，即可插入对应标记。'));
 for(const type of ['note','reference']){
  const list=d.sources.filter(x=>x.type===type);root.append(el('div','wk-subhead',(type==='note'?'注释':'引用')+' · '+list.length+' 项'));
  list.forEach((item,i)=>{
   const card=el('section','wk-subcard');root.append(card);if(api.detail===item.id)located=card;
   const update=(patch,merge=true)=>api.change('sources',api.read().sources.map(x=>x.id===item.id?{...x,...patch}:x),merge);
   field(card,'正文标记',item.label,v=>update({label:v}),'自定义标记');
   smallRich(card,api,'详细内容',item.content,v=>update({content:v},false),'点击填写详细说明');
   const shift=delta=>{const all=api.read().sources;const a=all.findIndex(x=>x.id===item.id),b=all.findIndex(x=>x.id===list[i+delta]?.id);api.patch({sources:move(all,a,b)},false);api.open('sources',item.id);};
   const up=btn('上移',()=>shift(-1));up.disabled=i===0;const down=btn('下移',()=>shift(1));down.disabled=i===list.length-1;
   card.append(actions(up,down,btn('删除',()=>{if(!confirm('删除此项目及正文中的对应标记吗？'))return;
    const clean=html=>{const t=el('template');t.innerHTML=html||'';for(const n of t.content.querySelectorAll('sup[data-source-id]'))if(n.dataset.sourceId===item.id)n.remove();return t.innerHTML;};
    const current=api.read();const blocks=current.blocks.map(x=>x.type==='paragraph'?{...x,bodyHtml:clean(x.bodyHtml),html:clean(x.html)}:x);
    api.patch({sources:current.sources.filter(x=>x.id!==item.id),blocks,bodyHtml:clean(current.bodyHtml)});
   },'wk-btn wk-danger')));
  });
 }
 if(located)locate(located);
}
