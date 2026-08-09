import { handler } from '../netlify/functions/order-images';
import { handleVercel } from './_vercel_adapter';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default handleVercel(handler);
