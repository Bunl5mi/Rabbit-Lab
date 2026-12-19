import {render} from './preview.js';
import {fontOptions} from '../../studio/core/fonts.js';
import {createPagePanel} from '../../studio/ui/page.js';
import {toolbox} from '../../studio/ui/toolbox.js';

const text=(key,label)=>({key,label,type:'text'});
const toggle=(key,label)=>({key,label,type:'toggle'});
const range=(key,label,min,max,step)=>({key,label,type:'range',min,max,step});
const choices=(key,label,options)=>({key,label,type:'select',options});

function makeId(prefix){
  return prefix+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);
}

function clone(value){
  try{return JSON.parse(JSON.stringify(value));}catch{return value;}
}

function normalizeBlock(block){
  const type=['paragraph','section','subsection','image','notice','facts','relations'].includes(block?.type)
    ? block.type
    : 'paragraph';
  return {
    id:typeof block?.id==='string'&&block.id?block.id:makeId('wiki_block'),
    type,
    text:typeof block?.text==='string'?block.text:'',
    html:typeof block?.html==='string'?block.html:'',
    src:typeof block?.src==='string'?block.src:'',
    alt:typeof block?.alt==='string'?block.alt:'',
    caption:typeof block?.caption==='string'?block.caption:'',
    width:Number.isFinite(Number(block?.width))?Math.max(10,Math.min(100,Number(block.width))):100,
    date:typeof block?.date==='string'?block.date:'',
    color:typeof block?.color==='string'?block.color:'#959392',
    background:typeof block?.background==='string'?block.background:'#fafaf9',
    icon:typeof block?.icon==='string'?block.icon:'',
    title:typeof block?.title==='string'?block.title:'',
    summary:typeof block?.summary==='string'?block.summary:'',
    open:block?.open===true,
    items:Array.isArray(block?.items)?clone(block.items):[]
  };
}

function normalize(data){
  return {
    ...data,
    language:data.language==='en'?'en':'zh',
    interfaceLanguage:data.interfaceLanguage==='en'?'en':'zh',
    blocks:Array.isArray(data.blocks)?data.blocks.map(normalizeBlock):[],
    sources:Array.isArray(data.sources)?clone(data.sources):[]
  };
}

function blockName(type){
  return {paragraph:'普通正文',section:'大章节',subsection:'小章节',image:'普通图片',notice:'维护提示',facts:'事实速览',relations:'人物关系'}[type]||'文章板块';
}

function newBlock(type){
  const block=normalizeBlock({type});
  if(type==='relations')block.title='人物关系';
  return block;
}

function updateBlock(api,id,patch){
  const blocks=api.read().blocks.map(block=>block.id===id?{...block,...patch}:block);
  api.patch({blocks});
}

function scrollWikiBlockIntoView(id){
  requestAnimationFrame(function(){
    requestAnimationFrame(function(){
      const card=document.querySelector('[data-wiki-block-id="'+id+'"]');
      if(card){
        card.scrollIntoView({behavior:'smooth',block:'center'});
      }
    });
  });
}

