import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import config from '../config';

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  size_options: string[];
  image_url: string;
  description: string;
}

interface OrderModalState {
  isOpen: boolean;
  product: Product | null;
  step: 'size' | 'email' | 'processing';
  selectedSize: string;
  customerEmail: string;
  customerName: string;
}

interface PopupMerchStoreProps {
  isPopup?: boolean;
}

const PopupMerchStore: React.FC<PopupMerchStoreProps> = ({ isPopup = true }) => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // No carousel needed for grid layout
  const [orderModal, setOrderModal] = useState<OrderModalState>({
    isOpen: false,
    product: null,
    step: 'size',
    selectedSize: '',
    customerEmail: '',
    customerName: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  // No auto-advance needed for grid layout

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('category', { ascending: true })
        .order('price', { ascending: true });

      if (error) throw error;
      setProducts(data || []);
    } catch (err: any) {
      setError(err.message);
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const openOrderModal = (product: Product) => {
    setOrderModal({
      isOpen: true,
      product,
      step: 'size',
      selectedSize: product.size_options.length === 1 ? product.size_options[0] : '',
      customerEmail: '',
      customerName: ''
    });
  };

  const closeOrderModal = () => {
    setOrderModal({
      isOpen: false,
      product: null,
      step: 'size',
      selectedSize: '',
      customerEmail: '',
      customerName: ''
    });
  };

  const handleSizeSelection = (size: string) => {
    setOrderModal(prev => ({
      ...prev,
      selectedSize: size,
      step: 'email'
    }));
  };

  const handleProceedToPayment = async () => {
    if (!orderModal.customerEmail || !orderModal.customerName) {
      alert('Please enter your email and name');
      return;
    }

    if (!orderModal.product || !orderModal.selectedSize) {
      alert('Please select a size');
      return;
    }

    try {
      setOrderModal(prev => ({ ...prev, step: 'processing' }));

      // Create order and support ticket
      const { data: orderData, error: orderError } = await supabase.functions.invoke('create-merch-order', {
        body: {
          productId: orderModal.product.id,
          customerEmail: orderModal.customerEmail,
          selectedSize: orderModal.selectedSize,
          amount: orderModal.product.price,
          productName: orderModal.product.name,
          productImageUrl: orderModal.product.image_url
        }
      });

      if (orderError) throw orderError;

      const paymentId = orderData?.data?.paymentId;

      if (!paymentId) {
        throw new Error('Failed to create order');
      }

      // Process PayFast payment
      const { data: paymentData, error: paymentError } = await supabase.functions.invoke('process-merch-payment', {
        body: {
          amount: orderModal.product.price,
          itemName: orderModal.product.name,
          itemDescription: `${orderModal.product.name} - Size: ${orderModal.selectedSize}`,
          customerEmail: orderModal.customerEmail,
          customerName: orderModal.customerName,
          paymentId: paymentId,
          returnUrl: `${window.location.origin}/#/merch-store?payment=success`,
          cancelUrl: `${window.location.origin}/#/merch-store?payment=cancelled`
        }
      });

      if (paymentError) throw paymentError;

      const { paymentUrl, formData } = paymentData?.data || {};

      if (!paymentUrl || !formData) {
        throw new Error('Failed to process payment');
      }

      // Create form and submit to PayFast
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = paymentUrl;

      Object.keys(formData).forEach(key => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = formData[key];
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();

    } catch (err: any) {
      console.error('Payment error:', err);
      alert(`Error processing payment: ${err.message}`);
      setOrderModal(prev => ({ ...prev, step: 'email' }));
    }
  };

  // Grid layout showing all products

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white flex items-center justify-center">
        <div className="text-xl">Loading merchandise...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white flex items-center justify-center">
        <div className="text-red-500 text-xl">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 text-white">
      {!isPopup && (
        <header className="bg-black/50 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <img 
                  src="/media/logo.png" 
                  alt="Fight Club SA Logo" 
                  className="h-12 w-auto"
                />
                <div>
                  <h1 className="text-2xl font-bold">Fight Club SA</h1>
                  <p className="text-sm text-gray-400">Merchandise Store</p>
                </div>
              </div>
            </div>
          </div>
        </header>
      )}

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-black uppercase text-white mb-4">
            Official Fight Club Merchandise
          </h2>
          <p className="text-lg text-gray-300">
            Premium quality gear for champions
          </p>
        </div>

        {/* 4x4 Grid Layout - All Products */}
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map(product => (
              <div key={product.id} className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-xl overflow-hidden hover:bg-gray-800/70 transition-all cursor-pointer group" onClick={() => openOrderModal(product)}>
                <div className="aspect-square bg-gray-900 flex items-center justify-center overflow-hidden p-4">
                  {product.image_url ? (
                    <img 
                      src={product.image_url} 
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.parentElement!.innerHTML = `
                          <div class="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
                            <svg class="w-24 h-24 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        `;
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
                      <svg className="w-24 h-24 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h4 className="font-bold text-white mb-2 group-hover:text-red-500 transition-colors text-center text-sm">
                    {product.name}
                  </h4>
                  <p className="text-xs text-gray-400 mb-3 text-center line-clamp-2">
                    {product.description}
                  </p>
                  <div className="text-center">
                    <span className="text-lg font-bold text-red-500 block mb-3">
                      R{product.price.toFixed(2)}
                    </span>
                    <button className="bg-white text-black px-4 py-2 rounded-lg font-medium hover:bg-red-500 hover:text-white transition-all text-sm">
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Order Modal */}
      {orderModal.isOpen && orderModal.product && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeOrderModal}>
          <div className="bg-gray-900 rounded-2xl border border-gray-700 p-8 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white">
                {orderModal.step === 'size' && 'Select Size'}
                {orderModal.step === 'email' && 'Your Details'}
                {orderModal.step === 'processing' && 'Processing...'}
              </h3>
              <button
                onClick={closeOrderModal}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mb-6">
              <h4 className="font-bold text-white mb-2">{orderModal.product.name}</h4>
              <p className="text-red-500 text-2xl font-bold">R{orderModal.product.price.toFixed(2)}</p>
            </div>

            {orderModal.step === 'size' && (
              <div>
                <p className="text-gray-300 mb-4">Choose your size:</p>
                <div className="grid grid-cols-2 gap-3">
                  {orderModal.product.size_options.map(size => (
                    <button
                      key={size}
                      onClick={() => handleSizeSelection(size)}
                      className="bg-gray-800 hover:bg-red-600 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {orderModal.step === 'email' && (
              <div>
                <p className="text-gray-300 mb-4">Selected size: <span className="font-bold text-white">{orderModal.selectedSize}</span></p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={orderModal.customerName}
                      onChange={(e) => setOrderModal(prev => ({ ...prev, customerName: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-red-500"
                      placeholder="Enter your name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Your Email
                    </label>
                    <input
                      type="email"
                      value={orderModal.customerEmail}
                      onChange={(e) => setOrderModal(prev => ({ ...prev, customerEmail: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-red-500"
                      placeholder="Enter your email"
                    />
                  </div>
                  <div className="flex gap-3 mt-6">
                    <button
                      onClick={() => setOrderModal(prev => ({ ...prev, step: 'size' }))}
                      className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-lg font-semibold transition-all"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleProceedToPayment}
                      className="flex-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white py-3 rounded-lg font-semibold transition-all"
                    >
                      Proceed to Payment
                    </button>
                  </div>
                </div>
              </div>
            )}

            {orderModal.step === 'processing' && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-500 mx-auto mb-4"></div>
                <p className="text-gray-300">Redirecting to payment...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PopupMerchStore;
