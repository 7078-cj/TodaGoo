import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useEffect, useRef, useState } from "react";

import Login from "./pages/Login";
import DashBoard from "./pages/DashBoard";

import PrivateRoutes from "./context/PrivateRoutes";
import { updateToken, getTokenExpiryMs } from "./utils/auth";
import ForgotPasswordPage from "./pages/ForgotPassword";
import TODARoutes from "./context/TODAroutes";
import Unauthorized from "./pages/Unauthorized";
import TodaDashboard from "./pages/TodaDashboard";
import Header from "./components/Header";
import SideBarComponent from "./components/SideBarComponent";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import {
    LayoutDashboard,
    MapPin,
    Map,
    ClipboardList,
    Users,
    User,
    FileWarning,
    Settings,
} from "lucide-react";
import TodaBoundaries from "./pages/TodaBoundaries";
import Footer from "./components/Footer";
import RegisteredToda from "./pages/RegisteredToda";
import TodaStation from "./pages/TodaStation";
import TodaGooDrivers from "./pages/TodaGooDrivers";
import Passengers from "./pages/Passengers";
import IncidentReports from "./pages/IncidentReports";
import BookingSettings from "./pages/BookingSettings";
import Archives from "./pages/Archives";

const TODA_MENU = [
    { label: "Dashboard", href: "/toda", icon: LayoutDashboard },
    { label: "Boundaries", href: "/toda/boundaries", icon: Map },
    { label: "RegisteredToda", href: "/toda/registered", icon: ClipboardList },
    { label: "Stations", href: "/toda/stations", icon: MapPin },
    { label: "TODAGoo Drivers", href: "/toda/todagoo_drivers", icon: Users },
    { label: "Passengers", href: "/toda/passengers", icon: User },
    { label: "Reports", href: "/toda/reports", icon: FileWarning },
    { label: "Settings", href: "/toda/settings", icon: Settings },
    { label: "Archives", href: "/toda/archives", icon: Settings },
];

const normalizePath = (path) => path.replace(/\/$/, "") || "/";

function AppContent() {
    const dispatch = useDispatch();
    const access = useSelector((state) => state.auth.access);
    const location = useLocation();
    const didInitRef = useRef(false);
    const timerRef = useRef(null);

    // tracks which sidebar page is currently active
    const [activePage, setActivePage] = useState(normalizePath(location.pathname));

    // keep it in sync when the URL changes (back/forward, typed URL, redirects)
    useEffect(() => {
        setActivePage(normalizePath(location.pathname));
    }, [location.pathname]);

    const REFRESH_BUFFER_MS = 60 * 1000;

    const scheduleRefresh = () => {
        clearTimeout(timerRef.current);

        const expiryMs = getTokenExpiryMs();
        const msUntilRefresh = expiryMs
            ? expiryMs - Date.now() - REFRESH_BUFFER_MS
            : 0;

        if (msUntilRefresh <= 0) {
            updateToken(dispatch);
        } else {
            timerRef.current = setTimeout(() => {
                updateToken(dispatch);
            }, msUntilRefresh);
        }
    };

    useEffect(() => {
        if (didInitRef.current) return;
        didInitRef.current = true;

        if (access) {
            scheduleRefresh();
        }

        return () => clearTimeout(timerRef.current);
    }, []);

    useEffect(() => {
        if (!didInitRef.current) return;
        if (access) {
            scheduleRefresh();
        }
    }, [access]);

    const hideLayoutRoutes = ["/login", "/register", "/forgot_password"];
    const showLayout = !hideLayoutRoutes.includes(location.pathname);

    const getMenuItems = () => {
        if (location.pathname.startsWith("/toda")) return TODA_MENU;
        return [];
    };

    if (!showLayout) {
        return (
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/forgot_password" element={<ForgotPasswordPage />} />
                <Route path="/unauthorized" element={<Unauthorized />} />
            </Routes>
        );
    }

    return (
        <div className="flex flex-col h-screen">

            {/* HEADER */}
            <Header />

            {/* BODY */}
            <div className="flex flex-1 overflow-hidden">

                <SidebarProvider>
                    <SideBarComponent
                        menuItems={getMenuItems()}
                        activePage={activePage}
                        onNavigate={setActivePage}
                        footer={<Footer />}
                    />

                    <SidebarInset>
                        <main className="h-full overflow-y-auto">
                            <Routes>
                                <Route
                                    path="/unauthorized"
                                    element={<Unauthorized />}
                                />

                                <Route element={<PrivateRoutes />}>
                                    <Route path="/" element={<DashBoard />} />

                                    <Route element={<TODARoutes />}>
                                        <Route
                                            path="/toda"
                                            element={<TodaDashboard />}
                                        />
                                        <Route
                                            path="/toda/boundaries"
                                            element={<TodaBoundaries />}
                                        />
                                        <Route
                                            path="/toda/registered"
                                            element={<RegisteredToda />}
                                        />
                                        <Route
                                            path="/toda/stations"
                                            element={<TodaStation />}
                                        />
                                        <Route
                                            path="/toda/todagoo_drivers"
                                            element={<TodaGooDrivers />}
                                        />
                                        <Route
                                            path="/toda/passengers"
                                            element={<Passengers />}
                                        />
                                        <Route
                                            path="/toda/reports"
                                            element={<IncidentReports />}
                                        />
                                        <Route
                                            path="/toda/settings"
                                            element={<BookingSettings />}
                                        />
                                        <Route
                                            path="/toda/archives"
                                            element={<Archives />}
                                        />
                                    </Route>
                                </Route>
                            </Routes>
                        </main>
                    </SidebarInset>
                </SidebarProvider>

            </div>
        </div>
    );
}

export default function App() {
    return (
        <Router>
            <AppContent />
        </Router>
    );
}