import { prisma } from '../config/database.js';
import { Role } from '../utils/constants.js';
import { preferencesService } from './preferences.service.js';

const TRANSLATIONS = {
  orderStatus: {
    PENDING: {
      en: { title: 'Order Placed', msg: (id, amt) => `Order #${id} (₹${amt}) has been placed and is awaiting confirmation.` },
      te: { title: 'ఆర్డర్ ఉంచబడింది', msg: (id, amt) => `ఆర్డర్ #${id} (₹${amt}) ఉంచబడింది, నిర్ధారణ కోసం వేచి ఉంది.` },
      hi: { title: 'ऑर्डर दिया गया', msg: (id, amt) => `ऑर्डर #${id} (₹${amt}) प्राप्त हुआ है और पुष्टि की प्रतीक्षा है।` },
    },
    CONFIRMED: {
      en: { title: 'Order Confirmed', msg: (id) => `Order #${id} has been confirmed by the seller.` },
      te: { title: 'ఆర్డర్ నిర్ధారించబడింది', msg: (id) => `ఆర్డర్ #${id} విక్రేతచే నిర్ధారించబడింది.` },
      hi: { title: 'ऑर्डर की पुष्टि हुई', msg: (id) => `ऑर्डर #${id} विक्रेता द्वारा स्वीकृत किया गया है।` },
    },
    PACKED: {
      en: { title: 'Order Packed', msg: (id) => `Order #${id} is packed and ready for dispatch.` },
      te: { title: 'ఆర్డర్ ప్యాక్ చేయబడింది', msg: (id) => `ఆర్డర్ #${id} ప్యాక్ చేయబడింది, పంపడానికి సిద్ధంగా ఉంది.` },
      hi: { title: 'ऑर्डर पैक हो गया', msg: (id) => `ऑर्डर #${id} पैक हो गया है और भेजने के लिए तैयार है।` },
    },
    SHIPPED: {
      en: { title: 'Order Shipped', msg: (id) => `Order #${id} is shipped and in transit.` },
      te: { title: 'ఆర్డర్ రవాణాలో ఉంది', msg: (id) => `ఆర్డర్ #${id} రవాణాలో ఉంది.` },
      hi: { title: 'ऑर्डर रवाना हुआ', msg: (id) => `ऑर्डर #${id} भेज दिया गया है।` },
    },
    OUT_FOR_DELIVERY: {
      en: { title: 'Out for Delivery', msg: (id) => `Order #${id} is out for delivery to your address.` },
      te: { title: 'డెలివరీకి బయలుదేరింది', msg: (id) => `ఆర్డర్ #${id} మీ చిరునామాకు డెలివరీకి బయలుదేరింది.` },
      hi: { title: 'डिलीवरी के लिए निकला', msg: (id) => `ऑर्डर #${id} आपके पते पर डिलीवरी के लिए निकल चुका है।` },
    },
    DELIVERED: {
      en: { title: 'Order Delivered', msg: (id) => `Order #${id} has been delivered successfully.` },
      te: { title: 'ఆర్డర్ డెలివరీ చేయబడింది', msg: (id) => `ఆర్డర్ #${id} విజయవంతంగా డెలివరీ చేయబడింది.` },
      hi: { title: 'ऑर्डर डिलीवर हुआ', msg: (id) => `ऑर्डर #${id} सफलतापूर्वक डिलीवर हो गया है।` },
    },
    CANCELLED: {
      en: { title: 'Order Cancelled', msg: (id) => `Order #${id} has been cancelled.` },
      te: { title: 'ఆర్డర్ రద్దు చేయబడింది', msg: (id) => `ఆర్డర్ #${id} రద్దు చేయబడింది.` },
      hi: { title: 'ऑर्डर रद्द हुआ', msg: (id) => `ऑर्डर #${id} रद्द कर दिया गया है।` },
    },
  },
  vet: {
    PENDING: {
      en: { title: 'Vet Visit Scheduled', msg: (desc, time) => `Vet appointment for ${desc} at ${time}.` },
      te: { title: 'వెట్ అపాయింట్‌మెంట్', msg: (desc, time) => `${desc} కోసం ${time} వద్ద వెట్ అపాయింట్‌మెంట్.` },
      hi: { title: 'पशु चिकित्सक परामर्श', msg: (desc, time) => `${desc} के लिए ${time} पर परामर्श निर्धारित है।` },
    },
    CONFIRMED: {
      en: { title: 'Vet Appointment Confirmed', msg: (desc, time) => `Doctor confirmed consultation for ${desc} at ${time}.` },
      te: { title: 'వెట్ అపాయింట్‌మెంట్ నిర్ధారించబడింది', msg: (desc, time) => `${desc} సంప్రదింపు ${time} వద్ద నిర్ధారించబడింది.` },
      hi: { title: 'परामर्श की पुष्टि हुई', msg: (desc, time) => `${desc} के लिए परामर्श ${time} पर पक्का हुआ।` },
    },
    COMPLETED: {
      en: { title: 'Vet Consultation Completed', msg: (desc) => `Consultation for ${desc} is completed.` },
      te: { title: 'సంప్రదింపు పూర్తయింది', msg: (desc) => `${desc} సంప్రదింపు పూర్తయింది.` },
      hi: { title: 'परामर्श पूरा हुआ', msg: (desc) => `${desc} का परामर्श पूरा हो चुका है।` },
    },
  },
};

