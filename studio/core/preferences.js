const LAST='rabbitLabWorkspace:last:v1';
const PREFIX='rabbitLabWorkspace:view:v1:';
const memory=new Map();
const clamp=(v,min,max,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback;
function read(key){
 try{return localStorage.getItem(key);}catch{return null;}
}
function write(key,value){
 try{localStorage.setItem(key,value);return true;}catch{return false;}
}
export function lastTemplate(templates){
 const id=read(LAST);
 return templates.get(id)||templates.values().next().value;
}
export function rememberTemplate(id){
 if(typeof id==='string'&&id)write(LAST,id);
}
export function readView(id){
 let raw=memory.get(id);
 if(!raw){try{raw=JSON.parse(read(PREFIX+id)||'{}');}catch{raw={};}}
 if(!raw||typeof raw!=='object')raw={};
 return {
  zoom:clamp(raw.zoom,.5,1.5,1),
  top:clamp(raw.top,0,10000000,0),
  left:clamp(raw.left,0,100000,0),
  inner:clamp(raw.inner,0,10000000,0),
  tab:Math.floor(clamp(raw.tab,0,30,0)),
  height:clamp(raw.height,120,1600,0)
 };
}
export function rememberView(id,value){
 if(!id)return;
 const next={...readView(id),...value};memory.set(id,next);
 write(PREFIX+id,JSON.stringify(next));
}
