/* node tools/standalone.cjs [destination.html] — pure Node, no bundler or network. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const base=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(base,p),'utf8');
const destination=path.resolve(process.argv[2]||path.join(base,'dist','Refrain-Chapter1.html'));
if(path.resolve(base,'index.html')===destination) throw Error('Choose a separate output filename');
const embedded={};
for (const p of fs.readdirSync(path.join(base,'assets')).sort()) {
  const type=p.endsWith('.svg')?'svg+xml':'png';
  embedded['assets/'+p]='data:image/'+type+';base64,'+fs.readFileSync(path.join(base,'assets',p)).toString('base64');
}
let html=read('index.html')
  .replace(/^\s*<link rel="preload".+?>/gm,'')
  .replace('assets/bell.svg',embedded['assets/bell.svg'])
  .replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g,(_,p)=>'<style>\n'+read(p)+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>{
    const js=read(p).replace(/'assets\/[^']+\.png'/g,s=>{
      const payload=embedded[s.slice(1,-1)];
      if(!payload) throw Error('Missing image '+s);
      return JSON.stringify(payload);
    });
    return '<script>\n/* '+p+' */\n'+js.replace(/<\/script/ig,'<\\/script')+'\n</script>';
  });
fs.mkdirSync(path.dirname(destination),{recursive:true});
fs.writeFileSync(destination,html,'utf8');
console.log('Wrote',destination,Buffer.byteLength(html),'bytes');
