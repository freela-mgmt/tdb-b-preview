import {z} from 'zod';
export const contentSchema=z.object({"title":z.string(),"description":z.string(),"sections":z.array(z.object({"title":z.string(),"text":z.string()}))});
