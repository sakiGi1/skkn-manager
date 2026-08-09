import { handler } from '../netlify/functions/auth-me';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
