"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
const client_1 = require("@prisma/client");
// Global BigInt JSON serialization fix
BigInt.prototype.toJSON = function () {
    const intVal = Number(this);
    return intVal <= Number.MAX_SAFE_INTEGER ? intVal : this.toString();
};
exports.prisma = new client_1.PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});
async function connectDatabase() {
    try {
        await exports.prisma.$connect();
        console.log('[database] Successfully connected to PostgreSQL / Supabase');
    }
    catch (error) {
        console.error('[database] Connection warning:', error.message);
    }
}
async function disconnectDatabase() {
    await exports.prisma.$disconnect();
}
