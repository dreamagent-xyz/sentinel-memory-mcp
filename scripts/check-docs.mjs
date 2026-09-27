import { readdirSync,readFileSync,existsSync } from 'node:fs';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const skip=new Set(['node_modules','.git','.cache','work','models','data','dist']);
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>skip.has(e.name)?[]:e.isDirectory()?walk(resolve(dir,e.name)):[resolve(dir,e.name)]);}
const files=walk(root).filter(f=>/\.md$/.test(f));let links=0;const errors=[];
for(const file of files){const source=readFileSync(file,'utf8').replace(/```[\s\S]*?```/g,'');for(const match of source.matchAll(/(?:!?\[[^\]]*\]\(([^)]+)\)|(?:src|href)="([^"]+)")/g)){let target=match[1]??match[2];if(/^(?:https?:|mailto:|#)/.test(target))continue;target=target.split('#')[0].split('?')[0];if(!target)continue;links++;if(!existsSync(resolve(dirname(file),decodeURIComponent(target))))errors.push(`${file.slice(root.length+1)} -> ${target}`);}}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log(`Documentation check passed: ${files.length} Markdown files, ${links} local links/assets. External URLs and anchors are not validated.`);
