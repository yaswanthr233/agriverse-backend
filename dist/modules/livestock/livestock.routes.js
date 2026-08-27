"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const livestock_controller_1 = require("./livestock.controller");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const role_middleware_1 = require("../../middleware/role.middleware");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const livestock_validation_1 = require("./livestock.validation");
const constants_1 = require("../../common/constants");
const router = (0, express_1.Router)();
// Public routes
router.get('/marketplace', livestock_controller_1.livestockController.getMarketplace);
router.get('/:id', livestock_controller_1.livestockController.getById);
// Farmer authenticated routes
router.get('/my', auth_middleware_1.authenticate, (0, role_middleware_1.requireRole)(constants_1.Role.FARMER, constants_1.Role.ADMIN), livestock_controller_1.livestockController.getMyLivestock);
router.post('/', auth_middleware_1.authenticate, (0, role_middleware_1.requireRole)(constants_1.Role.FARMER, constants_1.Role.ADMIN), (0, validation_middleware_1.validateRequest)({ body: livestock_validation_1.livestockRequestSchema }), livestock_controller_1.livestockController.addLivestock);
router.put('/:id', auth_middleware_1.authenticate, (0, role_middleware_1.requireRole)(constants_1.Role.FARMER, constants_1.Role.ADMIN), (0, validation_middleware_1.validateRequest)({ body: livestock_validation_1.livestockRequestSchema }), livestock_controller_1.livestockController.updateLivestock);
router.delete('/:id', auth_middleware_1.authenticate, (0, role_middleware_1.requireRole)(constants_1.Role.FARMER, constants_1.Role.ADMIN), livestock_controller_1.livestockController.deleteLivestock);
exports.default = router;
