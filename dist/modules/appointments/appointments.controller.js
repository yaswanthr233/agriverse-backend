"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentController = exports.AppointmentController = void 0;
const appointments_service_1 = require("./appointments.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class AppointmentController {
    async bookAppointment(req, res, next) {
        try {
            const result = await appointments_service_1.appointmentService.bookAppointment(req.user.id, req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(result, 'Appointment booked successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getMyAppointments(req, res, next) {
        try {
            const list = await appointments_service_1.appointmentService.getMyAppointments(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(list, 'Appointments retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getVetSchedule(req, res, next) {
        try {
            const schedule = await appointments_service_1.appointmentService.getVetSchedule(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(schedule, 'Vet schedule retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getVetEarnings(req, res, next) {
        try {
            const earnings = await appointments_service_1.appointmentService.getVetEarnings(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(earnings, 'Vet earnings retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateStatus(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const status = req.query.status;
            const vetNotes = req.query.vetNotes;
            const result = await appointments_service_1.appointmentService.updateStatus(req.user.id, id, status, vetNotes);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Appointment status updated'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AppointmentController = AppointmentController;
exports.appointmentController = new AppointmentController();
