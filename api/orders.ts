import { handler } from '../netlify/functions/orders';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
