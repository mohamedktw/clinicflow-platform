import type { RequestHandler } from 'express';
import { z } from 'zod';
import { AppointmentService } from './appointment.service.js';
import { cancelAppointmentSchema, createAppointmentSchema, listAppointmentsSchema } from './appointment.schemas.js';

const service = new AppointmentService();

export const createAppointment: RequestHandler = async (req, res, next) => {
  try {
    const input = createAppointmentSchema.parse(req.body);
    const result = await service.create(req.user!.id, input, req.requestId);
    res.status(201).json({ data: result, requestId: req.requestId });
  } catch (error) { next(error); }
};
export const cancelAppointment: RequestHandler = async (req, res, next) => {
  try {
    const input = cancelAppointmentSchema.parse(req.body);
    const id = z.string().min(1).parse(req.params['id']);
    const result = await service.cancel(id, req.user!.id, req.user!.role, input.reason, input.expectedVersion, req.requestId);
    res.json({ data: result, requestId: req.requestId });
  } catch (error) { next(error); }
};
export const listAppointments: RequestHandler = async (req, res, next) => {
  try {
    const input = listAppointmentsSchema.parse(req.query);
    const result = await service.list(input, req.user!.id, req.user!.role);
    res.json({ data: result, requestId: req.requestId });
  } catch (error) { next(error); }
};
