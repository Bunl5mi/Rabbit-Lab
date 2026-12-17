import {templates} from './registry.js';
import {createState} from './core/state.js';
import {renderFields} from './ui/fields.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id);
const studio=$('studio'),stage=$('stage'),paper=$('paper'),wrap=$('paper-wrap'),sheet=$('sheet'),content=$('sheet-content'),dock=$('dock');
let template,state,panel='',trail=[],zoom=1,immersive=false,exitTimer,layoutFrame=0,toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800);}
function layout(){
 layoutFrame=0;
 const space=stage.clientWidth-(immersive?0:28);
 const scale=Math.min(1,Math.max(1,space)/template.width)*(immersive?1:zoom);
 paper.style.width=template.width+'px';paper.style.transform='scale('+scale+')';
 wrap.style.width=Math.ceil(template.width*scale)+'px';wrap.style.height=Math.ceil(paper.offsetHeight*scale)+'px';
 $('zoom-value').textContent=Math.round(zoom*100)+'%';$('zoom-out').disabled=zoom<=0.5;$('zoom-in').disabled=zoom>=1.5;
}
function requestLayout(){if(!layoutFrame)layoutFrame=requestAnimationFrame(layout);}
function markSelection(){
 paper.querySelectorAll('[data-edit]').forEach(node=>node.classList.toggle('selected',!immersive&&node.dataset.edit===panel));
 dock.querySelectorAll('button').forEach(node=>node.classList.toggle('active',node.dataset.panel===(trail[0]||panel)));
}
function draw(){
 template.render(paper,state.data);
 $('undo').disabled=!state.canUndo;$('redo').disabled=!state.canRedo;
 markSelection();requestLayout();
}
function change(key,value,merge){state.set(key,value,merge);draw();}
function closeSheet(){panel='';trail=[];sheet.hidden=true;content.replaceChildren();markSelection();requestLayout();}
function drawPanel(){
 if(!panel)return;
 sheet.hidden=false;content.scrollTop=0;
 $('sheet-back').innerHTML=icon(trail.length?'back':'close');
 if(panel==='templates'){
  $('sheet-title').textContent='选择模板';content.replaceChildren();
  for(const item of templates.values()){const b=document.createElement('button');b.className='action-row';b.textContent=item.name;if(item===template)b.insertAdjacentHTML('beforeend',icon('check'));b.onclick=()=>{if(item!==template)activate(item);else closeSheet();};content.append(b);}
  const note=document.createElement('p');note.className='hint';note.textContent='LAB 01 当前开放推文体验。其他模板将在后续测试中加入。';content.append(note);
 }else{
  const config=template.panels[panel];if(!config){closeSheet();return;}
  $('sheet-title').textContent=config.title;
  renderFields(content,config.fields,state.data,change,key=>openPanel(key,true));
 }
 markSelection();requestLayout();
}
function openPanel(key,nested=false,field=''){
 if(immersive)return;
 if(nested&&panel&&panel!==key)trail.push(panel);else if(!nested)trail=[];
 panel=key;drawPanel();
 const target=field?$('field-'+field):null;
 if(target)target.closest('.field').scrollIntoView({block:'nearest'});
 requestAnimationFrame(()=>{
  const selected=paper.querySelector('.selected');if(!selected)return;
  const a=selected.getBoundingClientRect(),b=stage.getBoundingClientRect();
  if(a.top<b.top||a.top>b.bottom-40)stage.scrollTop+=a.top-b.top-20;
 });
}
function activate(item){
 if(state)state.flush();template=item;
 $('save-status').textContent='本机测试草稿';
 state=createState(template.id,template.defaults,text=>$('save-status').textContent=text);
 $('current-template').textContent=template.name;$('current-template').insertAdjacentHTML('beforeend',icon('down'));
 dock.replaceChildren();
 for(const [key,label,symbol] of template.tools){const button=document.createElement('button');button.dataset.panel=key;button.innerHTML=icon(symbol);button.append(document.createTextNode(label));button.onclick=()=>{if(panel===key)closeSheet();else openPanel(key);};dock.append(button);}
 closeSheet();draw();stage.scrollTop=0;stage.scrollLeft=0;
}
function revealExit(){clearTimeout(exitTimer);$('exit-preview').hidden=false;exitTimer=setTimeout(()=>$('exit-preview').hidden=true,2200);}
function setPreview(value){
 document.activeElement?.blur();closeSheet();immersive=value;studio.classList.toggle('immersive',value);
 clearTimeout(exitTimer);$('exit-preview').hidden=!value;
 if(value){revealExit();stage.scrollTop=0;stage.scrollLeft=0;}
 markSelection();requestLayout();
}
for(const [id,symbol] of Object.entries({templates:'menu',undo:'undo',redo:'redo','zoom-in':'plus','zoom-out':'minus',fit:'fit'}))$(id).innerHTML=icon(symbol);
$('templates').onclick=$('current-template').onclick=()=>openPanel('templates');
$('sheet-done').onclick=()=>{document.activeElement?.blur();closeSheet();};
$('sheet-back').onclick=()=>{if(trail.length){panel=trail.pop();drawPanel();}else closeSheet();};
$('undo').onclick=()=>{state.undo();draw();drawPanel();toast('已撤回');};
$('redo').onclick=()=>{state.redo();draw();drawPanel();toast('已重做');};
$('preview').onclick=()=>setPreview(true);$('exit-preview').onclick=()=>setPreview(false);
$('zoom-out').onclick=()=>{zoom=Math.max(.5,Math.round((zoom-.1)*10)/10);requestLayout();};
$('zoom-in').onclick=()=>{zoom=Math.min(1.5,Math.round((zoom+.1)*10)/10);requestLayout();};
$('zoom-value').onclick=$('fit').onclick=()=>{zoom=1;stage.scrollLeft=0;requestLayout();};
let startPoint=null;
stage.addEventListener('pointerdown',e=>{startPoint={x:e.clientX,y:e.clientY};},{passive:true});
stage.addEventListener('click',e=>{
 if(e.detail&&startPoint&&Math.hypot(e.clientX-startPoint.x,e.clientY-startPoint.y)>12)return;
 if(immersive){if($('exit-preview').hidden)revealExit();else $('exit-preview').hidden=true;return;}
 const target=e.target.closest('[data-edit]');if(!target){closeSheet();return;}
 openPanel(target.dataset.edit,false,target.dataset.field||'');
});
function viewport(){
 const vv=window.visualViewport;
 const typing=!!document.activeElement?.matches('#sheet input[type=text],#sheet input[type=number],#sheet textarea');
 studio.classList.toggle('typing',typing);
 if(vv&&Math.abs(vv.scale-1)<.01){studio.style.height=vv.height+'px';studio.style.top=vv.offsetTop+'px';}
 else{studio.style.height='';studio.style.top='';}
 requestLayout();
}
document.addEventListener('focusin',viewport);document.addEventListener('focusout',()=>requestAnimationFrame(viewport));
window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('resize',viewport);
window.addEventListener('pagehide',()=>state.flush());document.addEventListener('visibilitychange',()=>{if(document.hidden)state.flush();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(immersive)setPreview(false);else closeSheet();}});
activate(templates.values().next().value);viewport();
if(window.ResizeObserver){const observer=new ResizeObserver(requestLayout);observer.observe(paper);observer.observe(stage);}
if(document.fonts)document.fonts.ready.then(requestLayout);