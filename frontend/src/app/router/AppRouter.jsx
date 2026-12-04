import { Navigate, Route, Routes } from 'react-router-dom';

import { ROUTES } from '../../constants/index.js';
import { RequireAdmin } from '../../features/auth/components/RequireAdmin.jsx';
import { RequireCustomer } from '../../features/auth/components/RequireCustomer.jsx';
import { RequireRider } from '../../features/auth/components/RequireRider.jsx';
import { AdminDashboardPage } from '../../routes/admin/AdminDashboardPage.jsx';
import { AdminLayout } from '../../routes/admin/AdminLayout.jsx';
import { AdminMenuPage } from '../../routes/admin/AdminMenuPage.jsx';
import { AdminOrderDetailsPage } from '../../routes/admin/AdminOrderDetailsPage.jsx';
import { AdminOrdersPage } from '../../routes/admin/AdminOrdersPage.jsx';
import { AdminRidersPage } from '../../routes/admin/AdminRidersPage.jsx';
import { CartPage } from '../../routes/customer/CartPage.jsx';
import { CheckoutPage } from '../../routes/customer/CheckoutPage.jsx';
import { CustomerLayout } from '../../routes/customer/CustomerLayout.jsx';
import { FoodDetailsPage } from '../../routes/customer/FoodDetailsPage.jsx';
import { ForgotPasswordPage } from '../../routes/customer/ForgotPasswordPage.jsx';
import { HomePage } from '../../routes/customer/HomePage.jsx';
import { LoginPage } from '../../routes/customer/LoginPage.jsx';
import { MenuPage } from '../../routes/customer/MenuPage.jsx';
import { OrderConfirmationPage } from '../../routes/customer/OrderConfirmationPage.jsx';
import { OrderTrackingPage } from '../../routes/customer/OrderTrackingPage.jsx';
import { ProfilePage } from '../../routes/customer/ProfilePage.jsx';
import { SignUpPage } from '../../routes/customer/SignUpPage.jsx';
import { RiderDashboardPage } from '../../routes/rider/RiderDashboardPage.jsx';
import { RiderHistoryPage } from '../../routes/rider/RiderHistoryPage.jsx';
import { RiderLayout } from '../../routes/rider/RiderLayout.jsx';
import { RiderOrdersPage } from '../../routes/rider/RiderOrdersPage.jsx';

/**
 * Application route tree.
 * Only the customer homepage exists so far — the admin and rider areas are
 * mounted here as their phases begin.
 */
export function AppRouter() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.MENU} element={<MenuPage />} />
        <Route path={ROUTES.FOOD_DETAILS} element={<FoodDetailsPage />} />
        <Route path={ROUTES.SIGNUP} element={<SignUpPage />} />
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
        <Route
          path={ROUTES.CART}
          element={
            <RequireCustomer>
              <CartPage />
            </RequireCustomer>
          }
        />
        <Route
          path={ROUTES.CHECKOUT}
          element={
            <RequireCustomer>
              <CheckoutPage />
            </RequireCustomer>
          }
        />
        <Route
          path={ROUTES.PROFILE}
          element={
            <RequireCustomer>
              <ProfilePage />
            </RequireCustomer>
          }
        />
        <Route
          path={ROUTES.ORDERS}
          element={
            <RequireCustomer>
              <ProfilePage defaultSection="orders" />
            </RequireCustomer>
          }
        />
        <Route
          path={`${ROUTES.ORDERS}/:id`}
          element={
            <RequireCustomer>
              <OrderConfirmationPage />
            </RequireCustomer>
          }
        />
        <Route
          path={`${ROUTES.ORDERS}/:id/track`}
          element={
            <RequireCustomer>
              <OrderTrackingPage />
            </RequireCustomer>
          }
        />
      </Route>

      <Route
        path={ROUTES.ADMIN}
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="orders/:id" element={<AdminOrderDetailsPage />} />
        <Route path="menu" element={<AdminMenuPage />} />
        <Route path="riders" element={<AdminRidersPage />} />
      </Route>

      <Route
        path={ROUTES.RIDER}
        element={
          <RequireRider>
            <RiderLayout />
          </RequireRider>
        }
      >
        <Route index element={<RiderDashboardPage />} />
        <Route path="orders" element={<RiderOrdersPage />} />
        <Route path="history" element={<RiderHistoryPage />} />
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}

export default AppRouter;
