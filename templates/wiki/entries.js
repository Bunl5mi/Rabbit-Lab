import {importWikiEntries} from '../../studio/core/library.js';
function connect(){return new Promise((resolve,reject)=>{
 const request=indexedDB.open('rabbitLabWikiEntries',1);
 request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains('entries'))db.createObjectStore('entries',{keyPath:'id'});};
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('请关闭其他工作室页面后再试'));
});}
async function transaction(mode,action){
 const db=await connect();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('entries',mode);const store=tx.objectStore('entries');let result;
  const request=action(store);request.onsuccess=()=>{result=request.result;};
  tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('储存操作已取消'));
 });}finally{db.close();}
}
export async function migrateLegacyWiki(){
 const records=await transaction('readonly',store=>store.getAll());
 return importWikiEntries(Array.isArray(records)?records:[]);
}
export function entriesPanel(root,api){
 function draw(){
  if(api.current())api.open('library','wiki');
 }
 draw();
}
