"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRICING = exports.SchemeApplicationStatus = exports.SchemeEligibilityRule = exports.ExpenseCategory = exports.ProductCategory = exports.AppointmentStatus = exports.CropStatus = exports.OrderStatus = exports.Role = void 0;
var Role;
(function (Role) {
    Role["FARMER"] = "FARMER";
    Role["SELLER"] = "SELLER";
    Role["ADMIN"] = "ADMIN";
    Role["VETERINARIAN"] = "VETERINARIAN";
    Role["DELIVERY_PARTNER"] = "DELIVERY_PARTNER";
})(Role || (exports.Role = Role = {}));
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["PENDING"] = "PENDING";
    OrderStatus["CONFIRMED"] = "CONFIRMED";
    OrderStatus["PACKED"] = "PACKED";
    OrderStatus["SHIPPED"] = "SHIPPED";
    OrderStatus["OUT_FOR_DELIVERY"] = "OUT_FOR_DELIVERY";
    OrderStatus["DELIVERED"] = "DELIVERED";
    OrderStatus["CANCELLED"] = "CANCELLED";
    OrderStatus["RETURNED"] = "RETURNED";
    OrderStatus["REFUNDED"] = "REFUNDED";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
var CropStatus;
(function (CropStatus) {
    CropStatus["PLANNED"] = "PLANNED";
    CropStatus["GROWING"] = "GROWING";
    CropStatus["READY_TO_HARVEST"] = "READY_TO_HARVEST";
    CropStatus["HARVESTED"] = "HARVESTED";
    CropStatus["FAILED"] = "FAILED";
})(CropStatus || (exports.CropStatus = CropStatus = {}));
var AppointmentStatus;
(function (AppointmentStatus) {
    AppointmentStatus["PENDING"] = "PENDING";
    AppointmentStatus["CONFIRMED"] = "CONFIRMED";
    AppointmentStatus["IN_PROGRESS"] = "IN_PROGRESS";
    AppointmentStatus["COMPLETED"] = "COMPLETED";
    AppointmentStatus["CANCELLED"] = "CANCELLED";
})(AppointmentStatus || (exports.AppointmentStatus = AppointmentStatus = {}));
var ProductCategory;
(function (ProductCategory) {
    ProductCategory["SEEDS"] = "SEEDS";
    ProductCategory["FERTILIZERS"] = "FERTILIZERS";
    ProductCategory["PESTICIDES"] = "PESTICIDES";
    ProductCategory["TOOLS_EQUIPMENT"] = "TOOLS_EQUIPMENT";
    ProductCategory["IRRIGATION"] = "IRRIGATION";
    ProductCategory["ANIMAL_FEED"] = "ANIMAL_FEED";
    ProductCategory["ORGANIC"] = "ORGANIC";
    ProductCategory["MACHINERY"] = "MACHINERY";
    ProductCategory["OTHER"] = "OTHER";
})(ProductCategory || (exports.ProductCategory = ProductCategory = {}));
var ExpenseCategory;
(function (ExpenseCategory) {
    ExpenseCategory["SEEDS"] = "SEEDS";
    ExpenseCategory["FERTILIZERS"] = "FERTILIZERS";
    ExpenseCategory["PESTICIDES"] = "PESTICIDES";
    ExpenseCategory["LABOUR"] = "LABOUR";
    ExpenseCategory["IRRIGATION"] = "IRRIGATION";
    ExpenseCategory["MACHINERY"] = "MACHINERY";
    ExpenseCategory["TRANSPORT"] = "TRANSPORT";
    ExpenseCategory["VETERINARY"] = "VETERINARY";
    ExpenseCategory["ELECTRICITY"] = "ELECTRICITY";
    ExpenseCategory["OTHER"] = "OTHER";
})(ExpenseCategory || (exports.ExpenseCategory = ExpenseCategory = {}));
var SchemeEligibilityRule;
(function (SchemeEligibilityRule) {
    SchemeEligibilityRule["ALL_FARMERS"] = "ALL_FARMERS";
    SchemeEligibilityRule["SMALL_MARGINAL"] = "SMALL_MARGINAL";
    SchemeEligibilityRule["CLUSTER_ONLY"] = "CLUSTER_ONLY";
})(SchemeEligibilityRule || (exports.SchemeEligibilityRule = SchemeEligibilityRule = {}));
var SchemeApplicationStatus;
(function (SchemeApplicationStatus) {
    SchemeApplicationStatus["APPLIED"] = "APPLIED";
    SchemeApplicationStatus["APPROVED"] = "APPROVED";
    SchemeApplicationStatus["REJECTED"] = "REJECTED";
})(SchemeApplicationStatus || (exports.SchemeApplicationStatus = SchemeApplicationStatus = {}));
exports.PRICING = {
    TAX_RATE: 0.05,
    FREE_SHIPPING_THRESHOLD: 5000,
    SHIPPING_FEE: 250,
    DELIVERY_FEE_RATE: 0.05,
    MIN_DELIVERY_FEE: 150,
    VET_VISIT_FEE: 500,
};
