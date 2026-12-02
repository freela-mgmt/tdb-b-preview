import { makeContentFactory, getBuildConfiguration } from '../infra/factories/content/content.factory';
import type content from '../../content/es-EC/site.json';
type SiteContent=Omit<typeof content,'socialLinks'>&{socialLinks:Array<{text:string;url:string}>};
export function getContent():SiteContent{return makeContentFactory().make() as SiteContent;}
export const basePath=getBuildConfiguration().basePath;
export const siteUrl=getBuildConfiguration().siteUrl;
