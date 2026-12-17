const system=`-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',Arial,sans-serif`;
const all=[100,200,300,400,500,600,700,800,900];
export const fonts={
 system:{label:'系统默认',family:system,weights:all},
 pingfang:{label:'苹方',family:`'Rabbit PingFang','PingFang SC',sans-serif`,weights:[300,400,500,700,900]},
 nowar:{label:'有爱新黑',family:`'Nowar Neo Sans CN UI','Nowar Sans CN','Nowar Sans','Nowar Sans CJK SC','有爱新黑',sans-serif`,weights:[700],source:'388/bold'},
 wenyuan:{label:'文渊黑体',family:`'WenYuan Sans SC Flex VF',sans-serif`,weights:all,source:'13/main'},
 geource:{label:'圆构黑体',family:`'YuanGou HeiTi','Geource Sans CHS',sans-serif`,weights:[400],source:'979/main'},
 clearhan:{label:'屏显臻宋',family:`'Clear Han Serif',serif`,weights:[400],source:'79/main'},
 zhuzi:{label:'方正FW筑紫明朝',family:`'Rabbit ZhuZi Mincho',serif`,weights:[100,200,300,400,500,600,700]},
 xinshu:{label:'方正新书宋',family:`'Rabbit FZ XinShuSong',serif`,weights:[400]},
 huiwen:{label:'汇文明朝',family:`'Huiwen-mincho',serif`,weights:[400],source:'256/main'},
 serif:{label:'系统宋体',family:`'Songti SC',SimSun,serif`,weights:all},
 mono:{label:'等宽字体',family:'monospace',weights:all}
};
const loaded=new Set();
export const fontOptions=Object.entries(fonts).map(([key,item])=>[key,item.label]);
Object.assign(fonts,{
 kindleSerif:{label:'Kindle 默认宋体',family:`'Noto Serif CJK','Source Han Serif SC','思源宋体','Songti SC',serif`,weights:[300,400,500,600,700,800],source:'2/main'},
 kindleKai:{label:'方正楷体',family:`'Rabbit FZ KaiTi','Kaiti SC',serif`,weights:[400]},
 kindleZhen:{label:'霞鹜臻楷',family:`'LXGW ZhenKai GB','LXGW ZhenKai','Kaiti SC',serif`,weights:[400],source:'285/main'}
});
export function getFont(key){return Object.hasOwn(fonts,key)?fonts[key]:fonts.system;}
export function ensureFont(key){
 const font=getFont(key);
 if(font.source&&!loaded.has(font.source)){
  loaded.add(font.source);
  const link=document.createElement('link');
  link.rel='stylesheet';link.crossOrigin='anonymous';
  link.href='https://fontsapi.zeoseven.com/'+font.source+'/result.css';
  link.onerror=()=>{loaded.delete(font.source);link.remove();};
  document.head.append(link);
 }
 return font.family;
}
export function closestWeight(key,value){
 const options=getFont(key).weights;
 const weight=Number(value)||400;
 return options.reduce((best,w)=>Math.abs(w-weight)<=Math.abs(best-weight)?w:best,options[0]);
}
