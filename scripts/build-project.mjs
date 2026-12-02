import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const settings=JSON.parse(readFileSync('config/workflow.json','utf8'));
const storybook=process.argv.includes('--storybook')||process.env.ENABLE_STORYBOOK==='true'||settings.tooling.storybook===true;
console.log(`Building web/docs; Storybook ${storybook?'enabled':'disabled'}. Automated tests and lint are not part of this command.`);
execFileSync('pnpm',['exec','turbo','run','build','--concurrency=1','--filter=@barber/web','--filter=@barber/docs',...(storybook?['--filter=@barber/storybook']:[])],{stdio:'inherit'});
