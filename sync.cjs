// A stable GitHub Release or the "portfolio" topic marks a completed project.
// "no-profile" opts out. Only the marked section of README.md is managed.
const fs = require('node:fs');
const owner = 'Jonden-ye';
async function api(path, optional=false) {
  const response = await fetch('https://api.github.com/'+path, {
    headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github+json'},
    signal:AbortSignal.timeout(20000)
  });
  if(optional && response.status===404) return null;
  if(!response.ok) throw Error(path+' '+response.status);
  return response.json();
}
function eligible(r) {
  return r.owner.login===owner && r.visibility==='public' && !r.private && !r.fork &&
    !r.archived && !r.disabled && !r.topics.includes('no-profile') &&
    ![owner,'night-werewolf','spec-assistant'].includes(r.name) && /^[a-zA-Z0-9_.-]+$/.test(r.name);
}
function section(md, rows) {
  const a='<!-- portfolio:start -->', b='<!-- portfolio:end -->';
  if(md.split(a).length!==2 || md.split(b).length!==2 || md.indexOf(a)>md.indexOf(b)) throw Error('Check README markers');
  const lines=rows.length?['','### 新发布的作品','',...rows,'']:[];
  return md.slice(0,md.indexOf(a))+[a,...lines,b].join('\n')+md.slice(md.indexOf(b)+b.length);
}
async function main(){
  const rows=[];
  for(let page=1;;page++){
    const repos=await api('users/'+owner+'/repos?type=owner&per_page=100&sort=created&direction=desc&page='+page);
    for(const r of repos.filter(eligible)){
      if(!r.topics.includes('portfolio') && !await api('repos/'+owner+'/'+r.name+'/releases/latest',true)) continue;
      const desc=Array.from((r.description||'').replace(/\s+/g,' ').trim()).slice(0,100).join('').replace(/[&<>()*_\[\]~@!#|\\`]/g,c=>'&#'+c.charCodeAt(0)+';');
      rows.push('- **['+r.name+'](https://github.com/'+owner+'/'+r.name+')**'+(desc?'　'+desc:''));
    }
    if(repos.length<100) break;
  }
  const file='README.md';
  fs.writeFileSync(file,section(fs.readFileSync(file,'utf8'),rows));
  console.log('Additional public projects:',rows.length);
}
if(require.main===module) main().catch(err=>{console.error(err);process.exitCode=1});
module.exports={eligible,section};
