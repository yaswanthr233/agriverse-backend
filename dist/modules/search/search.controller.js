"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchController = exports.SearchController = void 0;
const search_service_1 = require("./search.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class SearchController {
    async search(req, res, next) {
        try {
            const q = req.query.q || '';
            const types = req.query.types || 'products,schemes';
            const results = await search_service_1.searchService.search(q, types);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(results, 'Search completed successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.SearchController = SearchController;
exports.searchController = new SearchController();
