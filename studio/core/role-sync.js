import {getCharacter,characterValues} from './characters.js?v=roles-cf4faad';

const fields=[['name','n'],['avatar','a'],['handle','h'],['verified','v']];
export const accountMask='nahv';
export const personMask='na';
export function roleMask(item){
 const value=item?.roleSync;
 return item?.roleId&&typeof value==='string'&&/^1n?a?h?v?$/.test(value)?value:'';
}
export function roleSelection(role,account=false){
 const values=characterValues(role);
 return {...(account?values:{roleId:values.roleId,name:values.name,avatar:values.avatar}),roleSync:'1'+(account?accountMask:personMask)};
}
export function localRoleEdit(item,values){
 const mask=roleMask(item);
 if(!mask||Object.hasOwn(values,'roleId')||Object.hasOwn(values,'roleSync'))return values;
 let next=mask;
 for(const [key,flag] of fields){
  if(Object.hasOwn(values,key)&&values[key]!==item[key])next=next.replace(flag,'');
 }
 return next===mask?values:{...values,roleSync:next};
}
export function localWikiRoleEdit(item,values){
 const mask=roleMask(item);
 if(!mask||Object.hasOwn(values,'roleId')||Object.hasOwn(values,'roleSync'))return values;
 let next=mask;
 if(Object.hasOwn(values,'name')&&values.name!==item.name)next=next.replace('n','');
 if(Object.hasOwn(values,'image')&&values.image!==item.image)next=next.replace('a','');
 return next===mask?values:{...values,roleSync:next};
}
export function detachRole(item){
 return {...item,roleId:'',roleSync:''};
}
function updatePerson(item,role,account,detach=false){
 if(!role||item.roleId!==role.id)return item;
 const mask=roleMask(item);
 if(!mask)return detach?detachRole(item):item;
 const values=characterValues(role);const patch={};
 for(const [key,flag] of fields){
  if(!account&&(key==='verified'||key==='handle'))continue;
  if(mask.includes(flag)&&item[key]!==values[key])patch[key]=values[key];
 }
 if(detach){patch.roleId='';patch.roleSync='';}
 return Object.keys(patch).length?{...item,...patch}:item;
}
function updateWikiPerson(item,role,detach=false){
 if(!role||item.roleId!==role.id)return item;
 const mask=roleMask(item);
 if(!mask)return detach?detachRole(item):item;
 const values=characterValues(role);const patch={};
 if(mask.includes('n')&&item.name!==values.name)patch.name=values.name;
 if(mask.includes('a')&&item.image!==values.avatar)patch.image=values.avatar;
 if(detach){patch.roleId='';patch.roleSync='';}
 return Object.keys(patch).length?{...item,...patch}:item;
}
function updateWiki(data,role,detach=false){
 if(!Array.isArray(data?.blocks))return data;
 let blocks=null;
 data.blocks.forEach((block,index)=>{
  if(block?.type!=='relations'||!Array.isArray(block.items))return;
  let items=null;
  block.items.forEach((item,itemIndex)=>{
   const next=updateWikiPerson(item,role,detach);
   if(next!==item){if(!items)items=block.items.slice();items[itemIndex]=next;}
  });
  if(items){if(!blocks)blocks=data.blocks.slice();blocks[index]={...block,items};}
 });
 return blocks?{...data,blocks}:data;
}
function transform(template,data,visit){
 if(!data||typeof data!=='object')return data;
 if(template==='wiki')return visit(data,false);
 if(template==='douban'){
  let result=visit(data,true);
  if(data.other&&typeof data.other==='object'){
   const other=visit(data.other,true);
   if(other!==data.other)result={...result,other};
  }
  return result;
 }
 if(!['tweet','weread'].includes(template))return data;
 let result=template==='tweet'?visit(data,true):data;
 const key=template==='tweet'?'comments':'reviews';
 const list=data[key];
 if(!Array.isArray(list))return result;
 let next=null;
 for(let i=0;i<list.length;i++){
  const item=list[i];if(!item||typeof item!=='object')continue;
  const updated=visit(item,template==='tweet');
  if(updated!==item){if(!next)next=list.slice();next[i]=updated;}
 }
 if(next)result={...result,[key]:next};
 return result;
}
export function syncRole(template,data,role,detach=false){
 if(template==='wiki'){
  if(!role)return data;
  const update=source=>updateWiki(source,role,detach);
  return update(data);
 }
 return transform(template,data,(item,account)=>updatePerson(item,role,account,detach));
}
export function unlinkAllRoles(template,data){
 if(template==='wiki'){
  if(!Array.isArray(data?.blocks))return data;
  let result=data;
  for(const block of data.blocks){
   if(block?.type!=='relations'||!Array.isArray(block.items))continue;
   const items=block.items.map(item=>item?.roleId||item?.roleSync?detachRole(item):item);
   if(items.some((item,index)=>item!==block.items[index]))result={...result,blocks:result.blocks.map(current=>current===block?{...current,items}:current)};
  }
  return result;
 }
 return transform(template,data,item=>item.roleId||item.roleSync?detachRole(item):item);
}
export function linkedIds(template,data){
 const ids=new Set();
 if(template==='wiki'){
  for(const block of data?.blocks||[])for(const item of block?.type==='relations'?block.items||[]:[])if(roleMask(item))ids.add(item.roleId);
  return ids;
 }
 transform(template,data,item=>{if(roleMask(item))ids.add(item.roleId);return item;});
 return ids;
}
export function applyRoleMap(template,data,roles){
 if(!roles?.size)return data;
 if(template==='wiki'){
  let result=data;
  for(const block of data?.blocks||[]){
   if(block?.type!=='relations'||!Array.isArray(block.items))continue;
   const items=block.items.map(item=>{const role=roles.get(item?.roleId);return role?updateWikiPerson(item,role):item;});
   if(items.some((item,index)=>item!==block.items[index]))result={...result,blocks:result.blocks.map(current=>current===block?{...current,items}:current)};
  }
  return result;
 }
 return transform(template,data,(item,account)=>{
  if(!roleMask(item))return item;
  const role=roles.get(item.roleId);
  return role?updatePerson(item,role,account):item;
 });
}
export async function resolveRoles(template,data){
 const ids=linkedIds(template,data);const roles=new Map();
 for(const id of ids){const role=await getCharacter(id);if(role)roles.set(id,role);}
 return applyRoleMap(template,data,roles);
}
