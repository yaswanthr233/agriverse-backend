"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = notFoundHandler;
const ApiResponse_1 = require("../common/ApiResponse");
function notFoundHandler(_req, res) {
    return res
        .status(404)
        .json(ApiResponse_1.ApiResponse.error('The requested endpoint or resource was not found', 'NOT_FOUND'));
}
