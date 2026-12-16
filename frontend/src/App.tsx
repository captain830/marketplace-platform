import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from './hooks/useAuth';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AuthCallback from './pages/auth/AuthCallback';
import { PublicLayout } from './components/layout/PublicLayout';
import { VendorLayout } from './components/vendor/VendorLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import Home from './pages/public/Home';
import Products from './pages/public/Products';
import ProductDetails from './pages/public/ProductDetails';
import StorePage from './pages/public/StorePage';
import Wishlist from './pages/customer/Wishlist';
import Cart from './pages/customer/Cart';
import Checkout from './pages/customer/Checkout';
import Orders from './pages/customer/Orders';
import OrderDetail from './pages/customer/OrderDetail';
import RegisterVendor from './pages/vendor/RegisterVendor';
import VendorOverview from './pages/vendor/Overview';
import VendorProducts from './pages/vendor/Products';
import VendorOrdersPage from './pages/vendor/Orders';
import StoreSettings from './pages/vendor/StoreSettings';
import VendorSettings from './pages/vendor/Settings';
import Subscription from './pages/vendor/Subscription';
import Featured from './pages/vendor/Featured';
import WalletPage from './pages/vendor/Wallet';
import AdminVendors from './pages/admin/Vendors';
import AdminRevenue from './pages/admin/Revenue';
import AdminPayouts from './pages/admin/Payouts';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnMount: false,
      refetchOnReconnect: false,
      staleTime: 5 * 60_000,
      gcTime: 30 * 60_000,
    },
    mutations: { retry: 0 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:slug" element={<ProductDetails />} />
              <Route path="/stores/:slug" element={<StorePage />} />

              <Route path="/wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
              <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
              <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
              <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
              <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
              <Route path="/vendor/register" element={<ProtectedRoute><RegisterVendor /></ProtectedRoute>} />

              <Route
                path="/admin/vendors"
                element={
                  <ProtectedRoute roles={['admin', 'super_admin']}>
                    <AdminVendors />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/revenue"
                element={
                  <ProtectedRoute roles={['admin', 'super_admin']}>
                    <AdminRevenue />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/payouts"
                element={
                  <ProtectedRoute roles={['admin', 'super_admin']}>
                    <AdminPayouts />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route
              element={
                <ProtectedRoute>
                  <VendorLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/vendor" element={<VendorOverview />} />
              <Route path="/vendor/orders" element={<VendorOrdersPage />} />
              <Route path="/vendor/products" element={<VendorProducts />} />
              <Route path="/vendor/wallet" element={<WalletPage />} />
              <Route path="/vendor/subscription" element={<Subscription />} />
              <Route path="/vendor/featured" element={<Featured />} />
              <Route path="/vendor/store" element={<StoreSettings />} />
              <Route path="/vendor/settings" element={<VendorSettings />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}