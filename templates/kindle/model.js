import {isLocalImage} from '../../studio/core/images.js';
import {kindleDefaultInk,kindleDefaultPaper} from './assets.js';
export const fontChoices=[['kindleSerif','Kindle 默认宋体'],['system','系统字体'],['pingfang','苹方'],['zhuzi','筑紫明朝'],['xinshu','方正新书宋'],['huiwen','汇文明朝'],['clearhan','屏显臻宋'],['kindleKai','方正楷体'],['kindleZhen','霞鹜臻楷'],['serif','系统宋体'],['wenyuan','文渊黑体'],['geource','圆构黑体']];
export const originalMaterial={shellGrain:22,screenGrain:5.5,light:0,reflection:0,tilt:-.15,inkSpread:.22};
export const naturalMaterial={shellGrain:30,screenGrain:7,light:4,reflection:2.5,tilt:-.15,inkSpread:.3};
export const defaults={
 device:'device',canvasMode:'original',autoHeight:false,height:573,uiFont:'device',logoFont:'original',
 header:'time',headerText:'',showPage:true,page:'25',showProgress:true,progress:'16',
 ink:kindleDefaultInk,paper:kindleDefaultPaper,texture:'none',opacity:25,customTexture:'',blend:'multiply',
 font:'kindleSerif',weight:'400',size:12,line:1.68,gap:.58,tracking:0,indent:true,align:'justify',vertical:'top',margin:25,
 body:'第一章 邪恶的兔子\n纪长昼三十二年的人生里，听过不少评价。董事会说他判断精准，父亲说他小时候像一只不肯叫人的阴沉鹦鹉。\n其详尽程度，足以让他想按下紧急制动。',
 bodyHtml:`<div style='font-size:16px;font-weight:500;text-indent:0;text-align:center;margin-top:2.3em;margin-bottom:2.1em'>第一章 邪恶的兔子</div><div>纪长昼三十二年的人生里，听过不少评价。董事会说他判断精准，父亲说他小时候像一只不肯叫人的阴沉鹦鹉。</div><div>其详尽程度，足以让他想按下紧急制动。</div>`,
 ...originalMaterial
};
export const colorOK=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
export function normalize(data){
 const d={...defaults,...data};
 const allowed={device:['device','screen'],canvasMode:['original','fixed','auto'],header:['time','custom','hidden'],texture:['none','warm','gray','custom'],blend:['multiply','normal'],align:['left','center','right','justify'],vertical:['top','center','bottom']};
 for(const [key,list] of Object.entries(allowed))if(!list.includes(d[key]))d[key]=defaults[key];
 const ranges={height:[320,2000],opacity:[0,100],size:[8,24],line:[1,3],gap:[0,3],tracking:[-1,5],margin:[0,100],shellGrain:[0,70],screenGrain:[0,25],light:[0,15],reflection:[0,15],tilt:[-1,1],inkSpread:[0,.8]};
 for(const [key,[min,max]] of Object.entries(ranges))d[key]=Number.isFinite(d[key])?Math.max(min,Math.min(max,d[key])):defaults[key];
 if(!colorOK(d.ink))d.ink=defaults.ink;
 if(!colorOK(d.paper))d.paper=defaults.paper;
 if(!fontChoices.some(([k])=>k===d.font))d.font=defaults.font;
 if(!/^[1-9]00$/.test(d.weight))d.weight='400';
 if(!isLocalImage(d.customTexture))d.customTexture='';
 if(d.texture==='custom'&&!d.customTexture)d.texture='none';
 d.uiFont=d.uiFont==='original'?'original':'device';
 d.logoFont=d.logoFont==='device'?'device':'original';
 d.autoHeight=d.canvasMode==='auto';return d;
}
export function currentTime(){const now=new Date();return String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');}
export function pageText(value){const s=String(value||'').trim();return !s?'':/[第页]/.test(s)?s:'第 '+s+' 页';}
export function progressText(value){const s=String(value||'').trim();return !s?'':/[%％]/.test(s)?s.replace(/%/g,'％'):s+'％';}
