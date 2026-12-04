import { createContext, Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import { glassEnabled } from './utils/platform';
import { lazyPage, preloadPages } from './utils/lazyPage';
import { forgetShownData } from './hooks/useApi';
import { API_URL, MAINTENANCE_MODE } from './config';
import { createApiClient, toApiError } from './api/client';
import { glassTheme } from './theme/glass';
import { ChakraProvider, useToast, extendTheme } from '@chakra-ui/react';
import Layout from './pages/Layout';
import ErrorBoundary from './components/error';
import { LoadingState } from './components/states';
import { RoleRedirect, SETTINGS_NOTICE } from './components/team';
import { WalletPinProvider } from './components/walletPin';
import { InstalledPushPrompt } from './components/WebPush';
import { forget as forgetPushDevice, sync as syncPushDevice } from './utils/webPush';
import { VisitPing } from './hooks/useVisitPing';
import { NotificationSound } from './hooks/useNotificationSound';
import { canChangeSettings, canUseWallet, isOwner } from './utils/team';


// pages — the landing page, site layout and login load up front; everything
// else is split into its own chunk and fetched when first visited.
const HomePage = lazyPage(() => import('./pages/marketplace/HomePage'));
import LandingPage from './pages/LandingPage';
import AssistantLauncher from './components/assistant/AssistantLauncher';
const ComingSoon = lazyPage(() => import('./pages/ComingSoon'));
const PrivacyPolicyPage = lazyPage(() => import('./pages/PrivacyPolicyPage'));
const TermsOfServicePage = lazyPage(() => import('./pages/TermsOfServicePage'));
const AboutPage = lazyPage(() => import('./pages/public/AboutPage'));
const FeaturesPage = lazyPage(() => import('./pages/public/FeaturesPage'));
const BusinessPage = lazyPage(() => import('./pages/public/BusinessPage'));
const SupportPage = lazyPage(() => import('./pages/SupportPage'));
const CheckoutStatus = lazyPage(() => import('./pages/marketplace/checkout/CheckoutStatus'));
const WalletSettingsPage = lazyPage(() => import('./pages/marketplace/wallet/Settings'));
const EditServiceOffering = lazyPage(() => import('./pages/dashboard/mechanic/services/EditServiceOffering'));


const RentListing = lazyPage(() => import('./pages/marketplace/rent/RentListing'));
const RentDetail = lazyPage(() => import('./pages/marketplace/rent/RentDetail'));
const BuyListing = lazyPage(() => import('./pages/marketplace/buy/BuyListing'));
const BuyDetail = lazyPage(() => import('./pages/marketplace/buy/BuyDetail'));
const FeaturedCarPage = lazyPage(() => import('./pages/marketplace/FeaturedCar'));
const BrandPage = lazyPage(() => import('./pages/marketplace/BrandPage'));
const MechanicSearchPage = lazyPage(() => import('./pages/marketplace/search/MechanicSearch'));
const CarSearchPage = lazyPage(() => import('./pages/marketplace/search/CarSearch'));
const MechanicListPage = lazyPage(() => import('./pages/marketplace/mechanics/MechanicsListing'));
const ConfirmMechanicBookingPage = lazyPage(() => import('./pages/marketplace/mechanics/ConfirmBooking'));
const BookingTrackingPage = lazyPage(() => import('./pages/marketplace/mechanics/BookingTracking'));
const MechanicDetailPage = lazyPage(() => import('./pages/marketplace/mechanics/MechanicDetail'));
const LoginView = lazyPage(() => import('./pages/auth/Login'));
const SignupView = lazyPage(() => import('./pages/auth/Signup'));
const BusinessSignupView = lazyPage(() => import('./pages/auth/BusinessProfile'));
const ResetPasswordView = lazyPage(() => import('./pages/auth/ResetPassword'));
const JoinTeamView = lazyPage(() => import('./pages/auth/JoinTeam'));
const TeamPage = lazyPage(() => import('./pages/dashboard/team/Team'));
const ChatLayout = lazyPage(() => import('./pages/marketplace/chat/Layout'));
const ChatRoom = lazyPage(() => import('./pages/marketplace/chat/ChatRoom'));
const CartPage = lazyPage(() => import('./pages/marketplace/CartPage'));
const CheckoutPage = lazyPage(() => import('./pages/marketplace/checkout/CheckoutPage'));
const CheckoutWithInspection = lazyPage(() => import('./pages/marketplace/checkout/CheckoutInspection'));
const DocumentSigningPage = lazyPage(() => import('./pages/marketplace/checkout/DocumentSigningPage'));
const NotificationsPage = lazyPage(() => import('./pages/marketplace/Notifications'));
const MyCarRequests = lazyPage(() => import('./pages/carrequests/MyRequests'));
const CarRequestDetail = lazyPage(() => import('./pages/carrequests/RequestDetail'));
const DealerCarRequests = lazyPage(() => import('./pages/carrequests/DealerRequests'));

// Mechanic Dashboard
const MechanicDashboardLayout = lazyPage(() => import('./pages/dashboard/mechanic/Layout'));
const MechanicGallery = lazyPage(() => import('./pages/dashboard/mechanic/Gallery'));
const MechanicDashboard = lazyPage(() => import('./pages/dashboard/mechanic/MechanicDashboard'));
const BookingsAdmin = lazyPage(() => import('./pages/dashboard/mechanic/Bookings'));
const ServiceOfferings = lazyPage(() => import('./pages/dashboard/mechanic/services/ServiceOfferings'));
const MechanicAnalytics = lazyPage(() => import('./pages/dashboard/mechanic/Analytics'));
const CreateServiceOffering = lazyPage(() => import('./pages/dashboard/mechanic/services/CreateServiceOffering'));
const BusinessProfile = lazyPage(() => import('./pages/dashboard/mechanic/settings/BusinessProfile'));

// Dealership Dashboard
const DealerProfile = lazyPage(() => import('./pages/marketplace/DealerProfile'));
const DealerDashboardLayout = lazyPage(() => import('./pages/dashboard/dealer/Layout'));
const DealerDashboard = lazyPage(() => import('./pages/dashboard/dealer/Dashboard'));
const ListingsAdmin = lazyPage(() => import('./pages/dashboard/dealer/inventory/Listings'));
const CreateListingAdmin = lazyPage(() => import('./pages/dashboard/dealer/inventory/CreateListing'));
const EditListingAdmin = lazyPage(() => import('./pages/dashboard/dealer/inventory/EditListing'));
const OrderListAdmin = lazyPage(() => import('./pages/dashboard/dealer/orders/OrderList'));
const AnalyticsDashboard = lazyPage(() => import('./pages/dashboard/dealer/analytics/AnalyticsOverview'));
const DealershipSettings = lazyPage(() => import('./pages/dashboard/dealer/settings/Settings'));

// Towing vans and car haulers: customer pages, and the business's own listings
const TowingListing = lazyPage(() => import('./pages/marketplace/transport/TowingListing'));
const HaulerListing = lazyPage(() => import('./pages/marketplace/transport/HaulerListing'));
const TransportDetail = lazyPage(() => import('./pages/marketplace/transport/TransportDetail'));
const MyTransport = lazyPage(() => import('./pages/dashboard/transport/MyTransport'));
const TransportForm = lazyPage(() => import('./pages/dashboard/transport/TransportForm'));

// Spare parts: customer pages
const PartsListing = lazyPage(() => import('./pages/marketplace/parts/PartsListing'));
const PartDetail = lazyPage(() => import('./pages/marketplace/parts/PartDetail'));
const PartsStorePage = lazyPage(() => import('./pages/marketplace/parts/PartsStore'));
const ManufacturerPage = lazyPage(() => import('./pages/marketplace/parts/ManufacturerPage'));
const BrandOverview = lazyPage(() => import('./pages/dashboard/manufacturer/BrandOverview'));
const ManufacturerCatalogue = lazyPage(() => import('./pages/dashboard/manufacturer/Catalogue'));
const AuthorisedSellers = lazyPage(() => import('./pages/dashboard/manufacturer/AuthorisedSellers'));
const BrandPageEditor = lazyPage(() => import('./pages/dashboard/manufacturer/BrandPageEditor'));
const PublicPreview = lazyPage(() => import('./components/PublicPreview'));
const PartsCart = lazyPage(() => import('./pages/marketplace/parts/PartsCart'));
const PartsCheckout = lazyPage(() => import('./pages/marketplace/parts/PartsCheckout'));
const PartsOrderPlaced = lazyPage(() => import('./pages/marketplace/parts/PartsOrderPlaced'));
const PartsOrders = lazyPage(() => import('./pages/marketplace/parts/PartsOrders'));
const PartsOrderDetail = lazyPage(() => import('./pages/marketplace/parts/PartsOrderDetail'));

// Spare parts: seller pages (parts dealers, and car dealers / mechanics who open a parts shop)
const PartsDealerDashboardLayout = lazyPage(() => import('./pages/dashboard/parts/Layout'));
const PartsShopGate = lazyPage(() => import('./pages/dashboard/parts/shop'));
const PartsShopOverview = lazyPage(() => import('./pages/dashboard/parts/Overview'));
const PartsShopParts = lazyPage(() => import('./pages/dashboard/parts/Parts'));
const PartsShopPartForm = lazyPage(() => import('./pages/dashboard/parts/PartForm'));
const PartsShopOrders = lazyPage(() => import('./pages/dashboard/parts/Orders'));
const PartsShopOrderDetail = lazyPage(() => import('./pages/dashboard/parts/OrderDetail'));
const PartsShopSettings = lazyPage(() => import('./pages/dashboard/parts/ShopSettings'));
const PartsDealerBusinessProfile = lazyPage(() => import('./pages/dashboard/parts/BusinessProfile'));

// Wallet
const WalletLayout = lazyPage(() => import('./pages/marketplace/wallet/Layout'));
const WalletHomePage = lazyPage(() => import('./pages/marketplace/wallet/Dashboard'));
const WalletDepositPage = lazyPage(() => import('./pages/marketplace/wallet/Deposit'));
const WalletTransactionsPage = lazyPage(() => import('./pages/marketplace/wallet/Transactions'));
const WalletWithdrawalPage = lazyPage(() => import('./pages/marketplace/wallet/Withdraw'));
const WalletSendPage = lazyPage(() => import('./pages/marketplace/wallet/Send'));


const BrandColors = extendTheme({
  colors: {
    'primary': '#0065B5',
    'secondary': '#1C3D5A',
    'tertiary': '#FDD153',
    'accent': '#F2F3F5',
    'white': '#FFFFFF',
  }
}, glassEnabled ? glassTheme : {})

export const GlobalStore = createContext({
  notify: undefined,
  notifyError: undefined,
  api: undefined,
  loading: undefined,
  authUser: undefined,
  apiUrl: API_URL,
  getCookie: undefined,
  setCookie: undefined,
  logout: undefined,
  redirect: undefined,
  commaInt: undefined,
  naturalDate: undefined,
});


// Must be a module-level constant — a fresh array each render makes
// useJsApiLoader tear down and re-inject the script on every render.
const AUTH_STORAGE_KEY = 'motaa-auth-user';

function readStoredUser(){
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    const user = raw ? JSON.parse(raw) : null;
    return user?.token ? user : null;
  } catch (e) {
    return null;
  }
}

