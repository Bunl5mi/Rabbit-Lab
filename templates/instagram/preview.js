import {renderFeed} from './feed.js';
import {applySquircle} from '../../studio/core/squircle.js';
export function prepareInstagram(root,d){
 root.querySelectorAll('.ig-post-follow').forEach(node=>{
  if(node.offsetWidth&&node.offsetHeight)applySquircle(node,Number(d.radius),Number(d.smoothing));
 });
 root.querySelectorAll('.ig-post-counter').forEach(node=>{
  if(node.offsetWidth&&node.offsetHeight)applySquircle(node,10,.3);
 });
}
export function render(root,d){
 const page=document.createElement('article');
 page.className='lab-instagram'+(d.dark?' dark':'');
 page.dataset.gradient=d.gradient;
 renderFeed(page,d);
 root.replaceChildren(page);
 prepareInstagram(page,d);
 requestAnimationFrame(()=>{if(page.isConnected)prepareInstagram(page,d);});
}
