import tweet from '../templates/tweet/index.js?v=picker-d557eec';
import notes from '../templates/notes/index.js';
import translate from '../templates/translate/index.js';
import douban from '../templates/douban/index.js';
import weread from '../templates/weread/index.js?v=picker-d557eec';
import kindle from '../templates/kindle/index.js?v=138';
import wiki from '../templates/wiki/index.js';
export const templates=new Map();
export function registerTemplate(template){
 if(!template.id||templates.has(template.id))throw new Error('模板标识无效或重复');
 templates.set(template.id,template);
}
registerTemplate(tweet);
registerTemplate(notes);
registerTemplate(translate);
registerTemplate(douban);
registerTemplate(weread);
registerTemplate(kindle);
registerTemplate(wiki);