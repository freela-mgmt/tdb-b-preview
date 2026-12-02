import type {CmsPort} from '../../../../domain/ports/cms/cms.port';
import {validateContent} from './content.schema';
export class JsonCmsAdapter implements CmsPort{constructor(private readonly content:unknown){} read(){return validateContent(this.content);}}