let lastServerNotice = 0;

// The seller's parts shop. The same screens serve parts dealers (their whole dashboard) and car
// dealers / mechanics ("Parts shop" in their dashboard). Notifications link to these exact paths.
// Called as a function inside <Routes>, which only accepts <Route> elements as children.
function partsShopRoutes(canSettings = true){
  return (
    <Route ErrorBoundary={ErrorBoundary} path='/parts-store' element={<PartsShopGate />}>
      <Route ErrorBoundary={ErrorBoundary} path='parts/add' element={<PartsShopPartForm />} />
      <Route ErrorBoundary={ErrorBoundary} path='parts/:partId' element={<PartsShopPartForm />} />
      <Route ErrorBoundary={ErrorBoundary} path='parts' element={<PartsShopParts />} />
      <Route ErrorBoundary={ErrorBoundary} path='orders/:orderId' element={<PartsShopOrderDetail />} />
      <Route ErrorBoundary={ErrorBoundary} path='orders' element={<PartsShopOrders />} />
      <Route ErrorBoundary={ErrorBoundary} path='settings' element={canSettings ? <PartsShopSettings /> : <RoleRedirect message={SETTINGS_NOTICE} />} />
      <Route ErrorBoundary={ErrorBoundary} path='brand' element={<BrandOverview />} />
      <Route ErrorBoundary={ErrorBoundary} path='catalogue' element={<ManufacturerCatalogue />} />
      <Route ErrorBoundary={ErrorBoundary} path='sellers' element={<AuthorisedSellers />} />
      <Route ErrorBoundary={ErrorBoundary} path='brand-page' element={canSettings ? <BrandPageEditor /> : <RoleRedirect message={SETTINGS_NOTICE} />} />
      <Route ErrorBoundary={ErrorBoundary} path='' element={<PartsShopOverview />} />
      <Route ErrorBoundary={ErrorBoundary} path='*' element={<Navigate to='/parts-store' replace />} />
    </Route>
  );
}

