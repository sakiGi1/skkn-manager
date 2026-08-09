import { handler } from '../netlify/functions/dashboard';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
