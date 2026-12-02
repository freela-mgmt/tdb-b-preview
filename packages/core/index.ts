import { z } from 'zod';
export const configSchema = z.object({ basePath: z.string().refine(v => v === '' || /^\/[a-zA-Z0-9/-]+$/.test(v)), siteUrl: z.url(), infra: z.object({ config: z.object({ provider: z.enum(['json', 'env']) }), cms: z.object({ provider: z.string(), json: z.object({ locale: z.string() }) }) }) });
export type SiteConfig = z.infer<typeof configSchema>;
export interface ConfigManager { get(): SiteConfig; }
export class JsonConfigManager implements ConfigManager { constructor(private readonly input: unknown) {} get() { return configSchema.parse(this.input); } }
export class EnvConfigManager implements ConfigManager { constructor(private readonly input: unknown, private readonly env: Record<string, string | undefined>) {} get() { const config = configSchema.parse(this.input); return configSchema.parse({ ...config, basePath: this.env.SITE_BASE_PATH ?? config.basePath }); } }
export abstract class AbstractFactory<TService, TInfra> { constructor(protected readonly config: ConfigManager) {} make(): TService { return this.makeService(this.makeInfra()); } protected abstract makeService(infra: TInfra): TService; protected abstract makeInfra(): TInfra; }
export function assetPath(basePath: string, path: string) { return `${basePath}${path}`; }
