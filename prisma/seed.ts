import bcrypt from 'bcryptjs';
import { prisma } from '../src/config/database';
import {
  AppointmentStatus,
  CropStatus,
  ExpenseCategory,
  OrderStatus,
  ProductCategory,
  Role,
  SchemeEligibilityRule,
  SchemeApplicationStatus,
} from '../src/common/constants';

const DEMO_PASSWORD = 'Password@123';

async function main() {
  console.log('[seed] Starting idempotent demo data seed...');

  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Users
  const admin = await prisma.user.upsert({
    where: { email: 'admin@agriverse.in' },
    update: {},
    create: {
      fullName: 'Platform Admin',
      email: 'admin@agriverse.in',
      phone: '9000000001',
      password: hashedPassword,
      role: Role.ADMIN,
      city: 'New Delhi',
      state: 'Delhi',
      isActive: true,
      isVerified: true,
    },
  });

  const farmer = await prisma.user.upsert({
    where: { email: 'farmer@agriverse.in' },
    update: {},
    create: {
      fullName: 'Ramesh Patel',
      email: 'farmer@agriverse.in',
      phone: '9000000002',
      password: hashedPassword,
      role: Role.FARMER,
      city: 'Anand',
      state: 'Gujarat',
      isActive: true,
      isVerified: true,
    },
  });

  const seller = await prisma.user.upsert({
    where: { email: 'seller@agriverse.in' },
    update: {},
    create: {
      fullName: 'Mahyco Agro Store',
      email: 'seller@agriverse.in',
      phone: '9000000003',
      password: hashedPassword,
      role: Role.SELLER,
      city: 'Ahmedabad',
      state: 'Gujarat',
      isActive: true,
      isVerified: true,
    },
  });

  const delivery = await prisma.user.upsert({
    where: { email: 'delivery@agriverse.in' },
    update: {},
    create: {
      fullName: 'Delivery Partner',
      email: 'delivery@agriverse.in',
      phone: '9000000004',
      password: hashedPassword,
      role: Role.DELIVERY_PARTNER,
      city: 'Anand',
      state: 'Gujarat',
      isActive: true,
      isVerified: true,
    },
  });

  const vet = await prisma.user.upsert({
    where: { email: 'vet@agriverse.in' },
    update: {},
    create: {
      fullName: 'Dr. Anita Vet',
      email: 'vet@agriverse.in',
      phone: '9000000005',
      password: hashedPassword,
      role: Role.VETERINARIAN,
      city: 'Anand',
      state: 'Gujarat',
      isActive: true,
      isVerified: true,
    },
  });

  console.log('[seed] Users verified / created.');

  // 2. Government Schemes
  const schemes = [
    {
      code: 'GS-001',
      name: 'PM-KISAN Samman Nidhi',
      category: 'Direct Benefit Transfer',
      benefitAmount: '₹6,000 / year in 3 installments',
      eligibilitySummary: 'All small & marginal landholder farmer families',
      description: 'Income support scheme providing ₹6,000 per year directly to bank accounts.',
      deadline: 'Open Throughout Year',
      portalUrl: 'https://pmkisan.gov.in',
      ministry: 'Ministry of Agriculture & Farmers Welfare',
      highlight: true,
      eligibilityRule: SchemeEligibilityRule.ALL_FARMERS,
    },
    {
      code: 'GS-002',
      name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
      category: 'Crop Insurance',
      benefitAmount: 'Up to 100% sum insured against natural risks',
      eligibilitySummary: 'All farmers growing notified crops in notified areas',
      description: 'Financial support to farmers suffering crop loss/damage arising out of unforeseen events.',
      deadline: 'Seasonal: Jul Kharif, Dec Rabi',
      portalUrl: 'https://pmfby.gov.in',
      ministry: 'Ministry of Agriculture & Farmers Welfare',
      highlight: true,
      eligibilityRule: SchemeEligibilityRule.ALL_FARMERS,
    },
    {
      code: 'GS-003',
      name: 'Kisan Credit Card (KCC)',
      category: 'Credit & Loans',
      benefitAmount: 'Credit limit up to ₹3,00,000 at 4% effective interest',
      eligibilitySummary: 'All farmers, individual/joint borrowers, SHGs',
      description: 'Timely and adequate credit support from the banking system for agricultural needs.',
      deadline: 'Open Throughout Year',
      portalUrl: 'https://myscheme.gov.in',
      ministry: 'Ministry of Finance / Agriculture',
      highlight: true,
      eligibilityRule: SchemeEligibilityRule.ALL_FARMERS,
    },
    {
      code: 'GS-004',
      name: 'Paramparagat Krishi Vikas Yojana (PKVY)',
      category: 'Organic Farming',
      benefitAmount: '₹50,000 / hectare over 3 years',
      eligibilitySummary: 'Farmers in clusters of 20 or more hectares',
      description: 'Promotion of commercial organic farming through certified clusters.',
      deadline: 'Rolling Cluster Basis',
      portalUrl: 'https://pgsindia-ncof.gov.in',
      ministry: 'Ministry of Agriculture & Farmers Welfare',
      highlight: false,
      eligibilityRule: SchemeEligibilityRule.CLUSTER_ONLY,
    },
    {
      code: 'GS-005',
      name: 'PM Krishi Sinchayee Yojana (PMKSY)',
      category: 'Irrigation Subsidy',
      benefitAmount: 'Up to 55% subsidy on drip and sprinkler sets',
      eligibilitySummary: 'All land-owning farmers with cultivable land',
      description: 'Per Drop More Crop component focuses on micro-irrigation systems.',
      deadline: '31st March Annual',
      portalUrl: 'https://pmksy.gov.in',
      ministry: 'Ministry of Jal Shakti / Agriculture',
      highlight: false,
      eligibilityRule: SchemeEligibilityRule.ALL_FARMERS,
    },
    {
      code: 'GS-006',
      name: 'Agriculture Infrastructure Fund (AIF)',
      category: 'Post-Harvest Infrastructure',
      benefitAmount: '3% interest subvention up to ₹2 Crore loan',
      eligibilitySummary: 'FPOs, Agri-entrepreneurs, Startups, Primary Cooperatives',
      description: 'Medium to long term debt financing facility for post-harvest management infrastructure.',
      deadline: 'Active till 2029-30',
      portalUrl: 'https://agriinfra.dac.gov.in',
      ministry: 'Ministry of Agriculture & Farmers Welfare',
      highlight: false,
      eligibilityRule: SchemeEligibilityRule.CLUSTER_ONLY,
    },
  ];

  for (const s of schemes) {
    await prisma.governmentScheme.upsert({
      where: { code: s.code },
      update: {},
      create: s,
    });
  }
  console.log('[seed] Government schemes verified / created.');

  // 3. Products
  const products = [
    {
      name: 'Organic Wheat Seeds (10kg)',
      description: 'High-yield certified organic wheat seed.',
      price: 249.99,
      category: ProductCategory.SEEDS,
      stock: 120,
      unit: 'kg',
      brand: 'AgriVerse Organic',
      isActive: true,
      imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400',
    },
    {
      name: 'NPK 19-19-19 Fertilizer (20kg)',
      description: 'Balanced water-soluble NPK fertilizer for all crops.',
      price: 899.0,
      category: ProductCategory.FERTILIZERS,
      stock: 75,
      unit: 'bag',
      brand: 'GreenGro',
      isActive: true,
      imageUrl: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400',
    },
    {
      name: 'Neem-Based Bio Pesticide (1L)',
      description: 'Organic cold-pressed neem pesticide for sucking pests and caterpillars.',
      price: 450.0,
      category: ProductCategory.PESTICIDES,
      stock: 50,
      unit: 'L',
      brand: 'NeemoGard',
      isActive: true,
      imageUrl: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?w=400',
    },
    {
      name: 'Drip Irrigation Kit (200ft)',
      description: 'Complete DIY drip irrigation setup for small farms and gardens.',
      price: 1999.0,
      category: ProductCategory.IRRIGATION,
      stock: 30,
      unit: 'pack',
      brand: 'AquaDrip',
      isActive: true,
      imageUrl: 'https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=400',
    },
    {
      name: 'Stainless Steel Hand Trowel',
      description: 'Durable ergonomic hand tool for planting, potting, and weeding.',
      price: 180.0,
      category: ProductCategory.TOOLS_EQUIPMENT,
      stock: 200,
      unit: 'piece',
      brand: 'FarmGrip',
      isActive: true,
      imageUrl: 'https://images.unsplash.com/photo-1617576683096-00fc8eecb3af?w=400',
    },
    {
      name: 'Balanced Dairy Cattle Feed (50kg)',
      description: 'Nutrient-rich balanced feed formulated for lactating dairy cattle.',
      price: 1450.0,
      category: ProductCategory.ANIMAL_FEED,
      stock: 40,
      unit: 'bag',
      brand: 'AgriLivestock',
      isActive: true,
      imageUrl: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=400',
    },
  ];

  const existingProductsCount = await prisma.product.count();
  if (existingProductsCount === 0) {
    for (const p of products) {
      await prisma.product.create({
        data: {
          ...p,
          sellerId: seller.id,
        },
      });
    }
    console.log('[seed] Products created.');
  }

  // 4. Farm Profile
  await prisma.farm.upsert({
    where: { ownerId: farmer.id },
    update: {},
    create: {
      ownerId: farmer.id,
      farmName: 'Patel Organic Farm',
      village: 'Anand',
      district: 'Anand',
      state: 'Gujarat',
      totalAreaAcres: 12.5,
      primaryActivity: 'Wheat & Groundnut Cultivation',
      soilType: 'Black Cotton Soil',
      hasIrrigation: true,
    },
  });
  console.log('[seed] Farm profile verified.');

  // 5. Crops
  const existingCropsCount = await prisma.crop.count({ where: { farmerId: farmer.id } });
  if (existingCropsCount === 0) {
    const today = new Date();
    await prisma.crop.createMany({
      data: [
        {
          farmerId: farmer.id,
          cropName: 'Wheat',
          variety: 'HD-2967',
          fieldAreaAcres: 2.5,
          sowingDate: new Date(today.getFullYear(), today.getMonth() - 3, 1),
          expectedHarvestDate: new Date(today.getFullYear(), today.getMonth() + 2, 1),
          status: CropStatus.GROWING,
          notes: 'North field plot',
          expectedYieldKg: 3200.0,
        },
        {
          farmerId: farmer.id,
          cropName: 'Groundnut',
          variety: 'TG-37A',
          fieldAreaAcres: 4.0,
          sowingDate: new Date(today.getFullYear(), today.getMonth() - 1, 1),
          expectedHarvestDate: new Date(today.getFullYear(), today.getMonth() + 4, 1),
          status: CropStatus.GROWING,
          notes: 'South field plot',
          expectedYieldKg: 1800.0,
        },
        {
          farmerId: farmer.id,
          cropName: 'Mustard',
          variety: 'Pusa Bold',
          fieldAreaAcres: 1.5,
          sowingDate: new Date(today.getFullYear(), today.getMonth() - 5, 1),
          expectedHarvestDate: new Date(today.getFullYear(), today.getMonth(), 15),
          status: CropStatus.READY_TO_HARVEST,
          notes: 'East plot near canal',
          expectedYieldKg: 900.0,
        },
      ],
    });
    console.log('[seed] Crops created.');
  }

  // 6. Livestock
  const existingLivestockCount = await prisma.livestock.count({ where: { farmerId: farmer.id } });
  if (existingLivestockCount === 0) {
    await prisma.livestock.createMany({
      data: [
        {
          farmerId: farmer.id,
          name: 'Ganga',
          breed: 'Gir Cow',
          age: '4 Years',
          weightKg: 450.0,
          healthStatus: 'Healthy',
          milkYield: '14 L/day',
          vaccinated: true,
          certified: true,
          forSale: false,
          location: 'Anand, Gujarat',
        },
        {
          farmerId: farmer.id,
          name: 'Bholu',
          breed: 'Murrah Buffalo',
          age: '3 Years',
          weightKg: 600.0,
          healthStatus: 'Attention',
          milkYield: '10 L/day',
          vaccinated: false,
          notes: 'Mild fever — vet visit scheduled',
          forSale: false,
          location: 'Anand, Gujarat',
        },
        {
          farmerId: farmer.id,
          name: 'Rani',
          breed: 'Sahiwal Cow',
          age: '2 Years',
          weightKg: 380.0,
          healthStatus: 'Healthy',
          milkYield: '12 L/day',
          vaccinated: true,
          forSale: true,
          price: 45000.0,
          location: 'Anand, Gujarat',
        },
      ],
    });
    console.log('[seed] Livestock created.');
  }

  // 7. Expenses
  const existingExpensesCount = await prisma.expense.count({ where: { farmerId: farmer.id } });
  if (existingExpensesCount === 0) {
    const today = new Date();
    await prisma.expense.createMany({
      data: [
        {
          farmerId: farmer.id,
          category: ExpenseCategory.FERTILIZERS,
          amount: 6500.0,
          description: 'Urea & NPK Fertilizer (20 Bags)',
          expenseDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 12),
        },
        {
          farmerId: farmer.id,
          category: ExpenseCategory.SEEDS,
          amount: 4200.0,
          description: 'Certified wheat seed purchase',
          expenseDate: new Date(today.getFullYear(), today.getMonth() - 1, 15),
        },
        {
          farmerId: farmer.id,
          category: ExpenseCategory.LABOUR,
          amount: 4000.0,
          description: 'Farm manual labor (weeding & hoeing)',
          expenseDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 8),
        },
        {
          farmerId: farmer.id,
          category: ExpenseCategory.MACHINERY,
          amount: 2500.0,
          description: 'Tractor rotavator rental',
          expenseDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 20),
        },
        {
          farmerId: farmer.id,
          category: ExpenseCategory.IRRIGATION,
          amount: 1800.0,
          description: 'Drip system lateral maintenance',
          expenseDate: new Date(today.getFullYear(), today.getMonth() - 1, 5),
        },
        {
          farmerId: farmer.id,
          category: ExpenseCategory.VETERINARY,
          amount: 1200.0,
          description: 'Livestock routine health checkup',
          expenseDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5),
        },
      ],
    });
    console.log('[seed] Expenses created.');
  }

  // 8. Appointments
  const existingApptCount = await prisma.appointment.count();
  if (existingApptCount === 0) {
    const now = new Date();
    await prisma.appointment.createMany({
      data: [
        {
          farmerId: farmer.id,
          vetId: vet.id,
          animalDescription: 'Ganga (Gir Cow)',
          scheduledAt: new Date(now.getTime() + 4 * 60 * 60 * 1000),
          status: AppointmentStatus.PENDING,
          notes: 'Reduced milk yield and mild fever',
        },
        {
          farmerId: farmer.id,
          vetId: vet.id,
          animalDescription: 'Bholu (Murrah Buffalo)',
          scheduledAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          status: AppointmentStatus.CONFIRMED,
          notes: 'Routine vaccination',
        },
        {
          farmerId: farmer.id,
          vetId: vet.id,
          animalDescription: 'Rani (Sahiwal Cow)',
          scheduledAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          status: AppointmentStatus.COMPLETED,
          notes: 'Pregnancy check',
          vetNotes: 'Healthy — next visit in 3 months',
        },
      ],
    });
    console.log('[seed] Appointments created.');
  }

  // 9. Market Prices
  const existingPricesCount = await prisma.marketPrice.count();
  if (existingPricesCount === 0) {
    const today = new Date();
    await prisma.marketPrice.createMany({
      data: [
        { commodity: 'Wheat', mandi: 'Anand APMC', minPrice: 2100, maxPrice: 2280, modalPrice: 2190, trend: 'UP', changePercent: 2.5, priceDate: today },
        { commodity: 'Groundnut', mandi: 'Anand APMC', minPrice: 5800, maxPrice: 6100, modalPrice: 5950, trend: 'UP', changePercent: 1.8, priceDate: today },
        { commodity: 'Cotton', mandi: 'Rajkot APMC', minPrice: 6200, maxPrice: 6550, modalPrice: 6380, trend: 'DOWN', changePercent: -0.6, priceDate: today },
        { commodity: 'Soybean', mandi: 'Indore APMC', minPrice: 4200, maxPrice: 4450, modalPrice: 4320, trend: 'STABLE', changePercent: 0.0, priceDate: today },
        { commodity: 'Mustard', mandi: 'Jaipur APMC', minPrice: 5100, maxPrice: 5350, modalPrice: 5220, trend: 'UP', changePercent: 3.1, priceDate: today },
        { commodity: 'Maize', mandi: 'Karnal APMC', minPrice: 1900, maxPrice: 2050, modalPrice: 1980, trend: 'UP', changePercent: 1.2, priceDate: today },
      ],
    });
    console.log('[seed] Market prices created.');
  }

  // 10. Demo Scheme Applications
  const pmKisan = await prisma.governmentScheme.findUnique({ where: { code: 'GS-001' } });
  const kcc = await prisma.governmentScheme.findUnique({ where: { code: 'GS-003' } });

  if (pmKisan) {
    await prisma.schemeApplication.upsert({
      where: { userId_schemeId: { userId: farmer.id, schemeId: pmKisan.id } },
      update: {},
      create: {
        userId: farmer.id,
        schemeId: pmKisan.id,
        status: SchemeApplicationStatus.APPLIED,
        progress: 75,
        currentStep: 'Step 3 of 4: Document Verification',
      },
    });
  }

  if (kcc) {
    await prisma.schemeApplication.upsert({
      where: { userId_schemeId: { userId: farmer.id, schemeId: kcc.id } },
      update: {},
      create: {
        userId: farmer.id,
        schemeId: kcc.id,
        status: SchemeApplicationStatus.APPROVED,
        progress: 100,
        currentStep: 'Disbursement completed',
      },
    });
  }
  console.log('[seed] Scheme applications verified.');

  console.log('[seed] Completed idempotent seed successfully!');
}

main()
  .catch((e) => {
    console.error('[seed] Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
