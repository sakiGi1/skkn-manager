import { handler } from '../netlify/functions/order-update';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
