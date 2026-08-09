import { handler } from '../netlify/functions/auth-login';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