function renderBlocks(root,api){
  const data=api.read();
  const wrap=document.createElement('div');
  const hint=document.createElement('p');
  hint.className='hint';
  hint.textContent='文章板块可自由排序。正文支持富文本，图片、维护提示、事实速览和人物关系会按顺序显示。';
  wrap.append(hint);

  const addRow=document.createElement('div');
  addRow.className='wiki-add-grid';
  ['paragraph','section','subsection','image','notice','facts','relations'].forEach(type=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent='＋ '+blockName(type);
    button.onclick=()=>{
      const block=newBlock(type);
      api.patch({blocks:[...api.read().blocks,block]});
      scrollWikiBlockIntoView(block.id);
    };
    addRow.append(button);
  });
  wrap.append(addRow);

  if(!data.blocks.length){
    const empty=document.createElement('p');
    empty.className='hint wiki-empty';
    empty.textContent='还没有文章板块，请从上方添加。';
    wrap.append(empty);
  }

  data.blocks.forEach((block,index)=>{
    const card=document.createElement('section');
    card.className='wiki-block-card';
    card.dataset.wikiBlockId=block.id;
    const head=document.createElement('div');
    head.className='wiki-block-head';
    const label=document.createElement('strong');
    label.textContent=(index+1)+' · '+blockName(block.type);
    const actions=document.createElement('div');
    actions.className='wiki-block-actions';
    const up=document.createElement('button');
    up.type='button';up.textContent='↑';up.disabled=index===0;
    up.onclick=()=>{const blocks=api.read().blocks.slice();[blocks[index-1],blocks[index]]=[blocks[index],blocks[index-1]];api.patch({blocks});};
    const down=document.createElement('button');
    down.type='button';down.textContent='↓';down.disabled=index===data.blocks.length-1;
    down.onclick=()=>{const blocks=api.read().blocks.slice();[blocks[index+1],blocks[index]]=[blocks[index],blocks[index+1]];api.patch({blocks});};
    const remove=document.createElement('button');
    remove.type='button';remove.textContent='删除';remove.className='wiki-danger';
    remove.onclick=()=>api.patch({blocks:api.read().blocks.filter(item=>item.id!==block.id)});
    actions.append(up,down,remove);head.append(label,actions);card.append(head);

    const field=(type,key,placeholder,value)=>{
      const input=document.createElement(type==='textarea'?'textarea':'input');
      if(type!=='textarea')input.type=type;
      input.placeholder=placeholder;input.value=value||'';
      input.oninput=()=>updateBlock(api,block.id,{[key]:input.value});
      return input;
    };

    if(block.type==='paragraph'){
      card.append(field('textarea','html','填写正文内容，支持换行和基础格式',block.html));
    }else if(block.type==='section'||block.type==='subsection'){
      card.append(field('text','text',block.type==='section'?'填写大章节标题':'填写小章节标题',block.text));
    }else if(block.type==='image'){
      card.append(field('url','src','图片地址（可填写网络图片地址）',block.src));
      card.append(field('text','alt','图片替代文字',block.alt));
      card.append(field('text','caption','图片说明',block.caption));
      card.append(field('number','width','图片宽度百分比 10—100',String(block.width)));
    }else if(block.type==='notice'){
      card.append(field('textarea','text','填写维护提示内容',block.text));
      card.append(field('text','date','日期或补充文字，可留空',block.date));

      const iconRow=document.createElement('div');
      iconRow.className='wiki-file-row';

      const uploadLabel=document.createElement('label');
      uploadLabel.className='wiki-file-label';
      uploadLabel.textContent=block.icon?'更换提示图片':'＋ 上传提示图片';

      const fileInput=document.createElement('input');
      fileInput.type='file';
      fileInput.accept='image/*';
      fileInput.hidden=true;
      uploadLabel.append(fileInput);

      const iconPreview=document.createElement('img');
      iconPreview.className='wiki-icon-preview';
      iconPreview.alt='维护提示图片';
      iconPreview.hidden=!block.icon;
      if(block.icon)iconPreview.src=block.icon;

      const removeIcon=document.createElement('button');
      removeIcon.type='button';
      removeIcon.textContent='移除图片';
      removeIcon.className='wiki-danger';
      removeIcon.disabled=!block.icon;

      fileInput.onchange=()=>{
        const file=fileInput.files&&fileInput.files[0];
        if(!file)return;
        if(!file.type.startsWith('image/'))return;
        const reader=new FileReader();
        reader.onload=event=>{
          const icon=String(event.target&&event.target.result||'');
          updateBlock(api,block.id,{icon});
        };
        reader.readAsDataURL(file);
      };

      removeIcon.onclick=()=>updateBlock(api,block.id,{icon:''});
      iconRow.append(uploadLabel,removeIcon,iconPreview);
      card.append(iconRow);
    }else if(block.type==='facts'){
      card.append(field('text','title','事实速览标题',block.title));
      card.append(field('text','summary','标题旁摘要',block.summary));
      const facts=document.createElement('textarea');
      facts.placeholder='每行一项，格式：项目｜内容';
      facts.value=(block.items||[]).map(item=>(item.key||'')+'｜'+(item.value||'')).join('\n');
      facts.oninput=()=>updateBlock(api,block.id,{items:facts.value.split(/\n+/).filter(Boolean).map(line=>{const parts=line.split('｜');return {id:makeId('wiki_fact'),key:parts.shift()||'',value:parts.join('｜')||''};})});
      card.append(facts);
    }else if(block.type==='relations'){
      card.append(field('text','title','人物关系标题',block.title));
      const people=document.createElement('textarea');
      people.placeholder='每行一人，格式：姓名｜关系｜头像地址';
      people.value=(block.items||[]).map(item=>(item.name||'')+'｜'+(item.relation||'')+'｜'+(item.image||'')).join('\n');
      people.oninput=()=>updateBlock(api,block.id,{items:people.value.split(/\n+/).filter(Boolean).map(line=>{const parts=line.split('｜');return {id:makeId('wiki_person'),name:parts[0]||'',relation:parts[1]||'',image:parts.slice(2).join('｜')||''};})});
      card.append(people);
    }
    wrap.append(card);
  });
  root.replaceChildren(wrap);
}

