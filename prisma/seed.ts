import 'dotenv/config';
import { PrismaClient, UserRole, CustomerType, CustomerStatus, OrderStatus, PaymentStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Syntrix Solutions database...');

  // 1. Admin User
  const adminPasswordHash = await bcrypt.hash('password', 10);
  await prisma.user.upsert({
    where: { email: 'syntrixsolutionsllc@gmail.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'syntrixsolutionsllc@gmail.com',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
      phone: '+1 (510) 850-7000',
      company: 'Syntrix Solutions LLC',
      address: '1001 Hensley St Ste H, Richmond, California 94801',
    },
  });

  // 2. Sample Registered Customer User
  const customerPasswordHash = await bcrypt.hash('customer123', 10);
  const sampleCustomerUser = await prisma.user.upsert({
    where: { email: 'jessica@innovateco.com' },
    update: {},
    create: {
      name: 'Jessica Miller',
      email: 'jessica@innovateco.com',
      passwordHash: customerPasswordHash,
      role: UserRole.CUSTOMER,
      phone: '+1 (415) 555-0192',
      company: 'Innovate Co.',
      address: '500 Market St, Suite 400',
      avatarUrl: '/6698e11e-f2c8-4b53-a55e-2f555a4969a8.png',
    },
  });

  // 3. Seed Customers
  const cust1 = await prisma.customer.upsert({
    where: { email: 'jessica@innovateco.com' },
    update: { userId: sampleCustomerUser.id },
    create: {
      userId: sampleCustomerUser.id,
      name: 'Jessica Miller',
      email: 'jessica@innovateco.com',
      company: 'Innovate Co.',
      phone: '+1 (415) 555-0192',
      website: 'https://innovateco.com',
      address: '500 Market St, Suite 400',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94105',
      country: 'United States',
      avatarUrl: '/6698e11e-f2c8-4b53-a55e-2f555a4969a8.png',
      customerType: CustomerType.REGISTERED,
      status: CustomerStatus.VIP,
      tags: 'Enterprise,VIP,AMC',
      notes: 'Long-term enterprise client on Managed IT & SEO plans.',
      totalSpent: 1498,
      ordersCount: 1,
    },
  });

  const cust2 = await prisma.customer.upsert({
    where: { email: 'david@techstream.io' },
    update: {},
    create: {
      name: 'David Chen',
      email: 'david@techstream.io',
      company: 'TechStream',
      phone: '+1 (650) 555-0148',
      website: 'https://techstream.io',
      address: '2100 University Ave',
      city: 'Palo Alto',
      state: 'CA',
      zipCode: '94303',
      country: 'United States',
      avatarUrl: '/72c1e0d8-7701-4a9a-a119-fab38f2cfffc.png',
      customerType: CustomerType.REGISTERED,
      status: CustomerStatus.ACTIVE,
      tags: 'SaaS,Cloud',
      notes: 'Interested in Cloud Migration and Cybersecurity.',
      totalSpent: 899,
      ordersCount: 1,
    },
  });

  const cust3 = await prisma.customer.upsert({
    where: { email: 'sarah.guest@brightfuture.co' },
    update: {},
    create: {
      name: 'Sarah Rodriguez',
      email: 'sarah.guest@brightfuture.co',
      company: 'BrightFuture',
      phone: '+1 (510) 555-0177',
      website: 'https://brightfuture.co',
      address: '800 Broadway',
      city: 'Oakland',
      state: 'CA',
      zipCode: '94607',
      country: 'United States',
      avatarUrl: '/139759f7-b129-4693-8ea1-6e4e8456235e.png',
      customerType: CustomerType.GUEST,
      status: CustomerStatus.ACTIVE,
      tags: 'Guest,Ecommerce',
      notes: 'Checked out as guest for Ecommerce Storefront Package.',
      totalSpent: 999,
      ordersCount: 1,
    },
  });

  // 4. Seed Packages
  const defaultPackages = [
    {
      slug: 'seo-digital-growth-package',
      title: 'SEO & Digital Growth Package',
      description: 'Boost online visibility, drive organic traffic, and convert visitors into active clients.',
      features: [
        'Keyword Analytics & Intent Mapping',
        'On-Page & Off-Page SEO Strategy',
        'PPC & Lead Generation Campaigns',
        'Real-time Analytics Dashboard Integration',
        'Monthly Growth Reports',
      ],
      price: 499,
      period: 'mo',
      imageUrl: '/8f14f4c8-e0d3-4276-8238-1751f5f16e0f.png',
      iconName: 'TrendingUp',
      sortOrder: 1,
    },
    {
      slug: 'managed-it-support-amc-plan',
      title: 'Managed IT Support & AMC Plan',
      description: 'Complete 24/7 helpdesk, proactive server monitoring, and hardware support.',
      features: [
        '24/7 Helpdesk & Ticket System',
        '99.9% Server Uptime Monitoring',
        'Routine System Maintenance & Patching',
        'Hardware & Router Support',
        '15-Min Emergency Response SLA',
      ],
      price: 299,
      period: 'mo',
      imageUrl: '/3f22500f-2428-4ab9-be49-a0b48b10cc6e.png',
      iconName: 'Headset',
      sortOrder: 2,
    },
    {
      slug: 'ecommerce-storefront-package',
      title: 'Ecommerce Storefront Package',
      description: 'Complete e-commerce solution with high traffic handling, cart UI, and payments.',
      features: [
        'Custom High-Conversion Storefront',
        '28.4K req/sec Scalable Backend',
        'Payment Gateway & Multi-currency Integration',
        'Accessibility & Screen Reader Ready',
        'Real-time Inventory Management',
      ],
      price: 999,
      period: 'mo',
      imageUrl: '/6071d12a-1a78-421d-8176-a54340b5ce74.png',
      iconName: 'ShoppingCart',
      sortOrder: 3,
    },
    {
      slug: 'full-stack-web-development',
      title: 'Full-Stack Web Development',
      description: 'Custom web applications built for speed, responsive design, and security.',
      features: [
        'Modern React & TypeScript Architecture',
        'Fully Responsive Mobile & Desktop Layouts',
        'CMS & REST API Integration',
        'SEO & Speed Optimization',
        'Complete Source Code Ownership',
      ],
      price: 799,
      period: 'mo',
      imageUrl: '/72c1e0d8-7701-4a9a-a119-fab38f2cfffc.png',
      iconName: 'Code',
      sortOrder: 4,
    },
    {
      slug: 'cybersecurity-threat-defense',
      title: 'Cybersecurity & Threat Defense',
      description: 'Intelligent defense, network firewalls, and end-to-end data security.',
      features: [
        'Real-time Threat Protection',
        'Encrypted Firewall Architecture',
        'Network Vulnerability Auditing',
        'Malware Isolation & Prevention',
        '24/7 Security Operations Monitoring',
      ],
      price: 649,
      period: 'mo',
      imageUrl: '/b6477e62-934b-4614-8d14-37de00d4949a.png',
      iconName: 'ShieldCheck',
      sortOrder: 5,
    },
    {
      slug: 'cloud-migration-disaster-recovery',
      title: 'Cloud Migration & Disaster Recovery',
      description: 'Zero downtime cloud setup, automated backup schedules, and failover.',
      features: [
        'Zero Data Loss Cloud Migration',
        'Automated Daily Encrypted Backups',
        '15-Minute Recovery Time Objective (RTO)',
        '99.99% Uptime Cloud Architecture',
        'DevOps & CI/CD Pipeline Automation',
      ],
      price: 899,
      period: 'mo',
      imageUrl: '/8d5edf51-439d-4ee9-a103-a8c8a821ad20.png',
      iconName: 'Cloud',
      sortOrder: 6,
    },
  ];

  const seededPackages: Record<string, any> = {};
  for (const pkg of defaultPackages) {
    const record = await prisma.package.upsert({
      where: { slug: pkg.slug },
      update: {},
      create: pkg,
    });
    seededPackages[pkg.slug] = record;
  }

  // 5. Seed Sample Orders (if none exist)
  const existingOrdersCount = await prisma.order.count();
  if (existingOrdersCount === 0) {
    await prisma.order.create({
      data: {
        orderNumber: 'ORD-2026-1001',
        customerId: cust1.id,
        isGuest: false,
        customerName: cust1.name,
        customerEmail: cust1.email,
        customerPhone: cust1.phone,
        customerCompany: cust1.company,
        billingAddress: '500 Market St, Suite 400',
        shippingAddress: '500 Market St, Suite 400',
        city: 'San Francisco',
        state: 'CA',
        zipCode: '94105',
        country: 'United States',
        subtotal: 1498,
        tax: 0,
        discount: 0,
        total: 1498,
        status: OrderStatus.COMPLETED,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: 'SQUARE',
        squarePaymentId: 'sq_pay_seed_1001',
        squareCardBrand: 'VISA',
        squareCardLast4: '4242',
        notes: 'Priority onboarding requested.',
        items: {
          create: [
            {
              packageId: seededPackages['ecommerce-storefront-package'].id,
              title: 'Ecommerce Storefront Package',
              description: 'Complete e-commerce solution',
              period: 'mo',
              quantity: 1,
              unitPrice: 999,
              totalPrice: 999,
            },
            {
              packageId: seededPackages['seo-digital-growth-package'].id,
              title: 'SEO & Digital Growth Package',
              description: 'Boost online visibility',
              period: 'mo',
              quantity: 1,
              unitPrice: 499,
              totalPrice: 499,
            },
          ],
        },
        payments: {
          create: [
            {
              amount: 1498,
              method: 'SQUARE',
              status: 'COMPLETED',
              transactionId: 'sq_pay_seed_1001',
              squarePaymentId: 'sq_pay_seed_1001',
              cardBrand: 'VISA',
              cardLast4: '4242',
            },
          ],
        },
        statusHistory: {
          create: [
            { status: OrderStatus.PENDING, note: 'Order placed by registered customer', changedBy: 'System' },
            { status: OrderStatus.CONFIRMED, note: 'Square payment verified', changedBy: 'Square Gateway' },
            { status: OrderStatus.COMPLETED, note: 'Onboarding completed', changedBy: 'Admin User' },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNumber: 'ORD-2026-1002',
        customerId: cust3.id,
        isGuest: true,
        customerName: cust3.name,
        customerEmail: cust3.email,
        customerPhone: cust3.phone,
        customerCompany: cust3.company,
        billingAddress: '800 Broadway',
        shippingAddress: '800 Broadway',
        city: 'Oakland',
        state: 'CA',
        zipCode: '94607',
        country: 'United States',
        subtotal: 999,
        tax: 0,
        discount: 0,
        total: 999,
        status: OrderStatus.PROCESSING,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: 'SQUARE',
        squarePaymentId: 'sq_pay_seed_1002',
        squareCardBrand: 'MASTERCARD',
        squareCardLast4: '5555',
        notes: 'Guest checkout order for storefront launch.',
        items: {
          create: [
            {
              packageId: seededPackages['ecommerce-storefront-package'].id,
              title: 'Ecommerce Storefront Package',
              description: 'Complete e-commerce solution',
              period: 'mo',
              quantity: 1,
              unitPrice: 999,
              totalPrice: 999,
            },
          ],
        },
        payments: {
          create: [
            {
              amount: 999,
              method: 'SQUARE',
              status: 'COMPLETED',
              transactionId: 'sq_pay_seed_1002',
              squarePaymentId: 'sq_pay_seed_1002',
              cardBrand: 'MASTERCARD',
              cardLast4: '5555',
            },
          ],
        },
        statusHistory: {
          create: [
            { status: OrderStatus.PENDING, note: 'Guest order placed', changedBy: 'System' },
            { status: OrderStatus.PROCESSING, note: 'Assigned to engineering team', changedBy: 'Admin User' },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNumber: 'ORD-2026-1003',
        customerId: cust2.id,
        isGuest: false,
        customerName: cust2.name,
        customerEmail: cust2.email,
        customerPhone: cust2.phone,
        customerCompany: cust2.company,
        billingAddress: '2100 University Ave',
        shippingAddress: '2100 University Ave',
        city: 'Palo Alto',
        state: 'CA',
        zipCode: '94303',
        country: 'United States',
        subtotal: 899,
        tax: 0,
        discount: 0,
        total: 899,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.UNPAID,
        paymentMethod: 'INVOICE',
        notes: 'Awaiting corporate PO approval.',
        items: {
          create: [
            {
              packageId: seededPackages['cloud-migration-disaster-recovery'].id,
              title: 'Cloud Migration & Disaster Recovery',
              description: 'Zero downtime cloud setup',
              period: 'mo',
              quantity: 1,
              unitPrice: 899,
              totalPrice: 899,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: OrderStatus.PENDING, note: 'Order created with invoice payment option', changedBy: 'System' },
          ],
        },
      },
    });
  }

  // 6. Seed Default Settings
  const defaultSettings: Record<string, string> = {
    taxRate: '0',
    currency: 'USD',
    squareEnvironment: process.env.SQUARE_ENVIRONMENT || 'sandbox',
    squareApplicationId: process.env.SQUARE_APPLICATION_ID || '',
    squareLocationId: process.env.SQUARE_LOCATION_ID || '',
    squareAccessToken: process.env.SQUARE_ACCESS_TOKEN || '',
    companyName: 'Syntrix Solutions LLC',
    companyEmail: 'syntrixsolutionsllc@gmail.com',
    companyPhone: '+1 (510) 850-7000',
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.appSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
