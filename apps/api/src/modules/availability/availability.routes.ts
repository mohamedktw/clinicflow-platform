import { Router } from 'express';
import { z } from 'zod';
import { AvailabilityService } from './availability.service.js';

const router = Router();
const service = new AvailabilityService();
const querySchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), timezone: z.string().min(1).default('America/Toronto') });
router.get('/:providerId/slots', async (req, res, next) => {
  try {
    const query = querySchema.parse(req.query);
    const slots = await service.getSlots(req.params['providerId'], query.date, query.timezone);
    res.json({ data: slots, requestId: req.requestId });
  } catch (error) { next(error); }
});
export default router;
