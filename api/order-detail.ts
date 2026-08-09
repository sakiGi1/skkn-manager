import { handler } from '../netlify/functions/order-detail';
import { handleVercel } from './_vercel_adapter';
export default handleVercel(handler);
