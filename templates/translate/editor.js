export function exchangeContent(api){
  if(!api.current())return;
  const d=api.read();
  api.patch({
   fromLanguage:d.toLanguage.trim()||'Russian',
   toLanguage:d.fromLanguage.trim()||'Chinese (Mandarin, Simplified)',
   sourceText:d.resultText,
   sourceHtml:d.resultHtml||'',
   resultText:d.sourceText,
   resultHtml:d.sourceHtml||''
  });
  api.toast('已交换语言与文字');
}
