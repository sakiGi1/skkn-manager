import { handler } from '../netlify/functions/users';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
