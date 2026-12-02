import {cpSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs';
const settings=JSON.parse(readFileSync('config/workflow.json','utf8'));
const storybook=process.env.ENABLE_STORYBOOK==='true'||settings.tooling.storybook===true;
rmSync('dist',{recursive:true,force:true});mkdirSync('dist',{recursive:true});
cpSync('apps/web/out','dist',{recursive:true});cpSync('apps/docs/out','dist/docs',{recursive:true});
if(storybook)cpSync('apps/storybook/storybook-static','dist/storybook',{recursive:true});
writeFileSync('dist/.nojekyll','');
console.log(`Assembled web/docs; Storybook ${storybook?'included':'not included'}.`);
