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
export function detachRole(item){
 return {...item,roleId:'',roleSync:''};
}
function transform(template,data,visit){
 if(!data||typeof data!=='object'||!['tweet','weread'].includes(template))return data;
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
function updatePerson(item,role,account,detach=false){
 if(!role||item.roleId!==role.id)return item;
 const mask=roleMask(item);
 if(!mask)return detach?detachRole(item):item;
 const values=characterValues(role);
 const patch={};
 for(const [key,flag] of fields){
  if(!account&&(key==='verified'||key==='handle'))continue;
  if(mask.includes(flag)&&item[key]!==values[key])patch[key]=values[key];
 }
 if(detach){patch.roleId='';patch.roleSync='';}
 return Object.keys(patch).length?{...item,...patch}:item;
}
export function syncRole(template,data,role,detach=false){
 return transform(template,data,(item,account)=>updatePerson(item,role,account,detach));
}
export function unlinkAllRoles(template,data){
 return transform(template,data,item=>item.roleId||item.roleSync?detachRole(item):item);
}
export function linkedIds(template,data){
 const ids=new Set();
 transform(template,data,item=>{if(roleMask(item))ids.add(item.roleId);return item;});
 return ids;
}
export function applyRoleMap(template,data,roles){
 if(!roles?.size)return data;
 return transform(template,data,(item,account)=>{
  if(!roleMask(item))return item;
  const role=roles.get(item.roleId);
  return role?updatePerson(item,role,account):item;
 });
}
export async function resolveRoles(template,data){
 const ids=linkedIds(template,data);
 const roles=new Map();
 for(const id of ids){
  const role=await getCharacter(id);
  if(role)roles.set(id,role);
 }
 return applyRoleMap(template,data,roles);
}