// Towing vans and car haulers can be browsed without logging in (requesting one needs an account).
function publicTransportRoutes(){
  return (
    <Fragment>
      <Route ErrorBoundary={ErrorBoundary} path='/towing' element={<TowingListing />} />
      <Route ErrorBoundary={ErrorBoundary} path='/towing/:serviceId' element={<TransportDetail kind='towing' />} />
      <Route ErrorBoundary={ErrorBoundary} path='/car-haulers' element={<HaulerListing />} />
      <Route ErrorBoundary={ErrorBoundary} path='/car-haulers/:serviceId' element={<TransportDetail kind='hauler' />} />
    </Fragment>
  );
}

// A mechanic's towing vans or a dealer's car haulers (the API knows which from the account).
function businessTransportRoutes(){
  return (
    <Route ErrorBoundary={ErrorBoundary} path='/transport' element={<Outlet />}>
      <Route ErrorBoundary={ErrorBoundary} path='add' element={<TransportForm />} />
      <Route ErrorBoundary={ErrorBoundary} path=':serviceId' element={<TransportForm />} />
      <Route ErrorBoundary={ErrorBoundary} path='' element={<MyTransport />} />
    </Route>
  );
}

// Parts pages anyone can browse without logging in (the cart, checkout and orders need an account).
function publicPartsRoutes(){
  return (
    <Fragment>
      <Route ErrorBoundary={ErrorBoundary} path='/parts' element={<PartsListing />} />
      <Route ErrorBoundary={ErrorBoundary} path='/parts/stores/:storeId' element={<PartsStorePage />} />
      <Route ErrorBoundary={ErrorBoundary} path='/manufacturers/:slug' element={<ManufacturerPage />} />
    </Fragment>
  );
}

  
function App() {
  const notification = useToast();
  const [authUser, setAuthUser] = useState(readStoredUser)
  const isAuthenticated = Boolean(authUser)
  const loading = false
  const [otherContext, setOtherContext] = useState({})
  // the API client reads the token through a ref so it can stay a stable object
  const tokenRef = useRef(authUser?.token)
  tokenRef.current = authUser?.token

  // The API client: returns parsed bodies and throws ApiError with a readable
  // message (see src/api/client.js). Use this for all new code.
  const api = useMemo(() => createApiClient({
    baseURL: API_URL,
    getToken: () => tokenRef.current,
    onUnauthorized: () => endSession('Your session has expired. Please log in again.'),
    onConnectionProblem: (error) => notifyServerTrouble(error.message),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  // One toast per burst of failures, not one per request.
  function notifyServerTrouble(message){
    const now = Date.now();
    if (now - lastServerNotice < 8000) return;
    lastServerNotice = now;
    notification({ title: 'Connection problem', description: message, status: 'error', duration: 5000, isClosable: true });
  }

  function reloadApp(){
    // reloads user data including auth tokens
    // use after verification or destructive actions only.
    
  }
  
  function getCookie(name){
    const value = Cookies.get(name)
    try { return value ? JSON.parse(value) : value } catch (e) { return value }
  }

  async function logout(){
    return onLogout();
  }

  function notify({ title, body, icon, color = 'green', duration = 3500 }){
    notification({
      title,
      description: body,
      icon,
      colorScheme: color,
      status: color === 'red' ? 'error' : color === 'green' ? 'success' : 'info',
      duration,
      isClosable: true,
    })
  }

  /** Toast for a failed request; accepts an ApiError or anything thrown. */
  function notifyError(error, title = "That didn't work"){
    const apiError = toApiError(error)
    notify({ title, body: apiError.message, color: 'red', duration: 5000 })
  }

  function redirect(url, timeout){
    if(timeout){
      setTimeout(() => window.location.href = `${url}`, timeout)
    }else{
      window.location.href = `${url}`
    }
  }

  /** Store the logged-in user returned by /accounts/login/ or /accounts/register/. */
  function onAuthenticated(data){
    if (!data?.token) {
      console.error('onAuthenticated called without a token', data)
      return
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({...data}));
    setAuthUser({...data})
  }

  /** The owner's team started or ended (Team page): conversations then show, or stop showing, who has them. */
  const setHasTeam = useCallback((hasTeam) => {
    setAuthUser((current) => {
      if (!current || Boolean(current.has_team) === Boolean(hasTeam)) return current;
      const next = { ...current, has_team: Boolean(hasTeam) };
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  /** Log out locally (and say why, when the server ended the session). */
  const endSession = useCallback((message) => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthUser(null);
    if (message) {
      notification({ title: 'Signed out', description: message, status: 'warning', duration: 5000, isClosable: true, id: 'session-ended' })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function naturalDate (dateObj) {
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ]
    return (`${months[dateObj.getMonth()]} ${dateObj.getDate()}, ${dateObj.getFullYear()}`)
  }

  function naturalTime (dateObj) {
    let time = 'am'
    let hours = dateObj.getHours()
    if (hours >= 12){
      time = 'pm'
      if (hours > 12){
        hours -= 12
      }
    }
    if (hours === 0) hours = 12
    return (`${hours}:${String(dateObj.getMinutes()).padStart(2, '0')} ${time}`)
  }

  function setCookie({name, val, expires}){
    let cookie = Cookies.set(name, val, { expires })
    return cookie
  }


  function onError(message){
    notify({
        'title': 'Error!',
        'body': message || 'Something went wrong!',
        'color': 'red'
    });
  }
  
  async function onLogout(){
    // stop this account's notifications on this device while the token still works (never wait long for it)
    await Promise.race([forgetPushDevice(api).catch(() => {}), new Promise((resolve) => setTimeout(resolve, 2500))]);
    endSession();
  }

  // 1234567.5 -> "1,234,567.5"; missing/invalid values show as "0" instead of "NaN"
  function commaInt(number) {
    const value = Number(number);
    if (number === null || number === undefined || number === '' || !Number.isFinite(value)) return '0';
    const [whole, fraction] = (Math.round(value * 100) / 100).toString().split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return fraction ? `${grouped}.${fraction}` : grouped;
  }

  const context = {
    notify,
    notifyError,
    api,
    maintenanceMode: MAINTENANCE_MODE,
    authUser,
    loading,
    onLogout,
    onError,
    setCookie,
    getCookie,
    onAuthenticated,
    setHasTeam,
    isAuthenticated,
    commaInt,
    redirect,
    logout,
    naturalDate,
    naturalTime,
    setOtherContext,
    otherContext,
  }

  // remembered page data belongs to whoever was signed in
  const sessionToken = authUser?.token;
  useEffect(() => { forgetShownData(); }, [sessionToken]);
  // a device that already allowed notifications: make sure the server sends them to whoever is signed in now
  useEffect(() => { if (sessionToken) syncPushDevice(api).catch(() => {}); }, [api, sessionToken]);

  // fetch the code for the pages this visitor is most likely to open next, while the browser is idle
  const visitorType = authUser?.user_type;
  useEffect(() => {
    const pages = !visitorType ? [LoginView, SignupView, PartsListing]
      : visitorType === 'customer' ? [HomePage, BuyListing, RentListing, MechanicListPage, PartsListing, TowingListing, HaulerListing, BuyDetail, RentDetail, MechanicDetailPage, PartDetail, TransportDetail, CartPage, WalletLayout, WalletHomePage]
      : visitorType === 'dealer' ? [DealerDashboardLayout, DealerDashboard, ListingsAdmin, OrderListAdmin, MyTransport]
      : visitorType === 'mechanic' ? [MechanicDashboardLayout, MechanicDashboard, BookingsAdmin, ServiceOfferings, MyTransport]
      : [PartsDealerDashboardLayout, PartsShopGate, PartsShopOverview, PartsShopParts, PartsShopOrders];
    return preloadPages(pages);
  }, [visitorType]);

  // A team member's role can be changed by the owner while they are signed in, and an owner's team
  // can start or end: pick both up when the app opens. (The server enforces the role either way;
  // this only keeps the menus honest.)
  const isBusinessLogin = ['dealer', 'mechanic', 'parts_dealer'].includes(authUser?.user_type);
  useEffect(() => {
    if (!isBusinessLogin || !sessionToken) return undefined;
    let active = true;
    api.get('/accounts/profile/').then((body) => {
      const fresh = body?.data;
      if (!active || !fresh?.team_role) return;
      setAuthUser((current) => {
        if (!current || current.token !== sessionToken) return current;
        const fields = ['team_role', 'team_role_label', 'business_name', 'first_name', 'last_name', 'has_team'];
        if (fields.every((field) => (fresh[field] ?? current[field]) === current[field])) return current;
        const next = { ...current };
        fields.forEach((field) => { if (fresh[field] !== undefined) next[field] = fresh[field]; });
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    }).catch(() => {});
    return () => { active = false; };
  }, [api, isBusinessLogin, sessionToken]);

  // what this person's role opens (owner: everything; see src/utils/team.js)
  const walletAllowed = !isBusinessLogin || canUseWallet(authUser);
  const canSettings = canChangeSettings(authUser);
  const teamPage = isOwner(authUser) ? <TeamPage /> : <RoleRedirect message='Only the business owner can manage the team.' />;

  // keep tabs in sync: logging in/out in one tab applies to the others
  useEffect(() => {
    function onStorage(event){
      if (event.key === AUTH_STORAGE_KEY) setAuthUser(readStoredUser())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  
  return (
     <ChakraProvider theme={BrandColors}>
     <ErrorBoundary>
      <Router ErrorBoundary={ErrorBoundary}>
        <GlobalStore.Provider value={context}>
          <VisitPing />
          <NotificationSound />
          <AssistantLauncher />
          <WalletPinProvider>
           <Suspense fallback={<LoadingState minH="70vh" label="Loading…" />}>
           <Routes ErrorBoundary={ErrorBoundary}>
            {authUser ? (
                <Fragment>
                  {authUser?.user_type === 'dealer' ? (
                    <Route ErrorBoundary={ErrorBoundary} element={<DealerDashboardLayout />}>
                      <Route ErrorBoundary={ErrorBoundary} path='/dashboard' element={<DealerDashboard />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/orders' element={<OrderListAdmin />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/inventory' element={<><Outlet /></>}>
                        <Route ErrorBoundary={ErrorBoundary} path='edit/:listingId' element={<EditListingAdmin />} />
                        <Route ErrorBoundary={ErrorBoundary} path='add' element={<CreateListingAdmin />} />
                        <Route ErrorBoundary={ErrorBoundary} path='' element={<ListingsAdmin />} />
                      </Route>
                      {partsShopRoutes(canSettings)}
                      {businessTransportRoutes()}
                      <Route ErrorBoundary={ErrorBoundary} path='/car-requests' element={<DealerCarRequests />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/analytics' element={<AnalyticsDashboard />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/settings' element={canSettings ? <DealershipSettings /> : <RoleRedirect message={SETTINGS_NOTICE} />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/team' element={teamPage} />
                      <Route ErrorBoundary={ErrorBoundary} path='/support' element={<SupportPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/notifications' element={<NotificationsPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/*' element={<Navigate to={'/dashboard'} />} />
                    </Route>
                    ) : authUser?.user_type === 'mechanic' ? (
                      <Route ErrorBoundary={ErrorBoundary} element={<MechanicDashboardLayout />}>
                        <Route ErrorBoundary={ErrorBoundary} path='/analytics' element={<MechanicAnalytics />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/dashboard' element={<MechanicDashboard />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/gallery' element={<MechanicGallery />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/bookings' element={<BookingsAdmin />} />
                        
                        <Route ErrorBoundary={ErrorBoundary} path='/services' element={<> <Outlet /> </>}>
                          <Route ErrorBoundary={ErrorBoundary} path='edit/:serviceId' element={<EditServiceOffering />} />
                          <Route ErrorBoundary={ErrorBoundary} path='add' element={<CreateServiceOffering />} />
                          <Route ErrorBoundary={ErrorBoundary} path='' element={<ServiceOfferings />} />
                        </Route>

                        {partsShopRoutes(canSettings)}
                        {businessTransportRoutes()}
                        <Route ErrorBoundary={ErrorBoundary} path='/settings' element={canSettings ? <BusinessProfile /> : <RoleRedirect message={SETTINGS_NOTICE} />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/team' element={teamPage} />
                        <Route ErrorBoundary={ErrorBoundary} path='/support' element={<SupportPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/notifications' element={<NotificationsPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/*' element={<Navigate to={'/dashboard'} />} />
                      </Route>
                    ) : authUser?.user_type === 'parts_dealer' ? (
                      <Route ErrorBoundary={ErrorBoundary} element={<PartsDealerDashboardLayout />}>
                        {partsShopRoutes(canSettings)}
                        {/* a parts dealer's dashboard is their shop */}
                        <Route ErrorBoundary={ErrorBoundary} path='/dashboard' element={<Navigate to='/parts-store' replace />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/settings' element={canSettings ? <PartsDealerBusinessProfile /> : <RoleRedirect message={SETTINGS_NOTICE} />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/team' element={teamPage} />
                        <Route ErrorBoundary={ErrorBoundary} path='/support' element={<SupportPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/notifications' element={<NotificationsPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/*' element={<Navigate to='/parts-store' replace />} />
                      </Route>
                    ) : (
                      <Route ErrorBoundary={ErrorBoundary} element={<Layout />}>
                        <Route ErrorBoundary={ErrorBoundary} path='/rent' element={<RentListing />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/rent/:listingId' element={<RentDetail />} />

                        <Route ErrorBoundary={ErrorBoundary} path='/buy' element={<BuyListing />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/buy/:listingId' element={<BuyDetail />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/featured/:slug' element={<FeaturedCarPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/brands/:slug' element={<BrandPage />} />
                        
                        <Route ErrorBoundary={ErrorBoundary} path='/mechanics' element={<MechanicListPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/mechanics/book/:mechId' element={<ConfirmMechanicBookingPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/mechanics/:mechId' element={<MechanicDetailPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/dealership/:dealerId' element={<DealerProfile />} />
                        
                        {/* spare parts: the specific paths come before /parts/:partId */}
                        {publicPartsRoutes()}
                        <Route ErrorBoundary={ErrorBoundary} path='/parts/cart' element={<PartsCart />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/parts/checkout/placed' element={<PartsOrderPlaced />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/parts/checkout' element={<PartsCheckout />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/parts/orders/:orderId' element={<PartsOrderDetail />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/parts/orders' element={<PartsOrders />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/parts/:partId' element={<PartDetail />} />
                        {publicTransportRoutes()}

                        <Route ErrorBoundary={ErrorBoundary} path='/bookings/:bookingId' element={<BookingTrackingPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/cart' element={<CartPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/checkout/pay' element={<CheckoutPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/checkout/docs' element={<DocumentSigningPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/checkout/inspection' element={<CheckoutWithInspection />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/checkout/status' element={<CheckoutStatus />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/checkout/' element={<CheckoutPage />} />
                        
                        <Route ErrorBoundary={ErrorBoundary} path='/search/cars/' element={<CarSearchPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/search/mechanics/' element={<MechanicSearchPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/car-requests' element={<MyCarRequests />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/car-requests/:requestId' element={<CarRequestDetail />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/notifications' element={<NotificationsPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/support' element={<SupportPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/about' element={<AboutPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/features' element={<FeaturesPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/business' element={<BusinessPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/privacy-policy' element={<PrivacyPolicyPage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/terms-of-service' element={<TermsOfServicePage />} />
                    
                        <Route ErrorBoundary={ErrorBoundary} path='/home' element={<HomePage />} />
                        <Route ErrorBoundary={ErrorBoundary} path='/*' element={<Navigate to='/home' />} />
                      </Route>
                    )
                  }

                  {/* a business opening "View my public page" from its dashboard: the public page, in a preview frame */}
                  {isBusinessLogin && (
                    <Route ErrorBoundary={ErrorBoundary} element={<PublicPreview />}>
                      <Route ErrorBoundary={ErrorBoundary} path='/dealership/:dealerId' element={<DealerProfile />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/mechanics/:mechId' element={<MechanicDetailPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='/parts/stores/:storeId' element={<PartsStorePage />} />
      <Route ErrorBoundary={ErrorBoundary} path='/manufacturers/:slug' element={<ManufacturerPage />} />
                    </Route>
                  )}

                  {/* Wallet Routes */}
                  <Route ErrorBoundary={ErrorBoundary} element={
                    authUser?.user_type === 'dealer' ? <DealerDashboardLayout hideSidebar={true} hideFooter={true} />
                    : authUser?.user_type === 'mechanic' ? <MechanicDashboardLayout hideFooter={true} hideSidebar={true} />
                    : authUser?.user_type === 'parts_dealer' ? <PartsDealerDashboardLayout hideFooter={true} hideSidebar={true} />
                    : <Layout hideFooter={true} />
                  }>
                    {/* a business's wallet is its owner's: team members are sent back to their dashboard */}
                    {!walletAllowed && <Route ErrorBoundary={ErrorBoundary} path='/wallet/*' element={<RoleRedirect message='Only the business owner can open the wallet.' />} />}
                    {walletAllowed &&
                    <Route ErrorBoundary={ErrorBoundary} path={'/wallet'} element={<WalletLayout />}>
                      <Route ErrorBoundary={ErrorBoundary} path='home' element={<WalletHomePage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='transactions' element={<WalletTransactionsPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='savings' element={<ComingSoon />} />
                      <Route ErrorBoundary={ErrorBoundary} path='deposit' element={<WalletDepositPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='withdraw' element={<WalletWithdrawalPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='send' element={<WalletSendPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='settings' element={<WalletSettingsPage />} />
                      <Route ErrorBoundary={ErrorBoundary} path='' element={<Navigate to='home' />} />
                      <Route ErrorBoundary={ErrorBoundary} path='*' element={<Navigate to='home' />} />
                    </Route>
                    }
                    <Route ErrorBoundary={ErrorBoundary} path={'/chat'} element={<ChatLayout />}>
                      <Route ErrorBoundary={ErrorBoundary} path='/chat/:room' element={<ChatRoom />} />
                    </Route>
                  </Route>

                  {/* a team invitation makes a new login: this page asks whoever is signed in to log out first */}
                  <Route ErrorBoundary={ErrorBoundary} path='/team/join/:token' element={<JoinTeamView />} />
                </Fragment>
              ):(
                <Route element={<Layout />}>
                  <Route ErrorBoundary={ErrorBoundary} path='/login' element={<LoginView />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/signup' element={<SignupView />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/signup/business' element={<BusinessSignupView />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/reset-password/:uid/:token' element={<ResetPasswordView />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/team/join/:token' element={<JoinTeamView />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/privacy-policy' element={<PrivacyPolicyPage />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/terms-of-service' element={<TermsOfServicePage />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/about' element={<AboutPage />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/features' element={<FeaturesPage />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/business' element={<BusinessPage />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/support' element={<SupportPage />} />
                  {/* spare parts can be browsed without an account; buying sends you to log in */}
                  {publicPartsRoutes()}
                  <Route ErrorBoundary={ErrorBoundary} path='/parts/cart' element={<LoginRedirect />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/parts/checkout/*' element={<LoginRedirect />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/parts/orders/*' element={<LoginRedirect />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/parts/:partId' element={<PartDetail />} />
                  {publicTransportRoutes()}
                  {/* sponsored brand pages are public, like spare parts: buying a car still asks you to log in */}
                  <Route ErrorBoundary={ErrorBoundary} path='/brands/:slug' element={<BrandPage />} />
                  <Route ErrorBoundary={ErrorBoundary} path='/' element={<LandingPage />} />
                  {/* deep links need an account: send them to login and come back afterwards */}
                  <Route ErrorBoundary={ErrorBoundary} path='/*' element={<LoginRedirect />} />
                </Route>      
              )              
            }
          </Routes>
           </Suspense>
          </WalletPinProvider>
          <InstalledPushPrompt />
        </GlobalStore.Provider>
      </Router>
    </ErrorBoundary>                
    </ChakraProvider>           
  );  
} 

/** Unknown/protected path while logged out → /login?next=<path> (landing for junk paths). */
function LoginRedirect(){
  const path = window.location.pathname + window.location.search
  const appPaths = /^\/(home|buy|rent|mechanics|dealership|cart|checkout|search|notifications|wallet|chat|dashboard|orders|inventory|analytics|settings|bookings|services|parts|parts-store|team|transport)(\/|$)/
  if (!appPaths.test(window.location.pathname)) return <Navigate to='/' replace />
  return <Navigate to={`/login?next=${encodeURIComponent(path)}`} replace />
}

export default App;
