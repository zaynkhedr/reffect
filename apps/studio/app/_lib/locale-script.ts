/**
 * Sets the page's language and direction before the first paint, in the order strings.ts picks a language:
 * the site's cookie, the saved choice, then the browser's languages.
 */
export const localeScript = `(function(){try{
var all='en ar de es fr it pt-BR pt-PT ru ja ko zh fa he hi'.split(' ');
var cookie=(document.cookie.match(/(?:^|; )NEXT_LOCALE=([^;]*)/)||[])[1];
var pick=all.indexOf(cookie)>-1?cookie:null;
if(!pick){try{var saved=localStorage.getItem('diamotion.studio.locale');if(all.indexOf(saved)>-1)pick=saved}catch(e){}}
var list=navigator.languages||[];
for(var i=0;!pick&&i<list.length;i++){var l=list[i].toLowerCase(),base=l.split('-')[0];
pick=all.filter(function(c){return c.toLowerCase()===l})[0]||(base==='pt'?(l==='pt'?'pt-BR':'pt-PT'):all.indexOf(base)>-1?base:null)}
pick=pick||'en';
var el=document.documentElement;el.lang=pick;el.dir=/^(ar|fa|he)$/.test(pick)?'rtl':'ltr';
}catch(e){}})();`;
