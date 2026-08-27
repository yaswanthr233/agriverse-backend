"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchService = exports.SearchService = void 0;
const database_1 = require("../../config/database");
class SearchService {
    async search(queryStr, typesStr = 'products,schemes') {
        if (!queryStr || queryStr.trim().length < 2) {
            return {
                query: queryStr || '',
                products: [],
                schemes: [],
                users: [],
                totalHits: 0,
            };
        }
        const q = queryStr.trim();
        const types = typesStr.toLowerCase();
        const searchProducts = types.includes('products');
        const searchSchemes = types.includes('schemes');
        const searchUsers = types.includes('users');
        const [products, schemes, users] = await Promise.all([
            searchProducts
                ? database_1.prisma.product.findMany({
                    where: {
                        isActive: true,
                        OR: [
                            { name: { contains: q, mode: 'insensitive' } },
                            { description: { contains: q, mode: 'insensitive' } },
                            { brand: { contains: q, mode: 'insensitive' } },
                            { category: { contains: q, mode: 'insensitive' } },
                        ],
                    },
                    take: 10,
                })
                : [],
            searchSchemes
                ? database_1.prisma.governmentScheme.findMany({
                    where: {
                        OR: [
                            { name: { contains: q, mode: 'insensitive' } },
                            { category: { contains: q, mode: 'insensitive' } },
                            { description: { contains: q, mode: 'insensitive' } },
                        ],
                    },
                    take: 10,
                })
                : [],
            searchUsers
                ? database_1.prisma.user.findMany({
                    where: {
                        deletedAt: null,
                        OR: [
                            { fullName: { contains: q, mode: 'insensitive' } },
                            { email: { contains: q, mode: 'insensitive' } },
                        ],
                    },
                    take: 10,
                })
                : [],
        ]);
        const mappedProducts = products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: String(p.price),
            imageUrl: p.imageUrl,
        }));
        const mappedSchemes = schemes.map((s) => ({
            id: s.id,
            name: s.name,
            category: s.category,
            benefit: s.benefitAmount,
            deadline: s.deadline,
        }));
        const mappedUsers = users.map((u) => ({
            id: u.id,
            fullName: u.fullName,
            email: u.email,
            role: u.role,
        }));
        return {
            query: q,
            products: mappedProducts,
            schemes: mappedSchemes,
            users: mappedUsers,
            totalHits: mappedProducts.length + mappedSchemes.length + mappedUsers.length,
        };
    }
}
exports.SearchService = SearchService;
exports.searchService = new SearchService();
