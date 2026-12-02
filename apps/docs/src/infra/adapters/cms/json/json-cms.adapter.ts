import type { CmsPort } from '../../../../domain/ports/cms/cms.port';
import {contentSchema} from './content.schema';
export class JsonCmsAdapter implements CmsPort { constructor(private readonly content: unknown) {} read() { return contentSchema.parse(this.content); } }
