import {profileSampleAvatar,profileSampleHighlights,isProfileSample} from '../profile-model.js';
export function createProfilePanels(api){
 const {p,draw,choose,release,section,hint,command,textField,toggle,select,range,segments,openPanel,closePanel,status}=api;
 let highlightIndex=0,photoIndex=0;
 const refresh=key=>{draw();openPanel(key);};
 function update(list,index,values){p[list]=p[list].map((item,i)=>i===index?{...item,...values}:item);draw();}
 function move(list,index,offset){
  const next=index+offset;
  if(next<0||next>=p[list].length)return index;
  const arr=p[list].slice();const [item]=arr.splice(index,1);arr.splice(next,0,item);p[list]=arr;return next;
 }
 function chooseAvatar(){choose(false,([src])=>{release(p.avatar);p.avatar=src;});}
 function chooseCover(index){
  const current=p.highlights[index];if(!current)return;
  choose(false,([src])=>{const i=p.highlights.indexOf(current);if(i<0){release(src);return;}release(current.src);update('highlights',i,{src});});
 }
 function addCover(){
  choose(false,([src])=>{p.highlights=[...p.highlights,{src,label:'精选'}];p.showHighlights=true;highlightIndex=p.highlights.length-1;openPanel('highlight');});
 }
 function addPhotos(){
  choose(true,sources=>{
   const start=p.grid.length;
   p.grid=[...p.grid,...sources.map(src=>({src,corner:'none'}))];
   p.showGrid=true;p.gridRows='auto';photoIndex=start;
   if(api.current()==='gallery')openPanel('gallery');
   else if(api.current()==='layout')openPanel('layout');
  });
 }
 function replacePhoto(index){
  const current=p.grid[index];if(!current)return;
  choose(false,([src])=>{const i=p.grid.indexOf(current);if(i<0){release(src);return;}release(current.src);update('grid',i,{src});});
 }
 function account(){
  section('账号资料');command('从相册更换头像',chooseAvatar);
  command('清除头像',()=>{release(p.avatar);p.avatar='';draw();});
  textField('用户名',p.username,v=>{p.username=v;draw();});
  textField('名称',p.name,v=>{p.name=v;draw();});
  section('主页数据');
  [['帖子','posts'],['粉丝','followers'],['关注','following']].forEach(([label,key])=>textField(label,p[key],v=>{p[key]=v;draw();}));
  section('个人简介');textField('简介',p.bio,v=>{p.bio=v;draw();},true);
  toggle('显示外部链接','showLink',p);textField('外部链接',p.link,v=>{p.link=v;draw();});
  toggle('显示 Threads','showThreads',p);textField('Threads 账号',p.threads,v=>{p.threads=v;draw();});
 }
 function bio(){
  textField('个人简介',p.bio,v=>{p.bio=v;draw();},true);
  toggle('显示外部链接','showLink',p);textField('外部链接',p.link,v=>{p.link=v;draw();});
  toggle('显示 Threads','showThreads',p);textField('Threads 账号',p.threads,v=>{p.threads=v;draw();});
 }
 function actions(){
  toggle('显示操作栏','showActions',p);toggle('已关注','followed',p);toggle('显示推荐账号按钮','showAdd',p);
  textField('关注文字',p.followText,v=>{p.followText=v;draw();});
  textField('已关注文字',p.followedText,v=>{p.followedText=v;draw();});
  textField('消息按钮',p.messageText,v=>{p.messageText=v;draw();});
 }
 function highlights(){
  toggle('显示精选快拍','showHighlights',p);
  command('添加精选快拍',addCover);
  section('已有精选 · '+p.highlights.length);
  p.highlights.forEach((item,i)=>command(`${i+1}　${item.label||'未命名'}`,()=>{highlightIndex=i;openPanel('highlight');}));
  hint('点击主页上的精选封面也可以进入单独编辑。');
 }
 function highlight(){
  const item=p.highlights[highlightIndex];
  if(!item){highlights();return;}
  const i=highlightIndex;
  command('返回全部精选',()=>openPanel('highlights'));
  section('精选快拍 '+(i+1));
  command('更换封面',()=>chooseCover(i));
  textField('名称',item.label,v=>update('highlights',i,{label:v}));
  if(i>0)command('向左移动',()=>{highlightIndex=move('highlights',i,-1);refresh('highlight');});
  if(i<p.highlights.length-1)command('向右移动',()=>{highlightIndex=move('highlights',i,1);refresh('highlight');});
  command('清除封面',()=>{release(p.highlights[i].src);update('highlights',i,{src:''});});
  command('移除这条精选',()=>{release(p.highlights[i].src);p.highlights=p.highlights.filter((_,k)=>k!==i);refresh('highlights');});
 }
 function gridSettings(){
  toggle('显示照片墙','showGrid',p);
  select('图片比例','gridRatio',[['5:7','5 : 7'],['3:4','3 : 4'],['4:5','4 : 5'],['1:1','1 : 1']],p);
  select('显示行数','gridRows',[['auto','随图片数量'],...Array.from({length:12},(_,i)=>[String(i+1),(i+1)+' 行'])],p);
 }
 function gallery(){
  section('照片墙 · '+p.grid.length+' 张');command('从相册批量添加照片',addPhotos);gridSettings();
  if(p.grid.length){
   const grid=document.createElement('div');grid.className='vl-profile-grid';
   p.grid.forEach((item,i)=>{
    const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','编辑照片 '+(i+1));
    const img=document.createElement('img');img.src=item.src;img.alt='';
    const number=document.createElement('span');number.textContent=String(i+1);b.append(img,number);
    b.onclick=()=>{photoIndex=i;openPanel('photo');};grid.append(b);
   });api.body.append(grid);
  }
  hint('每次可选择最多 12 张，可继续追加。减少显示行数只隐藏后面的照片，不会删除。');
 }
 function photo(){
  const item=p.grid[photoIndex];if(!item){gallery();return;}
  const i=photoIndex;
  command('返回全部照片',()=>openPanel('gallery'));
  section('照片 '+(i+1)+' / '+p.grid.length);
  command('更换这张照片',()=>replacePhoto(i));
  section('右上角图标');
  segments([['none','无图标'],['pin','置顶'],['album','照片组']],item.corner,v=>update('grid',i,{corner:v}));
  if(i>0)command('向前移动',()=>{photoIndex=move('grid',i,-1);refresh('photo');});
  if(i<p.grid.length-1)command('向后移动',()=>{photoIndex=move('grid',i,1);refresh('photo');});
  command('移除这张照片',()=>{release(p.grid[i].src);p.grid=p.grid.filter((_,k)=>k!==i);refresh('gallery');});
 }
 function content(){
  command('账号资料与统计数据',()=>openPanel('account'));
  command('个人简介与链接',()=>openPanel('bio'));
  command('关注与消息按钮',()=>openPanel('actions'));
  command('精选快拍 · '+p.highlights.length,()=>openPanel('highlights'));
  command('照片墙 · '+p.grid.length+' 张',()=>openPanel('gallery'));
  section('示例素材');
  command('清除主页示例图片',()=>{
   if(isProfileSample(p.avatar))p.avatar='';
   p.highlights=p.highlights.map(item=>isProfileSample(item.src)?{...item,src:''}:item);
   draw();status('已清除示例图片，自己上传的图片保留。');
  });
  command('恢复缺失的主页示例图片',()=>{
   if(!p.avatar)p.avatar=profileSampleAvatar;
   if(!p.highlights.length)p.highlights=profileSampleHighlights.map(item=>({...item}));
   else p.highlights=p.highlights.map((item,i)=>!item.src&&profileSampleHighlights[i]?{...item,src:profileSampleHighlights[i].src}:item);
   refresh('content');
  });
 }
 function visual(){
  section('个人主页 · 经典视觉');
  hint('铃铛、推荐账号及三个分栏图标使用兔兔提供的统一 SVG。');
  section('操作栏 · Squircle');
  range('圆角半径','radius',4,14,.25,p);
  range('曲率平滑度','smoothing',0,1,.05,p);
  command('恢复操作栏默认参数',()=>{p.radius=8;p.smoothing=.9;refresh('visual');});
  section('分栏选中状态');
  segments([[0,'九宫格'],[1,'Reels'],[2,'被标记']],p.tab,v=>{p.tab=v;draw();});
  hint('三个分栏仅切换选中视觉，不进入私信或推荐帖子。');
 }
 function layout(){
  section('页面组成');
  toggle('顶部导航','showNavigation',p);toggle('通知铃铛','showBell',p);
  toggle('显示外部链接','showLink',p);toggle('显示 Threads','showThreads',p);
  toggle('显示操作栏','showActions',p);toggle('显示推荐账号按钮','showAdd',p);
  toggle('显示精选快拍','showHighlights',p);toggle('显示分栏导航','showTabs',p);
  section('照片墙');command('批量添加照片',addPhotos);command('管理照片与角标',()=>openPanel('gallery'));gridSettings();
 }
 function click(key,index){
  if(key==='profile-avatar')chooseAvatar();
  else if(key==='profile-account')openPanel('account');
  else if(key==='profile-bio')openPanel('bio');
  else if(key==='profile-follow'){p.followed=!p.followed;draw();if(api.current()==='actions')openPanel('actions');}
  else if(key==='profile-actions')openPanel('actions');
  else if(key==='profile-highlight'){highlightIndex=index;openPanel('highlight');}
  else if(key==='profile-tab'){p.tab=index;draw();if(api.current()==='visual')openPanel('visual');}
  else if(key==='profile-grid'){
   if(p.grid[index]){photoIndex=index;openPanel('photo');}else addPhotos();
  }
 }
 return {click,panels:{content:['主页内容',content],visual:['主页精修',visual],layout:['主页构图',layout],account:['账号资料',account],bio:['个人简介',bio],actions:['操作按钮',actions],highlights:['精选快拍',highlights],highlight:['编辑精选',highlight],gallery:['照片墙',gallery],photo:['编辑照片',photo]}};
}
