// FIX: Define and export all necessary types for the application.
import type { LucideIcon } from 'lucide-react';

export type Page =
    | 'Home'
    | 'Services'
    | 'Packages'
    | 'Portfolio'
    | 'About'
    | 'Contact'
    | 'ServiceDetail'
    | 'Admin'
    | 'Auth'
    | 'Checkout'
    | 'Account'
    | 'TrackOrder';

export interface NavLink {
    label: string;
    page: Page;
}

export interface ServiceKeyFeature {
    icon: LucideIcon;
    title: string;
    description: string;
}

export interface Service {
    id: string;
    slug: string;
    icon: LucideIcon;
    title: string;
    description: string;
    longDescription: string;
    keyFeatures: ServiceKeyFeature[];
    imageUrl?: string;
    bannerUrl?: string;
}

export interface WhyUsItem {
    point: string;
    description?: string;
}

export interface Testimonial {
    quote: string;
    author: string;
    company: string;
    avatar: string;
}

export interface Client {
    name: string;
    logo: string;
}

export interface FaqItem {
    question: string;
    answer: string;
}

export interface ProcessStep {
    icon: LucideIcon;
    title: string;
    description: string;
    imageUrl?: string;
}

export interface Accomplishment {
    icon: LucideIcon;
    name: string;
}

export interface Package {
    id?: string;
    slug?: string;
    icon: LucideIcon;
    iconName?: string;
    title: string;
    description: string;
    features: string[];
    price: number;
    period: string;
    imageUrl?: string;
    isActive?: boolean;
}

export interface PortfolioItem {
    id: number;
    title: string;
    category: string;
    imageUrl: string;
    client: string;
    date: string;
    description: string;
    technologies: string[];
    metrics?: string;
}

export interface TeamMember {
    id: string;
    name: string;
    role: string;
    imageUrl: string;
    bio: string;
}

export interface ContactMessage {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    date: string;
    isRead: boolean;
}

// Cart & Checkout types
export interface CartItem {
    id: string; // packageId or slug/title
    packageId?: string;
    title: string;
    description: string;
    price: number;
    period: string;
    quantity: number;
    imageUrl?: string;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
export type CustomerType = 'REGISTERED' | 'GUEST';
export type CustomerStatus = 'ACTIVE' | 'INACTIVE' | 'VIP' | 'BLOCKED';

export interface OrderItem {
    id: string;
    orderId: string;
    packageId?: string | null;
    title: string;
    description: string;
    period: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export interface OrderPayment {
    id: string;
    orderId: string;
    amount: number;
    currency: string;
    method: string;
    status: string;
    transactionId?: string | null;
    squarePaymentId?: string | null;
    squareRefundId?: string | null;
    receiptUrl?: string | null;
    cardBrand?: string | null;
    cardLast4?: string | null;
    createdAt: string;
}

export interface OrderStatusHistoryItem {
    id: string;
    orderId: string;
    status: OrderStatus;
    note: string;
    changedBy: string;
    createdAt: string;
}

export interface Order {
    id: string;
    orderNumber: string;
    customerId?: string | null;
    isGuest: boolean;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerCompany: string;
    billingAddress: string;
    shippingAddress: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
    currency: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    paymentMethod: string;
    squarePaymentId?: string | null;
    squareOrderId?: string | null;
    squareReceiptUrl?: string | null;
    squareCardBrand?: string | null;
    squareCardLast4?: string | null;
    refundedAmount: number;
    notes: string;
    adminNotes: string;
    items: OrderItem[];
    payments: OrderPayment[];
    statusHistory: OrderStatusHistoryItem[];
    createdAt: string;
    updatedAt: string;
}

export interface SquarePublicConfig {
    environment: 'sandbox' | 'production';
    applicationId: string;
    locationId: string;
    configured: boolean;
    sdkUrl: string;
    taxRate: number;
}

// Admin / Invoice types
export interface InvoiceItem {
    id: string;
    description: string;
    quantity: number;
    price: number;
}

export interface Payment {
    date: string;
    amount: number;
    method: 'Credit Card' | 'Bank Transfer' | 'Other';
    transactionId?: string;
}

export interface Invoice {
    id: string;
    invoiceNumber: string;
    customerName: string;
    customerId: string;
    orderId?: string | null;
    issueDate: string;
    dueDate: string;
    status: 'Paid' | 'Pending' | 'Overdue';
    items: InvoiceItem[];
    payments?: Payment[];
}

export interface Customer {
    id: string;
    userId?: string | null;
    name: string;
    email: string;
    company: string;
    phone: string;
    website: string;
    address: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    registeredDate: string;
    totalSpent: number;
    ordersCount?: number;
    invoicesCount?: number;
    customerType?: CustomerType;
    status?: CustomerStatus;
    notes?: string;
    tags?: string;
    avatarUrl: string;
    orders?: Order[];
    invoices?: Invoice[];
}

export interface RecentActivityItem {
    id: number | string;
    type: 'invoice-generated' | 'customer-added' | 'invoice-paid';
    text: string;
}
