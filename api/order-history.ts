import { handler } from '../netlify/functions/order-history';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
