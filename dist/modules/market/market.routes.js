"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const market_controller_1 = require("./market.controller");
const router = (0, express_1.Router)();
// Public endpoint
router.get('/', market_controller_1.marketPriceController.getPrices);
exports.default = router;
