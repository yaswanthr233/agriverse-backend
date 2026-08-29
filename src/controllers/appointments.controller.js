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

  async getAppointmentById(req, res, next) {
    try {
      const id = req.params.id;
      const appt = await appointmentService.getAppointmentById(req.user.id, req.user.role, id);
      res.status(200).json(ApiResponse.success(appt));
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const id = req.params.id;
      const status = req.body?.status || req.query?.status;
      const vetNotes = req.body?.vetNotes !== undefined ? req.body.vetNotes : req.query?.vetNotes;
      const updated = await appointmentService.updateStatus(req.user.id, id, status, vetNotes);
      res.status(200).json(ApiResponse.success(updated, 'Appointment status updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async cancelAppointment(req, res, next) {
    try {
      const id = req.params.id;
      const reason = req.body?.reason || req.body?.notes;
      const updated = await appointmentService.cancelByFarmer(req.user.id, id, reason);
      res.status(200).json(ApiResponse.success(updated, 'Appointment cancelled successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const appointmentController = new AppointmentController();
