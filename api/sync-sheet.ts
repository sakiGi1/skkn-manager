import { handler } from '../netlify/functions/sync-sheet';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