function renderSources(root,api){
  const wrap=document.createElement('div');
  const hint=document.createElement('p');
  hint.className='hint';
  hint.textContent='每项一行，正文标记和详细内容用“｜”分隔，例如：［注 1］｜来源说明。';
  wrap.append(hint);
  const add=document.createElement('button');
  add.type='button';add.className='wiki-primary';add.textContent='＋ 添加注释或引用';
  add.onclick=()=>api.patch({sources:[...api.read().sources,{id:makeId('wiki_source'),type:'note',label:'［注 1］',content:''}]});
  wrap.append(add);
  api.read().sources.forEach((source,index)=>{
    const row=document.createElement('div');row.className='wiki-source-card';
    const type=document.createElement('select');
    [['note','注释'],['reference','引用']].forEach(([value,label])=>type.add(new Option(label,value)));
    type.value=source.type==='reference'?'reference':'note';
    const label=document.createElement('input');label.type='text';label.placeholder='正文标记';label.value=source.label||'';
    const content=document.createElement('textarea');content.placeholder='详细内容';content.value=source.content||'';
    const remove=document.createElement('button');remove.type='button';remove.textContent='删除';remove.className='wiki-danger';
    const save=()=>api.patch({sources:api.read().sources.map(item=>item.id===source.id?{...item,type:type.value,label:label.value,content:content.value}:item)});
    type.onchange=save;label.oninput=save;content.oninput=save;
    remove.onclick=()=>api.patch({sources:api.read().sources.filter(item=>item.id!==source.id)});
    row.append(type,label,content,remove);wrap.append(row);
  });
  root.replaceChildren(wrap);
}

export default {
  id:'wiki',
  name:'维基百科',
  width:430,
  render,
  exportStyles:['/templates/wiki/preview.css'],
  normalize,
  defaults:{
    language:'zh',interfaceLanguage:'zh',searchText:'',title:'',subtitle:'',disambiguation:'',cover:'',
    body:'',bodyHtml:'',sources:[],blocks:[],footer:'',privacyText:'',aboutText:'',disclaimerText:'',
    font:'system',weight:'400',size:12,line:1.65,gap:.55,tracking:0,height:932,autoHeight:true
  },
  richFields:{body:{textKey:'body',htmlKey:'bodyHtml',gapKey:'gap',label:'维基正文编辑',typeTab:1}},
  templateIcon:'book',
  description:'词条 · 正文 · 图片 · 章节 · 注释 · 引用',
  panelGroups:{basic:'components',blocks:'components',sources:'components'},
  panels:{
    components:toolbox([['维基百科',[['词条设置','book','basic'],['正文编辑','write','focusBody','body'],['文章板块','layers','blocks'],['注释与引用','quote','sources']]]]),
    basic:{title:'词条设置',fields:[choices('language','顶栏样式',[['zh','中文维基百科'],['en','English Wikipedia']]),choices('interfaceLanguage','固定文字语言',[['zh','中文'],['en','English']]),text('searchText','搜索框文字'),text('title','词条标题'),text('subtitle','引言'),{type:'textarea',key:'disambiguation',label:'顶注'},{type:'textarea',key:'footer',label:'底部说明'},text('privacyText','第一个底部链接'),text('aboutText','第二个底部链接'),text('disclaimerText','第三个底部链接')]},
    blocks:{title:'文章板块',render:renderBlocks,expandable:true},
    sources:{title:'注释与引用',render:renderSources,expandable:true},
    typography:{title:'正文排版',tabs:[['字体',[{type:'chips',key:'font',label:'页面字体',options:fontOptions},{type:'chips',key:'weight',label:'正文字重',options:[['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体']]}]],['字号',[{...range('size','字号 · px',10,24,.5),presets:[11,12,14,16]}]],['间距',[range('line','行高 · 倍',1.2,3,.05),range('gap','段距 · em',0,3,.05),range('tracking','字距 · px',-1,5,.1)]]]},
    page:createPagePanel()
  }
};
