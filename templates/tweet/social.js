import {renderFields} from '../../studio/ui/fields.js';

function randomRate(min,max){return min+(max-min)*Math.random()*Math.random();}
function randomInteger(min,max){return Math.floor(Math.random()*(max-min+1))+min;}
export function formatSocialNumber(value){
 const n=Math.max(0,Math.round(Number(value)));
 if(!Number.isFinite(n)||!n)return '';
 if(n>=10000)return (n/10000).toFixed(n>=100000?0:1).replace(/\.0$/,'')+'万';
 return String(n);
}
export function rollMetrics(){
 const level=Math.random();
 const views=level<.55?randomInteger(1000,30000):level<.88?randomInteger(30000,300000):level<.98?randomInteger(300000,1500000):randomInteger(1500000,8000000);
 const likes=Math.max(1,Math.round(views*randomRate(.008,.065)));
 let retweets=Math.round(likes*randomRate(.06,.24));
 let replies=Math.round(likes*randomRate(.012,.095));
 let bookmarks=Math.round(likes*randomRate(.025,.18));
 replies=Math.max(0,replies+randomInteger(-1,Math.max(1,Math.round(replies*.08))));
 retweets=Math.max(replies,retweets+randomInteger(-1,Math.max(1,Math.round(retweets*.06))));
 bookmarks=Math.max(0,bookmarks+randomInteger(-1,Math.max(1,Math.round(bookmarks*.06))));
 return {reply:formatSocialNumber(replies),retweet:formatSocialNumber(retweets),like:formatSocialNumber(likes),bookmark:formatSocialNumber(bookmarks),views:formatSocialNumber(views)};
}

export function rollCommentMetrics(views,index=0){
 const raw=String(views||'').trim().toLowerCase().replace(/[,，\s]/g,'');
 const multiplier=/[万w]$/.test(raw)?10000:/k$/.test(raw)?1000:/m$/.test(raw)?1000000:1;
 const parsed=parseFloat(raw)*multiplier;
 const base=Number.isFinite(parsed)&&parsed>0?parsed:randomInteger(2000,50000);
 const count=Math.max(1,Math.round(base*randomRate(.012,.18)*Math.max(.28,1-index*.13)));
 const like=Math.max(0,Math.round(count*randomRate(.003,.08)));
 return {views:formatSocialNumber(count),like:formatSocialNumber(like),retweet:formatSocialNumber(Math.round(like*randomRate(.01,.2))),reply:formatSocialNumber(Math.round(like*randomRate(.02,.35)))};
}
export function rollAllComments(comments,views){return comments.map((item,index)=>({...item,...rollCommentMetrics(views,index)}));}

export function renderMetrics(root,api){
 root.className='social-panel';
 const roll=document.createElement('button');roll.type='button';roll.className='social-roll';roll.textContent='ROLL 互动数据';
 roll.onclick=()=>{
  const next=rollMetrics(),data=api.read();
  if(data.commentsEnabled&&data.comments.length)next.comments=rollAllComments(data.comments,next.views);
  api.patch(next);api.toast(next.comments?'主推文与评论数据已生成':'互动数据已生成 · 可撤回');
 };
 const grid=document.createElement('div');grid.className='social-grid';
 root.append(roll,grid);
 const fields=[['reply','回复'],['retweet','转发'],['like','点赞'],['bookmark','书签'],['views','浏览量']].map(([key,label])=>({type:'text',key,label}));
 renderFields(grid,fields,api.read(),api.change,api.open);
 for(const input of grid.querySelectorAll('input')){input.placeholder='留空不显示';input.autocapitalize='off';input.spellcheck=false;}
 const hint=document.createElement('p');hint.className='hint';hint.textContent='支持 328、2.6万、12K 等自定义写法。';root.append(hint);
}

export function currentTime(){
 const n=new Date();
 return {time:String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'),date:n.getFullYear()+'/'+(n.getMonth()+1)+'/'+n.getDate()};
}
export function formatMeta(data){
 const value=data.timeSync?currentTime():data;
 return [value.time.trim(),value.date.trim(),data.views.trim()?data.views.trim()+' 次查看':''].filter(Boolean).join(' · ');
}
export function paintMeta(meta,data){
 const value=data.timeSync?currentTime():data;
 const dateTime=[value.time.trim(),value.date.trim()].filter(Boolean).join(' · ');
 meta.replaceChildren();
 if(dateTime)meta.append(document.createTextNode(dateTime));
 if(data.views.trim()){
  if(dateTime)meta.append(document.createTextNode(' · '));
  const views=document.createElement('span');views.className='tw-meta-views';views.textContent=data.views.trim();
  meta.append(views,document.createTextNode(' 次查看'));
 }
}
export function refreshTweetTime(root,data){
 if(!data.timeSync)return;
 const meta=root.querySelector('.tw-meta');
 if(!meta)return;
 const text=formatMeta(data);
 if(meta.textContent!==text)paintMeta(meta,data);
 const hint=document.getElementById('tweet-live-time');
 if(hint){const now=currentTime();const value='当前时间：'+now.time+' · '+now.date;if(hint.textContent!==value)hint.textContent=value;}
}
export function renderTime(root,api){
 root.className='social-time';
 const data=api.read();
 const controls=document.createElement('div');root.append(controls);
 const fields=[{type:'toggle',key:'timeSync',label:'自动同步当前时间'}];
 if(!data.timeSync){fields.push({type:'text',key:'time',label:'时间'},{type:'text',key:'date',label:'日期'});}
 renderFields(controls,fields,data,(key,value,merge)=>{
  if(key==='timeSync'){api.patch({timeSync:value});return;}
  api.change(key,value,merge);
 },api.open);
 if(data.timeSync){
  const hint=document.createElement('p');hint.id='tweet-live-time';hint.className='hint';const now=currentTime();hint.textContent='当前时间：'+now.time+' · '+now.date;root.append(hint);
 }else{
  controls.querySelector('#field-time').placeholder='例如：12:00';
  controls.querySelector('#field-date').placeholder='例如：2026/10/12';
 }
 const views=document.createElement('div');root.append(views);
 renderFields(views,[{type:'text',key:'views',label:'浏览量'},{type:'link',label:'编辑全部互动数据',to:'metrics'}],data,api.change,api.open);
}
