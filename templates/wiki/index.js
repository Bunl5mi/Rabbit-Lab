import {render} from './preview.js';
import {fontOptions} from '../../studio/core/fonts.js';
import {createPagePanel} from '../../studio/ui/page.js';
import {toolbox} from '../../studio/ui/toolbox.js';

const text=(key,label)=>({key,label,type:'text'});
const toggle=(key,label)=>({key,label,type:'toggle'});
const range=(key,label,min,max,step)=>({key,label,type:'range',min,max,step});
const choices=(key,label,options)=>({key,label,type:'chips',options});

export default {
  id:'wiki',
  name:'维基百科',
  width:430,
  render,
  exportStyles:['/templates/wiki/preview.css'],
  defaults:{
    language:'zh',
    interfaceLanguage:'zh',
    searchText:'',
    title:'',
    subtitle:'',
    disambiguation:'',
    body:'',
    bodyHtml:'',
    notes:'',
    footer:'',
    font:'system',
    weight:'400',
    size:12,
    line:1.65,
    gap:.55,
    tracking:0,
    height:932,
    autoHeight:true
  },
  normalize(data){
    return {
      ...data,
      language:data.language==='en'?'en':'zh',
      interfaceLanguage:data.interfaceLanguage==='en'?'en':'zh',
      body:typeof data.body==='string'?data.body:'',
      bodyHtml:typeof data.bodyHtml==='string'?data.bodyHtml:'',
      notes:typeof data.notes==='string'?data.notes:'',
      footer:typeof data.footer==='string'?data.footer:''
    };
  },
  richFields:{
    body:{
      textKey:'body',
      htmlKey:'bodyHtml',
      gapKey:'gap',
      label:'维基正文编辑',
      typeTab:1
    }
  },
  templateIcon:'book',
  description:'词条 · 正文 · 注释 · 引用',
  panelGroups:{basic:'components',notes:'components'},
  panels:{
    components:toolbox([
      ['维基百科',[
        ['词条信息','book','basic'],
        ['正文编辑','write','focusBody','body'],
        ['注释与引用','quote','notes']
      ]]
    ]),
    basic:{
      title:'词条信息',
      fields:[
        choices('language','顶栏样式',[['zh','中文维基百科'],['en','English Wikipedia']]),
        choices('interfaceLanguage','固定文字语言',[['zh','中文'],['en','English']]),
        text('searchText','搜索框文字'),
        text('title','词条标题'),
        text('subtitle','引言'),
        {type:'textarea',key:'disambiguation',label:'顶注'},
        {type:'hint',label:'顶注支持留空；正文请使用“正文编辑”进入富文本编辑器。'}
      ]
    },
    notes:{
      title:'注释与引用',
      fields:[
        {type:'textarea',key:'notes',label:'注释与引用内容'},
        {type:'hint',label:'每行填写一项，可使用“［注 1］ 内容”或“［来源］ 内容”的形式。'}
      ]
    },
    typography:{
      title:'正文排版',
      tabs:[
        ['字体',[
          {type:'chips',key:'font',label:'页面字体',options:fontOptions},
          {type:'chips',key:'weight',label:'正文字重',options:[['300','细体'],['400','常规'],['500','中等'],['600','半粗'],['700','粗体']]}
        ]],
        ['字号',[{...range('size','字号 · px',10,24,.5),presets:[11,12,14,16]}]],
        ['间距',[range('line','行高 · 倍',1.2,3,.05),range('gap','段距 · em',0,3,.05),range('tracking','字距 · px',-1,5,.1)]]
      ]
    },
    page:createPagePanel()
  }
};
