import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from '@/components/ThemeProvider'
import { AuthProvider } from '@/contexts/AuthContext'

import LandingPage from '@/pages/LandingPage'
import FeaturesPage from '@/pages/FeaturesPage'
import HowItWorksPage from '@/pages/HowItWorksPage'
import DemoPage from '@/pages/DemoPage'

import { AuthLayout } from '@/layouts/AuthLayout'
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import OnboardingPage from '@/pages/OnboardingPage'

import DashboardRedirectPage from '@/pages/dashboard/DashboardRedirectPage'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import OverviewPage from '@/pages/dashboard/OverviewPage'
import ClientsPage from '@/pages/clients/ClientsPage'
import NewClientPage from '@/pages/clients/NewClientPage'
import EditClientPage from '@/pages/clients/EditClientPage'
import ClientDetailPage from '@/pages/clients/ClientDetailPage'
import ClientMessagesPage from '@/pages/clients/ClientMessagesPage'
import InvoicesPage from '@/pages/invoices/InvoicesPage'
import NewInvoicePage from '@/pages/invoices/NewInvoicePage'
import EditInvoicePage from '@/pages/invoices/EditInvoicePage'
import InvoiceDetailPage from '@/pages/invoices/InvoiceDetailPage'
import RecurringPage from '@/pages/recurring/RecurringPage'
import NewRecurringPage from '@/pages/recurring/NewRecurringPage'
import ExpensesPage from '@/pages/expenses/ExpensesPage'
import ForecastPage from '@/pages/forecast/ForecastPage'
import TeamSettingsPage from '@/pages/settings/TeamSettingsPage'

import { PortalLayout } from '@/layouts/PortalLayout'
import PortalVerifyPage from '@/pages/portal/PortalVerifyPage'
import PortalInvalidPage from '@/pages/portal/PortalInvalidPage'
import PortalInvoicePage from '@/pages/portal/PortalInvoicePage'
import PortalOverviewPage from '@/pages/portal/PortalOverviewPage'
import PortalInvoicesPage from '@/pages/portal/PortalInvoicesPage'
import PortalMessagesPage from '@/pages/portal/PortalMessagesPage'
import PortalProfilePage from '@/pages/portal/PortalProfilePage'

export default function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public marketing pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/demo" element={<DemoPage />} />

            {/* Auth pages */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Onboarding */}
            <Route path="/onboarding" element={<OnboardingPage />} />

            {/* Dashboard */}
            <Route path="/dashboard" element={<DashboardRedirectPage />} />
            <Route path="/dashboard/:workspaceSlug" element={<DashboardLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="clients" element={<ClientsPage />} />
              <Route path="clients/new" element={<NewClientPage />} />
              <Route path="clients/:id" element={<ClientDetailPage />} />
              <Route path="clients/:id/edit" element={<EditClientPage />} />
              <Route path="clients/:id/messages" element={<ClientMessagesPage />} />
              <Route path="invoices" element={<InvoicesPage />} />
              <Route path="invoices/new" element={<NewInvoicePage />} />
              <Route path="invoices/:id" element={<InvoiceDetailPage />} />
              <Route path="invoices/:id/edit" element={<EditInvoicePage />} />
              <Route path="recurring" element={<RecurringPage />} />
              <Route path="recurring/new" element={<NewRecurringPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="forecast" element={<ForecastPage />} />
              <Route path="settings/team" element={<TeamSettingsPage />} />
            </Route>

            {/* Client Portal */}
            <Route path="/portal/verify" element={<PortalVerifyPage />} />
            <Route path="/portal/invalid" element={<PortalInvalidPage />} />
            <Route path="/portal/dashboard" element={<PortalLayout />}>
              <Route index element={<PortalOverviewPage />} />
              <Route path="invoices" element={<PortalInvoicesPage />} />
              <Route path="messages" element={<PortalMessagesPage />} />
              <Route path="profile" element={<PortalProfilePage />} />
            </Route>
            <Route path="/portal/:invoiceId" element={<PortalInvoicePage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  )
}
