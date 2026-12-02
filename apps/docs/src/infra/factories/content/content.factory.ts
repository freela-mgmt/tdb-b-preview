import { JsonConfigManager, EnvConfigManager, AbstractFactory } from '@barber/core';
import type { CmsPort } from '../../../domain/ports/cms/cms.port';
import { JsonCmsAdapter } from '../../adapters/cms/json/json-cms.adapter';
import content from '../../../../content/en-US/site.json';
export class ContentFactory extends AbstractFactory<unknown, CmsPort> { protected makeInfra() { const config = this.config.get(); const registry: Record<string, () => CmsPort> = { json: () => new JsonCmsAdapter(content) }; if (!registry[config.infra.cms.provider]) throw new Error('Unknown CMS provider'); if (config.infra.cms.json.locale !== 'en-US') throw new Error('Unsupported locale'); return registry[config.infra.cms.provider](); } protected makeService(infra: CmsPort) { return infra.read(); } }

import settings from '../../../../config/default.json';
export function makeContentFactory(env: Record<string,string|undefined> = process.env) { const provider = env.CONFIG_PROVIDER ?? settings.infra.config.provider; const managers = {json: () => new JsonConfigManager(settings), env: () => new EnvConfigManager(settings,env)}; if (!(provider in managers)) throw new Error('Unknown config provider'); return new ContentFactory(managers[provider as keyof typeof managers]()); }
export function getBuildConfiguration() { return new JsonConfigManager(settings).get(); }
