import { Router } from 'express';
import { authenticate } from '../../common/middleware/authenticate.js';
import { authorize } from '../../common/middleware/authorize.js';
import { cancelAppointment, createAppointment, listAppointments } from './appointment.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', listAppointments);
router.post('/', authorize('CUSTOMER', 'STAFF'), createAppointment);
router.post('/:id/cancel', authorize('CUSTOMER', 'STAFF'), cancelAppointment);
export default router;