export class NotificationService {
  async getNotificationsForUser(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return [];

    const prefs = await preferencesService.getPreferences(userId);
    if (!prefs.notificationsEnabled) {
      return [];
    }

    const lang = prefs.language || 'en';

    const readMarkers = await prisma.notificationReadMarker.findMany({
      where: { userId },
      select: { notificationKey: true },
    });
    const readKeys = new Set(readMarkers.map((m) => m.notificationKey));

    const notifications = [];

    // 1. Order notifications (if enabled)
    if (prefs.orderNotifications) {
      if (user.role === Role.FARMER) {
        const orders = await prisma.order.findMany({
          where: { buyerId: userId },
          take: 12,
          orderBy: { updatedAt: 'desc' },
        });
        for (const o of orders) {
          notifications.push(this.fromOrder(o, readKeys, lang, 'buyer'));
        }
      } else if (user.role === Role.SELLER) {
        const orders = await prisma.order.findMany({
          where: { items: { some: { product: { sellerId: userId } } } },
          take: 12,
          orderBy: { updatedAt: 'desc' },
        });
        for (const o of orders) {
          notifications.push(this.fromOrder(o, readKeys, lang, 'seller'));
        }
      } else if (user.role === Role.DELIVERY_PARTNER) {
        const orders = await prisma.order.findMany({
          where: {
            status: { in: ['PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'] },
          },
          take: 12,
          orderBy: { updatedAt: 'desc' },
        });
        for (const o of orders) {
          notifications.push(this.fromOrder(o, readKeys, lang, 'delivery'));
        }
      } else if (user.role === Role.ADMIN) {
        const orders = await prisma.order.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
        });
        for (const o of orders) {
          notifications.push(this.fromOrder(o, readKeys, lang, 'admin'));
        }
      }
    }

    // 2. Vet Appointment notifications (if enabled)
    if (user.role === Role.FARMER) {
      const appts = await prisma.appointment.findMany({
        where: { farmerId: userId },
        take: 6,
        orderBy: { scheduledAt: 'desc' },
      });
      for (const a of appts) {
        notifications.push(this.fromAppointment(a, readKeys, lang, 'FARMER'));
      }
    } else if (user.role === Role.VETERINARIAN) {
      const appts = await prisma.appointment.findMany({
        where: { vetId: userId },
        take: 10,
        orderBy: { scheduledAt: 'desc' },
      });
      for (const a of appts) {
        notifications.push(this.fromAppointment(a, readKeys, lang, 'VETERINARIAN'));
      }
    }

    // 3. Government scheme updates (for Farmers)
    if (user.role === Role.FARMER) {
      const apps = await prisma.schemeApplication.findMany({
        where: { userId },
        include: { scheme: true },
        take: 5,
        orderBy: { updatedAt: 'desc' },
      });
      for (const sa of apps) {
        notifications.push(this.fromSchemeApplication(sa, readKeys, lang));
      }
    }

    return notifications.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getUnreadCount(userId) {
    const list = await this.getNotificationsForUser(userId);
    return list.filter((n) => !n.read).length;
  }

  async markAsRead(userId, notificationKey) {
    const existing = await prisma.notificationReadMarker.findUnique({
      where: {
        userId_notificationKey: {
          userId,
          notificationKey,
        },
      },
    });

    if (!existing) {
      await prisma.notificationReadMarker.create({
        data: {
          userId,
          notificationKey,
        },
      });
    }
  }

  async markAllAsRead(userId) {
    const notifications = await this.getNotificationsForUser(userId);
    let marked = 0;
    for (const n of notifications) {
      if (!n.read) {
        await this.markAsRead(userId, n.id);
        marked++;
      }
    }
    return marked;
  }

  async deleteNotification(userId, notificationKey) {
    // Treat deletion as marked read
    await this.markAsRead(userId, notificationKey);
  }

  fromOrder(o, readKeys, lang = 'en', viewType = 'buyer') {
    const id = `order-${o.id}-${o.status}`;
    const statusDict = TRANSLATIONS.orderStatus[o.status] || TRANSLATIONS.orderStatus.PENDING;
    const localized = statusDict[lang] || statusDict.en;

    const autoRead = false;
    const active =
      o.status === 'SHIPPED' ||
      o.status === 'OUT_FOR_DELIVERY' ||
      o.status === 'PENDING' ||
      o.status === 'CONFIRMED';

    let link = `/orders/${o.id}`;
    if (viewType === 'seller') link = `/seller/orders`;
    else if (viewType === 'delivery') link = `/delivery/active`;
    else if (viewType === 'admin') link = `/admin/orders/${o.id}`;

    return {
      id,
      type: 'order',
      title: localized.title,
      message: o.status === 'PENDING' ? localized.msg(o.id, o.totalAmount) : localized.msg(o.id),
      read: readKeys.has(id) || autoRead,
      createdAt: o.updatedAt || o.createdAt,
      link,
      icon: 'ShoppingCart',
      priority: active ? 'high' : 'normal',
    };
  }

  fromAppointment(a, readKeys, lang = 'en', userRole = 'FARMER') {
    const id = `apt-${a.id}-${a.status}`;
    const statusDict = TRANSLATIONS.vet[a.status] || TRANSLATIONS.vet.PENDING;
    const localized = statusDict[lang] || statusDict.en;
    const dateStr = new Date(a.scheduledAt).toLocaleDateString();

    return {
      id,
      type: 'vet',
      title: localized.title,
      message: localized.msg(a.animalDescription || 'Livestock', dateStr),
      read: readKeys.has(id),
      createdAt: a.scheduledAt,
      link: userRole === 'VETERINARIAN' ? '/vet/appointments' : '/app/vets',
      icon: 'Stethoscope',
      priority: a.status === 'PENDING' ? 'high' : 'normal',
    };
  }

  fromSchemeApplication(sa, readKeys, lang = 'en') {
    const id = `scheme-${sa.id}-${sa.status}`;
    const title = lang === 'te' ? 'పథకం దరఖాస్తు' : lang === 'hi' ? 'योजना आवेदन स्थिति' : 'Scheme Application';
    const message = `${sa.scheme?.name || 'Scheme'}: ${sa.status} (${sa.currentStep || 'Under Review'})`;

    return {
      id,
      type: 'scheme',
      title,
      message,
      read: readKeys.has(id),
      createdAt: sa.updatedAt || sa.appliedAt,
      link: '/schemes',
      icon: 'Landmark',
      priority: 'normal',
    };
  }
}

export const notificationService = new NotificationService();
