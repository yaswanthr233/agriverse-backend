import { appointmentService } from '../services/appointments.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class AppointmentController {
  async bookAppointment(req, res, next) {
    try {
      const appt = await appointmentService.bookAppointment(req.user.id, req.body);
      res.status(201).json(ApiResponse.success(appt, 'Appointment booked successfully'));
    } catch (err) {
      next(err);
    }
  }

  async getMyAppointments(req, res, next) {
    try {
      const list = await appointmentService.getMyAppointments(req.user.id);
      res.status(200).json(ApiResponse.success(list));
    } catch (err) {
      next(err);
    }
  }

  async getVetSchedule(req, res, next) {
    try {
      const list = await appointmentService.getVetSchedule(req.user.id);
      res.status(200).json(ApiResponse.success(list));
    } catch (err) {
      next(err);
    }
  }

  async getVetEarnings(req, res, next) {
    try {
      const earnings = await appointmentService.getVetEarnings(req.user.id);
      res.status(200).json(ApiResponse.success(earnings));
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const { status, vetNotes } = req.body;
      const updated = await appointmentService.updateStatus(req.user.id, id, status, vetNotes);
      res.status(200).json(ApiResponse.success(updated, 'Appointment status updated successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const appointmentController = new AppointmentController();
