import {renderFeed} from './feed.js';
import {renderProfile} from './profile.js';
import {applySquircle,applyCapsule} from '../../studio/core/squircle.js';
export function prepareInstagram(root,d){
 if(d.page==='profile'&&d.profile){
  root.querySelectorAll('.igp-action,.igp-add').forEach(node=>{
   if(node.offsetWidth&&node.offsetHeight)applySquircle(node,Number(d.profile.radius),Number(d.profile.smoothing));
  });
  return;
 }
 root.querySelectorAll('.ig-post-follow').forEach(node=>{
  if(node.offsetWidth&&node.offsetHeight)applySquircle(node,Number(d.radius),Number(d.smoothing));
 });
 root.querySelectorAll('.ig-post-counter').forEach(node=>{
  if(node.offsetWidth&&node.offsetHeight)applyCapsule(node,.7);
 });
}
export function render(root,d){
 const page=document.createElement('article');
 page.className='lab-instagram'+(d.dark?' dark':'');
 page.dataset.gradient=d.gradient;
 if(d.page==='profile'&&d.profile)renderProfile(page,d);
 else renderFeed(page,d);
 root.replaceChildren(page);
 prepareInstagram(page,d);
 requestAnimationFrame(()=>{if(page.isConnected)prepareInstagram(page,d);});
}
