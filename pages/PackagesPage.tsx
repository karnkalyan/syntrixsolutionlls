// PackagesPage with Add to Cart & Buy Now (Checkout) integration
import React from 'react';
import { useSiteData } from '../context/SiteDataContext';
import { useCart } from '../context/CartContext';
import type { Package, Page } from '../types';
import PageHero from '../components/PageHero';
import { motion } from 'framer-motion';
import { CheckCircle2, ShoppingCart, ArrowRight } from 'lucide-react';
import CallToAction from '../components/CallToAction';

interface PackagesPageProps {
  setCurrentPage?: (page: Page) => void;
}

const PackageCard: React.FC<{
  packageInfo: Package;
  onAddToCart: (pkg: Package) => void;
  onBuyNow: (pkg: Package) => void;
  inCartQty: number;
}> = ({ packageInfo, onAddToCart, onBuyNow, inCartQty }) => (
  <motion.div
    className="bg-white rounded-2xl shadow-lg hover:shadow-2xl border border-gray-100 flex flex-col h-full overflow-hidden group"
    whileHover={{ y: -5, boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)' }}
    transition={{ duration: 0.3 }}
  >
    {packageInfo.imageUrl && (
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-white border-b border-gray-100 flex items-center justify-center">
        <img
          src={packageInfo.imageUrl}
          alt={packageInfo.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-4">
          <span className="text-white font-bold text-lg leading-tight drop-shadow">{packageInfo.title}</span>
        </div>
      </div>
    )}

    <div className="p-8 flex flex-col flex-grow">
      {!packageInfo.imageUrl && (
        <div className="flex-shrink-0 mb-6">
          <div className="inline-block p-4 bg-red-100 rounded-full">
            <packageInfo.icon className="h-8 w-8 text-[#D52036]" />
          </div>
        </div>
      )}
      <div className="flex items-baseline justify-between mb-4">
        <div>
          <span className="text-3xl font-extrabold text-[#2B2B2B]">${packageInfo.price}</span>
          <span className="text-gray-500 font-semibold text-sm">/{packageInfo.period}</span>
        </div>
        {inCartQty > 0 ? (
          <span className="text-xs font-bold bg-green-50 text-green-700 px-3 py-1 rounded-full border border-green-200">
            In Cart ({inCartQty})
          </span>
        ) : (
          <span className="text-xs font-bold bg-red-50 text-red-600 px-3 py-1 rounded-full border border-red-100">
            Popular
          </span>
        )}
      </div>
      <p className="text-gray-600 text-sm mb-6 flex-grow leading-relaxed">{packageInfo.description}</p>
      <ul className="space-y-3 mb-8 border-t border-gray-100 pt-6">
        {packageInfo.features.map((feature) => (
          <li key={feature} className="flex items-center">
            <CheckCircle2 className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
            <span className="text-gray-700 text-sm font-medium">{feature}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto grid grid-cols-2 gap-2.5 pt-2">
        <button
          onClick={() => onAddToCart(packageInfo)}
          className="flex items-center justify-center gap-1.5 font-semibold text-xs sm:text-sm py-2.5 px-3 rounded-lg transition-all duration-200 bg-[#D52036] text-white hover:bg-red-700 shadow-sm cursor-pointer"
        >
          <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
          <span>Add to Cart</span>
        </button>
        <button
          onClick={() => onBuyNow(packageInfo)}
          className="flex items-center justify-center gap-1.5 font-semibold text-xs sm:text-sm py-2.5 px-3 rounded-lg transition-all duration-200 bg-[#102243] text-white hover:bg-[#1b3566] shadow-sm cursor-pointer"
        >
          <span>Buy Now</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      </div>
    </div>
  </motion.div>
);

const PackagesPage: React.FC<PackagesPageProps> = ({ setCurrentPage }) => {
  const { packages } = useSiteData();
  const { items, addToCart, closeCart } = useCart();

  const handleAddToCart = (pkg: Package) => {
    addToCart({
      id: pkg.id || pkg.slug || pkg.title,
      packageId: pkg.id,
      title: pkg.title,
      description: pkg.description,
      price: pkg.price,
      period: pkg.period,
      imageUrl: pkg.imageUrl,
    });
  };

  const handleBuyNow = (pkg: Package) => {
    addToCart({
      id: pkg.id || pkg.slug || pkg.title,
      packageId: pkg.id,
      title: pkg.title,
      description: pkg.description,
      price: pkg.price,
      period: pkg.period,
      imageUrl: pkg.imageUrl,
    });
    closeCart();
    if (setCurrentPage) {
      setCurrentPage('Checkout');
    } else {
      window.location.hash = '/checkout';
    }
  };

  const visiblePackages = packages.filter((pkg) => pkg.isActive !== false);

  return (
    <>
      <PageHero
        title="Our Packages"
        subtitle="Transparent pricing plans designed to fit your needs. Add to cart and checkout securely with Square."
      />
      <section className="py-20 md:py-28 bg-gray-50">
        <div className="container mx-auto px-6">
          {visiblePackages.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              No packages are currently available on the web. Please check back soon.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {visiblePackages.map((pkg) => {
                const cartItem = items.find((i) => i.title === pkg.title || (pkg.id && i.packageId === pkg.id));
                return (
                  <PackageCard
                    key={pkg.id || pkg.title}
                    packageInfo={pkg}
                    onAddToCart={handleAddToCart}
                    onBuyNow={handleBuyNow}
                    inCartQty={cartItem?.quantity || 0}
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>
      <CallToAction />
    </>
  );
};

export default PackagesPage;
