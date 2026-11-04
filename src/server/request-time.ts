import 'server-only';
import {cache} from 'react';
// One clock value per server render, passed explicitly to client components.
export const getRequestTime=cache(async()=>Date.now());
