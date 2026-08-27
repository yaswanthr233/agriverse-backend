"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productService = exports.ProductService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
class ProductService {
    async getCatalog(category, search, page = 0, size = 12) {
        const skip = page * size;
        const where = { isActive: true };
        if (category) {
            where.category = category.toUpperCase();
        }
        if (search && search.trim()) {
            const q = search.trim();
            where.OR = [
                { name: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { brand: { contains: q, mode: 'insensitive' } },
            ];
        }
        const [total, items] = await Promise.all([
            database_1.prisma.product.count({ where }),
            database_1.prisma.product.findMany({
                where,
                include: { seller: { select: { fullName: true, email: true } } },
                skip,
                take: size,
                orderBy: { createdAt: 'desc' },
            }),
        ]);
        return {
            content: items.map(this.mapProduct),
            totalElements: total,
            totalPages: Math.ceil(total / size) || 1,
            size,
            number: page,
        };
    }
    async getById(id) {
        const item = await database_1.prisma.product.findUnique({
            where: { id },
            include: { seller: { select: { fullName: true, email: true } } },
        });
        if (!item) {
            throw new errors_1.ResourceNotFoundError('Product not found');
        }
        return this.mapProduct(item);
    }
    async getMyProducts(sellerId) {
        const items = await database_1.prisma.product.findMany({
            where: { sellerId },
            include: { seller: { select: { fullName: true, email: true } } },
            orderBy: { createdAt: 'desc' },
        });
        return items.map(this.mapProduct);
    }
    async createProduct(sellerId, data) {
        const product = await database_1.prisma.product.create({
            data: {
                sellerId,
                name: data.name.trim(),
                description: data.description?.trim() || null,
                price: data.price,
                category: data.category,
                stock: data.stock ?? 0,
                unit: data.unit?.trim() || 'unit',
                imageUrl: data.imageUrl?.trim() || null,
                brand: data.brand?.trim() || null,
                isActive: data.isActive ?? true,
            },
            include: { seller: { select: { fullName: true, email: true } } },
        });
        return this.mapProduct(product);
    }
    async updateProduct(sellerId, id, data) {
        const existing = await database_1.prisma.product.findUnique({ where: { id } });
        if (!existing) {
            throw new errors_1.ResourceNotFoundError('Product not found');
        }
        if (existing.sellerId !== sellerId) {
            throw new errors_1.ForbiddenError('You do not have permission to modify this product');
        }
        const updated = await database_1.prisma.product.update({
            where: { id },
            data: {
                name: data.name ? data.name.trim() : existing.name,
                description: data.description !== undefined ? data.description?.trim() || null : existing.description,
                price: data.price !== undefined ? data.price : existing.price,
                category: data.category || existing.category,
                stock: data.stock !== undefined ? data.stock : existing.stock,
                unit: data.unit !== undefined ? data.unit?.trim() || null : existing.unit,
                imageUrl: data.imageUrl !== undefined ? data.imageUrl?.trim() || null : existing.imageUrl,
                brand: data.brand !== undefined ? data.brand?.trim() || null : existing.brand,
                isActive: data.isActive !== undefined ? data.isActive : existing.isActive,
            },
            include: { seller: { select: { fullName: true, email: true } } },
        });
        return this.mapProduct(updated);
    }
    async deleteProduct(sellerId, id) {
        const existing = await database_1.prisma.product.findUnique({ where: { id } });
        if (!existing) {
            throw new errors_1.ResourceNotFoundError('Product not found');
        }
        if (existing.sellerId !== sellerId) {
            throw new errors_1.ForbiddenError('You do not have permission to delete this product');
        }
        await database_1.prisma.product.delete({ where: { id } });
    }
    mapProduct(p) {
        return {
            id: p.id,
            name: p.name,
            description: p.description,
            price: Number(p.price),
            category: p.category,
            stock: p.stock,
            unit: p.unit,
            imageUrl: p.imageUrl,
            brand: p.brand,
            isActive: p.isActive,
            sellerName: p.seller?.fullName || null,
            sellerEmail: p.seller?.email || null,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
        };
    }
}
exports.ProductService = ProductService;
exports.productService = new ProductService();
