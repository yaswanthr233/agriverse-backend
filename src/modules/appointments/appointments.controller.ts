import { Request, Response, NextFunction } from 'express';
import { appointmentService } from './appointments.service';
import { ApiResponse } from '../../common/ApiResponse';
import { AppointmentStatus } from '../../common/constants';

export class AppointmentController {
  async bookAppointment(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await appointmentService.bookAppointment(req.user!.id, req.body);
      return res.status(201).json(ApiResponse.success(result, 'Appointment booked successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMyAppointments(req: Request, res: Response, next: NextFunction) {
    try {
      const list = await appointmentService.getMyAppointments(req.user!.id);
      return res.status(200).json(ApiResponse.success(list, 'Appointments retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getVetSchedule(req: Request, res: Response, next: NextFunction) {
    try {
      const schedule = await appointmentService.getVetSchedule(req.user!.id);
      return res.status(200).json(ApiResponse.success(schedule, 'Vet schedule retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getVetEarnings(req: Request, res: Response, next: NextFunction) {
    try {
      const earnings = await appointmentService.getVetEarnings(req.user!.id);
      return res.status(200).json(ApiResponse.success(earnings, 'Vet earnings retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const status = req.query.status as AppointmentStatus;
      const vetNotes = req.query.vetNotes as string | undefined;
      const result = await appointmentService.updateStatus(req.user!.id, id, status, vetNotes);
      return res.status(200).json(ApiResponse.success(result, 'Appointment status updated'));
    } catch (error) {
      next(error);
    }
  }
}

export const appointmentController = new AppointmentController();
