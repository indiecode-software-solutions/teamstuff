import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useNavigate,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import React, { useEffect, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { isMasterAdmin } from "../lib/master";
import {
  ImagePlus as UploadPhotoIcon,
  X as CloseIcon,
  FileCheck,
  FileText,
  AlertCircle,
  Clock,
  CheckCircle2,
  Upload,
  ExternalLink,
  User as UserIcon,
  MapPin,
  Phone,
  Landmark,
  Camera,
  Check,
  LogOut,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  RotateCw,
  RefreshCw,
  X,
} from "lucide-react";
import { getCompanyTrainingSections } from "../lib/induction";
import {
  getCompanyDocumentRequirements,
  uploadEmployeeDocumentServerFn,
  checkUserPendingDocuments,
  type CompanyDocumentRequirement,
} from "../lib/employee-documents";
import { Toaster } from "../components/ui/sonner";
import { TrialExpiredPaywall } from "../components/billing/TrialExpiredPaywall";
import {
  MAX_PROFILE_PHOTO_BYTES,
  sanitizeProfilePhoto,
  uploadProfilePhoto,
} from "../lib/profile-photo";
import {
  getActiveBrandColor,
  applyBrandThemeCss,
  BRAND_COLOR_EVENT,
  DEFAULT_BRAND_COLOR,
  applyBrowserWhiteLabel,
  generateLetterFaviconSvg,
  getTenantFromHost,
  extractTenantSlugFromHostStr,
  getCachedTenantBranding,
  fetchTenantBranding,
  fetchTenantBrandingServerFn,
  type TenantBranding,
} from "../lib/tenant-brand";
import {
  getCompanyBranding,
  getCachedCompanyBranding,
  subscribeCompanyBranding,
  type CompanyBranding,
} from "../lib/company";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import { cn } from "../lib/utils";
import { Loader2 } from "lucide-react";

// Routes that work without an authenticated session (login screens + the
// /interface screenshot reference page + /pricing page).
const PUBLIC_PATHS = ["/", "/pricing", "/login", "/master-login", "/master", "/interface", "/kanban"];
const isPublicPath = (path: string, _search?: unknown) => {
  // /kanban is always public — the kanban page itself handles auth internally:
  // unauthenticated users see a read-only board (if a valid shareToken exists) or
  // an empty board, both with a "Sign In" button in the header. This prevents the
  // root layout from ever racing to redirect guests to /login.
  return PUBLIC_PATHS.includes(path);
};


import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import {
  initializeMobileNotifications,
  triggerLocalNotification,
} from "../lib/mobile-notifications";
import { registerPushNotifications } from "../lib/push-registration";
import {
  buildMetaPixelHeadScript,
  getMetaPixelId,
  trackPageView,
} from "../lib/meta-pixel";

function NotFoundComponent() {
  return (
    <div >
      <div >
        <h1 >404</h1>
        <h2 >Page not found</h2>
        <p >
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div >
          <Link
            to="/"
            
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div >
      <div >
        <h1 >
          This page didn't load
        </h1>
        <p >
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div >
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            
          >
            Try again
          </button>
          <a
            href="/"
            
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

import { getBrandConfig } from "../lib/brand-config";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => {
    const neutralFavicon =
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="#18181B"/><text x="50%" y="54%" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="34" font-weight="600" fill="#FFFFFF" text-anchor="middle" dominant-baseline="middle">I</text></svg>'
      );
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: "indiecode HRMS" },
        {
          name: "description",
          content: "indiecode HRMS — Corporate Operations & Workforce Management Platform",
        },
        { property: "og:title", content: "indiecode HRMS" },
        {
          property: "og:description",
          content: "indiecode HRMS — Corporate Operations & Workforce Management Platform",
        },
        { property: "og:type", content: "website" },
      ],
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Poppins:wght@100;200;300;400;500;600&family=Inter:wght@300;400;500;600&display=swap",
        },
        {
          rel: "icon",
          href: neutralFavicon,
          type: "image/svg+xml",
        },
        { rel: "apple-touch-icon", href: neutralFavicon },
        { rel: "shortcut icon", href: neutralFavicon },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const instantBrandScript = `(function() {
  try {
    var brand = null;
    var host = window.location.hostname.toLowerCase();
    var parts = host.split('.');
    var isLocal = host.indexOf('localhost') !== -1 || host.indexOf('127.0.0.1') !== -1;
    var slug = null;

    var param = new URLSearchParams(window.location.search).get('tenant');
    if (param && param !== 'master' && param !== 'admin') {
      slug = param.toLowerCase();
    } else if (isLocal && parts.length >= 2 && parts[0] !== 'localhost') {
      slug = parts[0];
    } else if (!isLocal && parts.length >= 3 && parts[0] !== 'www' && parts[0] !== 'master' && parts[0] !== 'app') {
      slug = parts[0];
    }

    if (slug) {
      var raw = localStorage.getItem('tenant_brand_cache_' + slug);
      if (raw) brand = JSON.parse(raw);
    }
    if (!brand) {
      var coRaw = localStorage.getItem('company_branding');
      if (coRaw) brand = JSON.parse(coRaw);
    }

    var tenantName = brand ? (brand.shortName || brand.name || '').trim() : '';
    var isCustom = tenantName && tenantName.toLowerCase() !== 'indiecode' && tenantName.toLowerCase() !== 'indiecode hrms' && tenantName.toLowerCase() !== 'teamstuff';
    var displayBrandName = isCustom ? tenantName : '';

    if (displayBrandName) {
      document.title = displayBrandName + ' HRMS';
    } else {
      document.title = 'indiecode HRMS';
    }

    // Intercept document.title assignments so route hydration cannot revert custom tenant titles
    try {
      var proto = Document.prototype;
      var descriptor = Object.getOwnPropertyDescriptor(proto, 'title');
      if (descriptor && descriptor.set) {
        var originalSet = descriptor.set;
        var originalGet = descriptor.get;
        Object.defineProperty(document, 'title', {
          configurable: true,
          enumerable: true,
          get: function() {
            return originalGet.call(document);
          },
          set: function(val) {
            var newVal = val;
            if (typeof newVal === 'string') {
              if (displayBrandName) {
                newVal = newVal.replace(/indiecode\s*\|\s*/gi, displayBrandName + ' | ');
                newVal = newVal.replace(/Teamstuff\s*\|\s*/gi, displayBrandName + ' | ');
                newVal = newVal.replace(/Teamstuff/gi, displayBrandName);
              }
            }
            originalSet.call(document, newVal);
          }
        });
      }
    } catch(e) {}

    var bg = (brand && brand.brandColor) || '#18181B';
    if (brand && brand.brandColor) {
      document.documentElement.style.setProperty('--brand-primary', brand.brandColor);
      document.documentElement.style.setProperty('--brand-primary-lighter', brand.brandColor + '1A');
      document.documentElement.style.setProperty('--brand-primary-border', brand.brandColor + '40');
    }

    var fav = (brand && brand.faviconUrl) || (displayBrandName ? 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><rect width="64" height="64" rx="14" fill="' + bg + '"/><text x="50%" y="54%" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="34" font-weight="600" fill="#FFFFFF" text-anchor="middle" dominant-baseline="middle">' + displayBrandName.charAt(0).toUpperCase() + '</text></svg>') : null);
    if (fav) {
      var l = document.querySelector("link[rel~='icon']");
      if (l) {
        l.href = fav;
        if (fav.indexOf('data:image/svg') === 0) l.type = 'image/svg+xml';
      }
      var sL = document.querySelector("link[rel='shortcut icon']");
      if (sL) sL.href = fav;
      var aL = document.querySelector("link[rel='apple-touch-icon']");
      if (aL) aL.href = fav;
    }
  } catch(e) {}
})();`;

function RootShell({ children }: { children: ReactNode }) {
  const metaPixelId = getMetaPixelId();
  const metaPixelScript = metaPixelId ? buildMetaPixelHeadScript(metaPixelId) : "";

  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: instantBrandScript }} />
        {metaPixelScript && (
          <script dangerouslySetInnerHTML={{ __html: metaPixelScript }} />
        )}
        <script
          src="https://xrnawvpypkggpjervppb.supabase.co/functions/v1/website-pixel?script=1&pid=px_1c8e45584f3440a3"
          async
        />
      </head>
      <body>
        {metaPixelId && (
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              alt=""
              src={`https://www.facebook.com/tr?id=${encodeURIComponent(metaPixelId)}&ev=PageView&noscript=1`}
            />
          </noscript>
        )}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const navigate = useNavigate();
  const location = useLocation();
  const isPublicView = isPublicPath(location.pathname, location.search);

  // Track Meta Pixel PageView on client-side SPA route transitions
  // (Initial load PageView is fired by the base Meta Pixel script in <head>)
  const prevPathnameRef = React.useRef<string>(location.pathname);
  React.useEffect(() => {
    if (prevPathnameRef.current !== location.pathname) {
      prevPathnameRef.current = location.pathname;
      trackPageView();
    }
  }, [location.pathname]);

  const [brandColor, setBrandColor] = React.useState<string>(() => getActiveBrandColor());
  const [branding, setBranding] = React.useState<TenantBranding | CompanyBranding | null>(() => {
    if (typeof window === "undefined") return null;
    const tenantSlug = getTenantFromHost();
    return tenantSlug ? getCachedTenantBranding(tenantSlug) : getCachedCompanyBranding();
  });

  React.useEffect(() => {
    applyBrandThemeCss(brandColor);

    const handleColorChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ brandColor: string }>;
      if (customEvent.detail?.brandColor) {
        setBrandColor(customEvent.detail.brandColor);
      }
    };
    window.addEventListener(BRAND_COLOR_EVENT, handleColorChange);
    return () => window.removeEventListener(BRAND_COLOR_EVENT, handleColorChange);
  }, []);

  

  // Stable ref for navigate so the auth useEffect dependency array never changes
  const navigateRef = React.useRef(navigate);
  React.useEffect(() => { navigateRef.current = navigate; });

  // Snapshot whether this page load is a public share link — evaluated once at
  // mount so it can never race against TanStack Router updating window.location.
  // Guard with typeof window check: during SSR window is undefined.
  const isPublicViewRef = React.useRef(
    typeof window !== "undefined"
      ? isPublicPath(window.location.pathname, window.location.search)
      : false
  );

  // Onboarding blocker states
  const [sessionUser, setSessionUser] = React.useState<any>(null);
  const [isSubscriptionLocked, setIsSubscriptionLocked] = React.useState(false);
  const [lockedCompanyData, setLockedCompanyData] = React.useState<any | null>(null);
  const [activeSeatsCount, setActiveSeatsCount] = React.useState<number>(1);
  const [profileStatus, setProfileStatus] = React.useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return sessionStorage.getItem("cached_onboarding_status");
  });
  const [checkingStatus, setCheckingStatus] = React.useState(() => {
    if (typeof window === "undefined") return true;
    if (isPublicPath(window.location.pathname, window.location.search)) return false;
    return sessionStorage.getItem("cached_onboarding_status") !== "Completed";
  });
  const [onboardStep, setOnboardStep] = React.useState(1);
  const [showInduction, setShowInduction] = React.useState(false);
  const [inductionSlide, setInductionSlide] = React.useState(0);
  const [companyInductionSections, setCompanyInductionSections] = React.useState<any[]>([]);
  const [inductionCompanyName, setInductionCompanyName] = React.useState<string>("Company");

  // Form Fields
  const [phoneDigits, setPhoneDigits] = React.useState<string[]>(Array(10).fill(""));
  const [gender, setGender] = React.useState("Male");
  const [dobDay, setDobDay] = React.useState("01");
  const [dobMonth, setDobMonth] = React.useState("01");
  const [dobYear, setDobYear] = React.useState("2000");
  const [addr1, setAddr1] = React.useState("");
  const [addr2, setAddr2] = React.useState("");
  const [city, setCity] = React.useState("");
  const [state, setState] = React.useState("");
  const [postal, setPostal] = React.useState("");
  const [country, setCountry] = React.useState("India");
  const [emergencyName, setEmergencyName] = React.useState("");
  const [emergencyPhoneDigits, setEmergencyPhoneDigits] = React.useState<string[]>(
    Array(10).fill(""),
  );
  const [emergencyRelation, setEmergencyRelation] = React.useState("Spouse");
  const [bank, setBank] = React.useState("");
  const [account, setAccount] = React.useState("");
  const [pan, setPan] = React.useState("");
  const [uploadedPhotoBase64, setUploadedPhotoBase64] = React.useState<string | null>(null);
  const [onboardBio, setOnboardBio] = React.useState("");
  const onboardingPhotoInputRef = React.useRef<HTMLInputElement | null>(null);
  const [postalLoading, setPostalLoading] = React.useState(false);

  // Photo adjustment state (zoom + reposition)
  const ONBOARD_ADJUST_BOX = 280;
  const [pendingOnboardPhoto, setPendingOnboardPhoto] = React.useState<{
    src: string;
    zoom: number;
    x: number;
    y: number;
    rotation: number;
  } | null>(null);
  const [onboardImgDims, setOnboardImgDims] = React.useState<{ w: number; h: number } | null>(null);
  const onboardDragRef = React.useRef<{ px: number; py: number; bx: number; by: number } | null>(null);

  // Onboarding KYC Documents state
  const [onboardDocRequirements, setOnboardDocRequirements] = React.useState<CompanyDocumentRequirement[]>([]);
  const [onboardDocFiles, setOnboardDocFiles] = React.useState<
    Record<
      string,
      Array<{
        fileName: string;
        sizeBytes: number;
        base64Data: string;
        mimeType: string;
      }>
    >
  >({});
  const [onboardDocUploadingId, setOnboardDocUploadingId] = React.useState<string | null>(null);
  const [onboardDocsLoading, setOnboardDocsLoading] = React.useState<boolean>(false);

  // Login Notification Popup for Pending KYC Docs
  const [pendingDocAlert, setPendingDocAlert] = React.useState<{
    open: boolean;
    totalPending: number;
    missingMandatoryCount: number;
    rejectedCount: number;
    items: Array<{
      name: string;
      isMandatory: boolean;
      status: "missing" | "pending" | "rejected" | "verified";
      rejectionReason?: string | null;
    }>;
  }>({ open: false, totalPending: 0, missingMandatoryCount: 0, rejectedCount: 0, items: [] });

  // Login Notification Popup for Skipped / Incomplete Profile Photo & Bio
  const [pendingProfileAlert, setPendingProfileAlert] = React.useState<{
    open: boolean;
    missingPhoto: boolean;
    missingBio: boolean;
  }>({ open: false, missingPhoto: false, missingBio: false });

  // Derived combined properties
  const phone = phoneDigits.join("");
  const emergencyPhone = emergencyPhoneDigits.join("");
  const dob = `${dobYear}-${dobMonth}-${dobDay}`;

  // Auto-dismiss pending document reminder after 9s countdown
  React.useEffect(() => {
    if (!pendingDocAlert.open) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem("doc_submission_reminder_dismissed", "true");
      setPendingDocAlert((prev) => ({ ...prev, open: false }));
    }, 9000);
    return () => clearTimeout(timer);
  }, [pendingDocAlert.open]);

  // Auto-dismiss pending profile & bio reminder after 9s countdown
  React.useEffect(() => {
    if (!pendingProfileAlert.open) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem("profile_completion_reminder_dismissed", "true");
      setPendingProfileAlert((prev) => ({ ...prev, open: false }));
    }, 9000);
    return () => clearTimeout(timer);
  }, [pendingProfileAlert.open]);

  const handlePostalCodeChange = async (postalVal: string, currentCountry: string) => {
    setPostal(postalVal);
    const cleanVal = postalVal.trim();

    if (currentCountry.toLowerCase() === "india" && cleanVal.length === 6) {
      setPostalLoading(true);
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${cleanVal}`);
        const data = await res.json();
        if (data && data[0] && data[0].Status === "Success") {
          const postOffice = data[0].PostOffice[0];
          if (postOffice) {
            setCity(postOffice.District || "");
            setState(postOffice.State || "");
          }
        }
      } catch (err) {
        console.error("Postal API error:", err);
      } finally {
        setPostalLoading(false);
      }
    } else if (
      currentCountry.toLowerCase() === "united states" ||
      currentCountry.toLowerCase() === "us"
    ) {
      if (cleanVal.length === 5) {
        setPostalLoading(true);
        try {
          const res = await fetch(`https://api.zippopotam.us/us/${cleanVal}`);
          if (res.ok) {
            const data = await res.json();
            if (data && data.places && data.places[0]) {
              setCity(data.places[0]["place name"] || "");
              setState(data.places[0]["state"] || "");
            }
          }
        } catch (err) {
          console.error("US Zip API error:", err);
        } finally {
          setPostalLoading(false);
        }
      }
    }
  };

  const checkCompanyStatus = async (uid: string) => {
    try {
      const { success: isMaster } = await isMasterAdmin({ data: { userId: uid } });
      if (isMaster) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, email, role, permissions, company_id")
        .eq("id", uid)
        .maybeSingle();
      if (!profile?.company_id) return;
      setSessionUser(profile);

      const { data: company } = await supabase
        .from("companies")
        .select(
          "id, name, status, subscription_status, trial_starts_at, trial_ends_at, is_billing_exempt, price_per_seat_inr, base_price_inr, seat_limit, owner_email, owner_phone, current_period_start, current_period_end, razorpay_subscription_id",
        )
        .eq("id", profile.company_id)
        .maybeSingle();

      if (company && company.status !== "active") {
        sessionStorage.setItem(
          "login_banner",
          "Your company has been suspended. Contact your platform administrator.",
        );
        await supabase.auth.signOut();
        return;
      }

      if (company) {
        setLockedCompanyData(company);
        const { count } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("company_id", company.id)
          .or("is_active.is.null,is_active.eq.true");

        setActiveSeatsCount(count || 1);

        // Check if subscription or trial is locked
        const isLocked = (() => {
          if (company.is_billing_exempt) return false;
          const status = String(company.subscription_status || "").toLowerCase();
          if (["expired", "past_due", "cancelled"].includes(status)) return true;
          if (status === "trialing") {
            if (!company.trial_ends_at) return false;
            return new Date(company.trial_ends_at).getTime() <= Date.now();
          }
          if (status === "active" && company.current_period_end) {
            const endMs = new Date(company.current_period_end).getTime();
            const GRACE_MS = 3 * 24 * 60 * 60 * 1000;
            if (endMs + GRACE_MS <= Date.now()) return true;
          }
          return false;
        })();

        setIsSubscriptionLocked(isLocked);
      }
    } catch (err) {
      console.error("Company status check failed:", err);
    }
  };

  const checkOnboardingStatus = async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("onboarding_status, company_id, profile_photo, notes")
        .eq("id", uid)
        .single();
      if (!error && data) {
        setProfileStatus(data.onboarding_status);
        try {
          sessionStorage.setItem("cached_onboarding_status", data.onboarding_status);
        } catch (e) {}
        if (data.company_id) {
          if (data.onboarding_status === "Pending") {
            setOnboardDocsLoading(true);
            try {
              const reqs = await getCompanyDocumentRequirements(data.company_id);
              setOnboardDocRequirements(reqs || []);
            } catch (docErr) {
              console.error("Failed to load document requirements:", docErr);
            } finally {
              setOnboardDocsLoading(false);
            }
          } else if (data.onboarding_status === "Completed") {
            // Check if user has pending mandatory documents
            const isDismissed = sessionStorage.getItem("doc_submission_reminder_dismissed") === "true";
            if (!isDismissed) {
              const pendingInfo = await checkUserPendingDocuments(data.company_id, uid);
              if (pendingInfo.hasPending) {
                setPendingDocAlert({
                  open: true,
                  totalPending: pendingInfo.totalPending,
                  missingMandatoryCount: pendingInfo.missingMandatoryCount,
                  rejectedCount: pendingInfo.rejectedCount,
                  items: pendingInfo.items,
                });
              }
            }

            // Check if user skipped or still hasn't completed Profile Photo or Bio
            const isProfileDismissed =
              sessionStorage.getItem("profile_completion_reminder_dismissed") === "true";
            const hasPhoto = Boolean(sanitizeProfilePhoto((data as any).profile_photo));
            const hasBio = Boolean(String((data as any).notes || "").trim());
            if (!isProfileDismissed && (!hasPhoto || !hasBio)) {
              setPendingProfileAlert({
                open: true,
                missingPhoto: !hasPhoto,
                missingBio: !hasBio,
              });
            } else if (hasPhoto && hasBio) {
              setPendingProfileAlert({ open: false, missingPhoto: false, missingBio: false });
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingStatus(false);
    }
  };

  const profileStatusRef = React.useRef(profileStatus);
  React.useEffect(() => {
    profileStatusRef.current = profileStatus;
  }, [profileStatus]);

  useEffect(() => {
    // Dynamic runtime title & favicon update based on tenant subdomain or company
    const tenantSlug = getTenantFromHost();
    let initialBrand: any = tenantSlug ? getCachedTenantBranding(tenantSlug) : null;
    if (!initialBrand) {
      initialBrand = getCachedCompanyBranding();
    }
    if (initialBrand) {
      setBranding(initialBrand);
    }
    applyBrowserWhiteLabel(initialBrand);

    if (tenantSlug) {
      fetchTenantBranding(tenantSlug).then((tb) => {
        if (tb) {
          setBranding(tb);
          applyBrowserWhiteLabel(tb);
          applyBrandThemeCss(tb.brandColor);
        }
      });
    } else {
      getCompanyBranding().then((cb) => {
        if (cb) {
          setBranding(cb);
          applyBrowserWhiteLabel(cb);
          if (cb.brandColor) applyBrandThemeCss(cb.brandColor);
        }
      });
    }

    const unsubscribeBranding = subscribeCompanyBranding(() => {
      const cb = getCachedCompanyBranding();
      if (cb) {
        setBranding(cb);
        applyBrowserWhiteLabel(cb);
        if (cb.brandColor) applyBrandThemeCss(cb.brandColor);
      }
    });

    // If offline, bypass auth status check to avoid loader hanging on network timeouts
    if (typeof window !== "undefined" && !navigator.onLine) {
      setCheckingStatus(false);
    }

    // Check initial session — use the snapshotted isPublicView flag so this
    // never races against TanStack Router mutating window.location.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isPublicViewRef.current) {
        if (!session) setCheckingStatus(false);
        return;
      }

      const currentPath = window.location.pathname;
      if (!session) {
        navigateRef.current({ to: "/login" });
      } else {
        setSessionUser(session.user);
        checkOnboardingStatus(session.user.id);
        checkCompanyStatus(session.user.id);
        if (currentPath === "/login" || currentPath === "/") {
          navigateRef.current({ to: "/dashboard" });
        }
      }
    });

    // Listen to auth state changes. This subscription is registered once at mount
    // (empty dep array via stable refs) to avoid repeated re-registration which
    // would trigger extra INITIAL_SESSION events and cause spurious /login redirects.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        setSessionUser(session.user);
        if (profileStatusRef.current === null) {
          setCheckingStatus(true);
        }
        checkOnboardingStatus(session.user.id);
        checkCompanyStatus(session.user.id);
        const currentPath = window.location.pathname;
        if (currentPath === "/login" || currentPath === "/") {
          navigateRef.current({ to: "/dashboard" });
        }
        return;
      }

      if (!session) {
        setSessionUser(null);
        setProfileStatus(null);
        setPendingDocAlert({ open: false, totalPending: 0, missingMandatoryCount: 0, rejectedCount: 0, items: [] });
        setPendingProfileAlert({ open: false, missingPhoto: false, missingBio: false });
        try {
          sessionStorage.removeItem("cached_onboarding_status");
          sessionStorage.removeItem("doc_submission_reminder_dismissed");
          sessionStorage.removeItem("profile_completion_reminder_dismissed");
        } catch (e) {}
        setCheckingStatus(false);
        const currentPath = window.location.pathname;
        if (!isPublicPath(currentPath, window.location.search)) {
          navigateRef.current({ to: "/login" });
        }
        return;
      }

      // TOKEN_REFRESHED / USER_UPDATED / INITIAL_SESSION with session: maintain session
      setSessionUser(session.user);
      if (profileStatusRef.current === null) {
        checkOnboardingStatus(session.user.id);
      }
    });

    return () => {
      subscription.unsubscribe();
      unsubscribeBranding();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty — navigate and isPublicView are accessed via stable refs

  // Whenever the user transitions to an authenticated route, ensure onboarding status is verified
  useEffect(() => {
    if (!isPublicView) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (!session) {
          navigateRef.current({ to: "/login" });
        } else {
          setSessionUser(session.user);
          if (profileStatusRef.current === null) {
            setCheckingStatus(true);
            checkOnboardingStatus(session.user.id);
            checkCompanyStatus(session.user.id);
          }
        }
      });
    }
  }, [location.pathname, isPublicView]);

  // Mobile local notifications & realtime task assignment notifications setup
  useEffect(() => {
    if (!sessionUser?.id) return;

    // Initialize mobile local notifications permission and click handler
    initializeMobileNotifications();

    // Register FCM push notifications
    registerPushNotifications(sessionUser.id);

    const handleNotificationClick = (e: Event) => {
      const customEvent = e as CustomEvent<{ link: string }>;
      const link = customEvent.detail?.link;
      if (link) {
        navigate({ to: link });
      }
    };
    window.addEventListener("mobile-notification-click", handleNotificationClick);

    // Subscribe to supabase database notifications for real-time task assignments
    const channel = supabase
      .channel(
        `mobile-notifications-${sessionUser.id}-${Math.random().toString(36).substring(2, 9)}`,
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${sessionUser.id}`,
        },
        async (payload: any) => {
          const newNotif = payload.new;
          if (newNotif && newNotif.type === "task_assigned") {
            await triggerLocalNotification(
              newNotif.title || "New Task Assigned",
              newNotif.description || "You have been assigned a new task.",
              newNotif.link || "/tasks",
            );
          }
        },
      )
      .subscribe();

    return () => {
      window.removeEventListener("mobile-notification-click", handleNotificationClick);
      supabase.removeChannel(channel);
    };
  }, [sessionUser, navigate]);

  const clampOnboardOffset = (x: number, y: number, zoom: number, rotation: number = 0) => {
    if (!onboardImgDims) return { x, y };
    const rot = ((rotation % 360) + 360) % 360;
    const isSwapped = rot === 90 || rot === 270;
    const effW = isSwapped ? onboardImgDims.h : onboardImgDims.w;
    const effH = isSwapped ? onboardImgDims.w : onboardImgDims.h;
    const fitScale = Math.min(ONBOARD_ADJUST_BOX / effW, ONBOARD_ADJUST_BOX / effH);
    const scale = fitScale * zoom;
    const currentW = effW * scale;
    const currentH = effH * scale;
    const maxX = Math.max(0, (currentW - ONBOARD_ADJUST_BOX) / 2) + 40;
    const maxY = Math.max(0, (currentH - ONBOARD_ADJUST_BOX) / 2) + 40;
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const handleOnboardingPhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }
    if (file.size > MAX_PROFILE_PHOTO_BYTES) {
      alert("Image must be smaller than 5 MB.");
      return;
    }
    const dataUrl = await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    if (dataUrl) {
      const img = new Image();
      img.onload = () => {
        setOnboardImgDims({ w: img.naturalWidth || 500, h: img.naturalHeight || 500 });
        setPendingOnboardPhoto({
          src: dataUrl,
          zoom: 1,
          x: 0,
          y: 0,
          rotation: 0,
        });
      };
      img.onerror = () => {
        setOnboardImgDims({ w: 500, h: 500 });
        setPendingOnboardPhoto({
          src: dataUrl,
          zoom: 1,
          x: 0,
          y: 0,
          rotation: 0,
        });
      };
      img.src = dataUrl;
    }
  };

  const applyOnboardAdjustedPhoto = async () => {
    if (!pendingOnboardPhoto || !onboardImgDims) return;
    try {
      // Render the visible square crop to a 512×512 JPEG with 1:1 preview parity
      const base64Data = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = 512;
          canvas.height = 512;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas is not supported in this browser."));

          const rot = ((pendingOnboardPhoto.rotation % 360) + 360) % 360;
          const isSwapped = rot === 90 || rot === 270;
          const effW = isSwapped ? onboardImgDims.h : onboardImgDims.w;
          const effH = isSwapped ? onboardImgDims.w : onboardImgDims.h;
          const fitScale = Math.min(ONBOARD_ADJUST_BOX / effW, ONBOARD_ADJUST_BOX / effH);
          const ratio = 512 / ONBOARD_ADJUST_BOX;

          // Fill clean matte background
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, 512, 512);

          ctx.save();
          // Move to center of canvas + user drag offset scaled by ratio
          ctx.translate(256 + pendingOnboardPhoto.x * ratio, 256 + pendingOnboardPhoto.y * ratio);
          if (rot !== 0) {
            ctx.rotate((rot * Math.PI) / 180);
          }
          ctx.scale(pendingOnboardPhoto.zoom, pendingOnboardPhoto.zoom);

          // Draw image centered at (0, 0)
          const drawW = onboardImgDims.w * fitScale * ratio;
          const drawH = onboardImgDims.h * fitScale * ratio;
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();

          resolve(canvas.toDataURL("image/jpeg", 0.92));
        };
        img.onerror = () => reject(new Error("Could not process the selected image."));
        img.src = pendingOnboardPhoto.src;
      });

      setUploadedPhotoBase64(base64Data);
      setPendingOnboardPhoto(null);
    } catch (err: any) {
      alert("Failed to process photo: " + (err.message || String(err)));
    }
  };

  const handleOnboardingSubmit = async (options?: { skipPhotoAndBio?: boolean }) => {
    if (!sessionUser) return;
    const skipPhotoAndBio = Boolean(options?.skipPhotoAndBio);
    setCheckingStatus(true);
    try {
      let finalPhotoUrl: string | null = null;
      if (!skipPhotoAndBio && uploadedPhotoBase64) {
        // Upload the user's own photo before persisting the profile
        const { data: profRow } = await supabase
          .from("profiles")
          .select("company_id")
          .eq("id", sessionUser.id)
          .single();
        const uploadRes = await uploadProfilePhoto({
          data: {
            base64Data: uploadedPhotoBase64,
            companyId: profRow?.company_id || "unknown-company",
            userId: sessionUser.id,
          },
        });
        if (!uploadRes.success) {
          alert("Failed to upload profile photo: " + (uploadRes.error || "Unknown error"));
          return;
        }
        finalPhotoUrl = uploadRes.secure_url;
      }

      // Upload staged KYC documents to R2
      try {
        const { data: profRow } = await supabase
          .from("profiles")
          .select("company_id")
          .eq("id", sessionUser.id)
          .single();
        const docEntries = Object.entries(onboardDocFiles);
        for (const [reqId, filesList] of docEntries) {
          if (Array.isArray(filesList) && filesList.length > 0) {
            await uploadEmployeeDocumentServerFn({
              data: {
                companyId: profRow?.company_id || "unknown-company",
                userId: sessionUser.id,
                requirementId: reqId,
                files: filesList,
              },
            }).catch((e) => console.warn("Onboarding doc upload warning:", e));
          }
        }
      } catch (docErr) {
        console.warn("KYC doc upload error during onboarding:", docErr);
      }

      const finalBio = skipPhotoAndBio ? null : onboardBio.trim() || null;

      const { error } = await supabase
        .from("profiles")
        .update({
          phone: phone,
          gender: gender,
          date_of_birth: dob,
          address_line1: addr1,
          address_line2: addr2 || null,
          city: city,
          state: state,
          postal_code: postal,
          country: country,
          emergency_contact_name: emergencyName,
          emergency_contact_phone: emergencyPhone,
          bank_name: bank,
          account_no: account,
          pan: pan,
          profile_photo: finalPhotoUrl,
          notes: finalBio,
          onboarding_status: "Completed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", sessionUser.id);

      if (error) {
        alert("Failed to submit onboarding: " + error.message);
      } else {
        setProfileStatus("Completed");
        setShowInduction(false);

        let hasInduction = false;
        try {
          const { data: prof } = await supabase
            .from("profiles")
            .select("company_id")
            .eq("id", sessionUser.id)
            .maybeSingle();
          if (prof?.company_id) {
            const sections = await getCompanyTrainingSections(prof.company_id);
            hasInduction = Boolean(sections && sections.length > 0);
          }
        } catch (e) {
          console.warn("Failed to check induction sections:", e);
        }

        if (hasInduction) {
          navigate({ to: "/resources/induction" });
        } else {
          navigate({ to: "/dashboard" });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingStatus(false);
    }
  };

  const renderOnboardingWizard = () => {
    const onboardingSteps = [
      { num: "01", label: "Personal Profile", step: 1, icon: UserIcon },
      { num: "02", label: "Address Details", step: 2, icon: MapPin },
      { num: "03", label: "Emergency Contact", step: 3, icon: Phone },
      { num: "04", label: "Financial Information", step: 4, icon: Landmark },
      { num: "05", label: "KYC Documents", step: 5, icon: FileText },
      { num: "06", label: "Profile Photo & Bio", step: 6, icon: Camera },
    ];

    const currentStepConfig = onboardingSteps.find((s) => s.step === onboardStep) || onboardingSteps[0];

    return (
      <div className="onboard-shell">
        {/* Left Sidebar */}
        <aside className="onboard-sidebar">
          <div>
            <div className="onboard-sidebar-brand">
              {branding?.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={`${branding.shortName || branding.name || "Company"} logo`}
                  className="onboard-sidebar-logo"
                />
              ) : null}
              <div>
                <h2 className="onboard-sidebar-title">
                  {branding?.shortName || branding?.name || "indiecode"}
                </h2>
                <p className="onboard-sidebar-tag">Employee Onboarding</p>
              </div>
            </div>

            <div className="onboard-nav-steps">
              {onboardingSteps.map((s) => {
                const IconComponent = s.icon;
                const isCompleted = onboardStep > s.step;
                const isActive = onboardStep === s.step;
                return (
                  <div
                    key={s.step}
                    className={cn(
                      "onboard-nav-item",
                      isActive && "active",
                      isCompleted && "completed",
                    )}
                  >
                    <div className="onboard-nav-item-left">
                      <span className="onboard-nav-icon">
                        <IconComponent size={14} />
                      </span>
                      <span className="onboard-nav-label">{s.label}</span>
                    </div>
                    {isCompleted ? (
                      <Check size={13} className="onboard-nav-check" />
                    ) : (
                      <span className="onboard-nav-num">{s.num}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="onboard-sidebar-footer">
            <div className="onboard-user-badge">
              <div className="onboard-user-avatar">
                {(sessionUser?.email?.[0] || "E").toUpperCase()}
              </div>
              <div className="onboard-user-details">
                <p className="onboard-user-email" title={sessionUser?.email || "Employee"}>
                  {sessionUser?.email || "Employee"}
                </p>
                <p className="onboard-user-role">New Hire</p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                setCheckingStatus(true);
                await supabase.auth.signOut();
                setProfileStatus(null);
                setSessionUser(null);
                setCheckingStatus(false);
                navigate({ to: "/login" });
              }}
              title="Sign Out"
              className="onboard-signout-btn"
            >
              <LogOut size={14} />
            </button>
          </div>
        </aside>

        {/* Right Main Viewport */}
        <main className="onboard-main">
          {/* Top Breadcrumb & Progress Bar */}
          <header className="onboard-top-bar">
            <div className="onboard-top-breadcrumbs">
              <span className="onboard-crumb-root">
                {branding?.shortName || branding?.name || "Onboarding"}
              </span>
              <span className="onboard-crumb-sep">/</span>
              <span className="onboard-crumb-current">{currentStepConfig.label}</span>
            </div>
            <div className="onboard-top-progress">
              <span className="onboard-progress-text">
                Step {onboardStep} of 6 &middot; {Math.round((onboardStep / 6) * 100)}%
              </span>
              <div className="onboard-progress-track">
                <div
                  className="onboard-progress-fill"
                  style={{ width: `${(onboardStep / 6) * 100}%` }}
                />
              </div>
            </div>
          </header>

          <div className="onboard-body">
            <div className="onboard-content-wrap">
              <div className="onboard-section-header">
                <p className="onboard-section-step">Step {onboardStep} of 6</p>
                <h1 className="onboard-section-title">{currentStepConfig.label}</h1>
                <p className="onboard-section-desc">
                  {onboardStep === 1
                    ? "Enter your primary contact number, birth date, and gender."
                    : onboardStep === 2
                    ? "Provide your current residential address for official company records."
                    : onboardStep === 3
                    ? "Provide an emergency contact person and their phone number."
                    : onboardStep === 4
                    ? "Add your salary account details for direct deposit and tax filing."
                    : onboardStep === 5
                    ? "Upload required verification documents for compliance."
                    : "Upload a profile photo and short bio, or skip and complete them later."}
                </p>
              </div>
            {onboardStep === 1 && (
              <>
                {/* Contact Number */}
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Contact Number *</span>
                  </label>
                  <div className="onboard-phone-input-wrap">
                    <span className="onboard-phone-prefix">+91</span>
                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      value={phoneDigits.join("")}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, "").slice(0, 10).split("");
                        const arr = Array(10).fill("");
                        digits.forEach((d, i) => { arr[i] = d; });
                        setPhoneDigits(arr);
                      }}
                      className="onboard-phone-native-input"
                    />
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Date of Birth *</span>
                  </label>
                  <div className="onboard-row-3">
                    <select
                      value={dobDay}
                      onChange={(e) => setDobDay(e.target.value)}
                      className="onboard-select"
                    >
                      {Array.from({ length: 31 }).map((_, i) => {
                        const d = String(i + 1).padStart(2, "0");
                        return (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        );
                      })}
                    </select>

                    <select
                      value={dobMonth}
                      onChange={(e) => setDobMonth(e.target.value)}
                      className="onboard-select"
                    >
                      {[
                        { val: "01", label: "January" },
                        { val: "02", label: "February" },
                        { val: "03", label: "March" },
                        { val: "04", label: "April" },
                        { val: "05", label: "May" },
                        { val: "06", label: "June" },
                        { val: "07", label: "July" },
                        { val: "08", label: "August" },
                        { val: "09", label: "September" },
                        { val: "10", label: "October" },
                        { val: "11", label: "November" },
                        { val: "12", label: "December" },
                      ].map((m) => (
                        <option key={m.val} value={m.val}>
                          {m.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={dobYear}
                      onChange={(e) => setDobYear(e.target.value)}
                      className="onboard-select"
                    >
                      {Array.from({ length: 80 }).map((_, i) => {
                        const y = String(new Date().getFullYear() - 18 - i);
                        return (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Gender */}
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Gender *</span>
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="onboard-select"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </>
            )}

            {onboardStep === 2 && (
              <>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Street Address *</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Flat / Building, Street"
                    value={addr1}
                    onChange={(e) => setAddr1(e.target.value)}
                    className="onboard-input"
                  />
                </div>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Address Line 2 (Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Apartment, suite, landmark"
                    value={addr2}
                    onChange={(e) => setAddr2(e.target.value)}
                    className="onboard-input"
                  />
                </div>
                <div className="onboard-row-2">
                  <div className="onboard-form-group">
                    <label className="onboard-label">
                      <span>Postal / PIN Code *</span>
                    </label>
                    <input
                      type="text"
                      placeholder="PIN Code"
                      value={postal}
                      onChange={(e) => handlePostalCodeChange(e.target.value, country)}
                      className="onboard-input"
                    />
                  </div>
                  <div className="onboard-form-group">
                    <label className="onboard-label">
                      <span>City *</span>
                    </label>
                    <input
                      type="text"
                      placeholder="City"
                      value={postalLoading ? "Loading..." : city}
                      onChange={(e) => setCity(e.target.value)}
                      className="onboard-input"
                    />
                  </div>
                </div>
                <div className="onboard-row-2">
                  <div className="onboard-form-group">
                    <label className="onboard-label">
                      <span>State *</span>
                    </label>
                    <input
                      type="text"
                      placeholder="State"
                      value={postalLoading ? "Loading..." : state}
                      onChange={(e) => setState(e.target.value)}
                      className="onboard-input"
                    />
                  </div>
                  <div className="onboard-form-group">
                    <label className="onboard-label">
                      <span>Country *</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Country"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        handlePostalCodeChange(postal, e.target.value);
                      }}
                      className="onboard-input"
                    />
                  </div>
                </div>
              </>
            )}

            {onboardStep === 3 && (
              <>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Contact Person Name *</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    className="onboard-input"
                  />
                </div>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Contact Person Phone *</span>
                  </label>
                  <div className="onboard-phone-input-wrap">
                    <span className="onboard-phone-prefix">+91</span>
                    <input
                      type="tel"
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      value={emergencyPhoneDigits.join("")}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, "").slice(0, 10).split("");
                        const arr = Array(10).fill("");
                        digits.forEach((d, i) => { arr[i] = d; });
                        setEmergencyPhoneDigits(arr);
                      }}
                      className="onboard-phone-native-input"
                    />
                  </div>
                </div>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Relationship *</span>
                  </label>
                  <select
                    value={emergencyRelation}
                    onChange={(e) => setEmergencyRelation(e.target.value)}
                    className="onboard-select"
                  >
                    <option value="Spouse">Spouse</option>
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Child">Child</option>
                    <option value="Friend">Friend</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </>
            )}

            {onboardStep === 4 && (
              <>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Bank Name</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC Bank, ICICI, SBI"
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    className="onboard-input"
                  />
                </div>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>Account Number</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Account number or IBAN"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                    className="onboard-input"
                  />
                </div>
                <div className="onboard-form-group">
                  <label className="onboard-label">
                    <span>PAN / Tax ID</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Tax identification code"
                    value={pan}
                    onChange={(e) => setPan(e.target.value)}
                    className="onboard-input"
                  />
                </div>
              </>
            )}

            {onboardStep === 5 && (
              <>
                {onboardDocsLoading ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "1.5rem", justifyContent: "center", color: "#71717a" }}>
                    <Loader2 size={16} className="animate-spin" />
                    <span style={{ fontSize: "0.8125rem" }}>Loading document requirements...</span>
                  </div>
                ) : onboardDocRequirements.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "2rem", border: "1px dashed #e4e4e7", borderRadius: 4, color: "#71717a" }}>
                    <FileCheck size={28} style={{ margin: "0 auto 8px", opacity: 0.6 }} />
                    <p style={{ fontWeight: 600, color: "#09090b", margin: "0 0 4px", fontSize: "0.875rem" }}>
                      No documents required
                    </p>
                    <p style={{ fontSize: "0.75rem", margin: 0 }}>
                      You can proceed to the final step.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {onboardDocRequirements.map((req) => {
                      const filesList = onboardDocFiles[req.id] || [];
                      const hasFiles = filesList.length > 0;

                      return (
                        <div
                          key={req.id}
                          style={{
                            border: "1px solid #e4e4e7",
                            borderRadius: 4,
                            padding: "0.875rem 1rem",
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.5rem",
                            background: "#ffffff",
                          }}
                        >
                          <input
                            id={`onboard-file-${req.id}`}
                            type="file"
                            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
                            multiple
                            style={{ display: "none" }}
                            onChange={async (e) => {
                              const files = e.target.files;
                              if (!files || files.length === 0) return;
                              setOnboardDocUploadingId(req.id);
                              try {
                                for (let i = 0; i < files.length; i++) {
                                  const f = files[i]!;
                                  const b64 = await new Promise<string>((resolve) => {
                                    const reader = new FileReader();
                                    reader.onload = () => resolve(reader.result as string);
                                    reader.readAsDataURL(f);
                                  });
                                  const pureB64 = b64.includes(",") ? b64.split(",")[1]! : b64;
                                  setOnboardDocFiles((prev) => ({
                                    ...prev,
                                    [req.id]: [
                                      ...(prev[req.id] || []),
                                      {
                                        fileName: f.name,
                                        fileBase64: b64,
                                        base64Data: pureB64,
                                        mimeType: f.type,
                                        sizeBytes: f.size,
                                      },
                                    ],
                                  }));
                                }
                              } finally {
                                setOnboardDocUploadingId(null);
                                e.target.value = "";
                              }
                            }}
                          />

                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "#09090b" }}>
                                  {req.name || (req as any).title || "Document"}
                                </span>
                                <span style={{ fontSize: "0.6875rem", color: req.is_mandatory ? "#71717a" : "#a1a1aa" }}>
                                  {req.is_mandatory ? "(Required)" : "(Optional)"}
                                </span>
                              </div>
                              {req.description && (
                                <p style={{ fontSize: "0.6875rem", color: "#71717a", margin: "0.125rem 0 0 0", lineHeight: 1.35 }}>
                                  {req.description}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={onboardDocUploadingId === req.id}
                              onClick={() => {
                                const el = document.getElementById(`onboard-file-${req.id}`) as HTMLInputElement;
                                el?.click();
                              }}
                              className="onboard-btn-secondary"
                              style={{ height: 28, padding: "0 0.625rem", fontSize: "0.75rem" }}
                            >
                              {onboardDocUploadingId === req.id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Upload size={12} />
                              )}
                              <span>Upload</span>
                            </button>
                          </div>

                          {/* Uploaded files list */}
                          {hasFiles && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem", marginTop: "0.25rem" }}>
                              {filesList.map((file, fileIdx) => (
                                <div
                                  key={fileIdx}
                                  className="onboard-file-item"
                                  style={{ padding: "0.375rem 0.625rem" }}
                                >
                                  <div className="onboard-file-item-left">
                                    <CheckCircle2 size={13} style={{ color: "#09090b", flexShrink: 0 }} />
                                    <span className="onboard-file-item-name" style={{ fontSize: "0.75rem" }}>
                                      {file.fileName}
                                    </span>
                                    <span style={{ fontSize: "0.6875rem", color: "#71717a" }}>
                                      ({(file.sizeBytes / 1024).toFixed(0)} KB)
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOnboardDocFiles((prev) => {
                                        const updated = (prev[req.id] || []).filter((_, idx) => idx !== fileIdx);
                                        return { ...prev, [req.id]: updated };
                                      });
                                    }}
                                    className="onboard-file-remove-btn"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {onboardStep === 6 && (
              <>
                <input
                  ref={onboardingPhotoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleOnboardingPhotoSelect}
                />

                <div className="onboard-photo-compact">
                  {uploadedPhotoBase64 ? (
                    <div className="onboard-photo-thumb-wrap">
                      <img
                        src={uploadedPhotoBase64}
                        alt="Profile preview"
                        className="onboard-photo-thumb-img"
                      />
                    </div>
                  ) : (
                    <div className="onboard-photo-empty">
                      <UploadPhotoIcon size={24} strokeWidth={1.5} />
                    </div>
                  )}

                  <div className="onboard-photo-info">
                    <p className="onboard-photo-info-title">
                      {uploadedPhotoBase64 ? "Profile picture selected" : "Upload your profile picture"}
                    </p>
                    <p className="onboard-photo-info-desc">
                      JPG, PNG, or WebP up to 5 MB
                    </p>
                    <div className="onboard-photo-actions">
                      <button
                        type="button"
                        onClick={() => onboardingPhotoInputRef.current?.click()}
                        className="onboard-btn-secondary"
                        style={{ height: 30, padding: "0 0.75rem", fontSize: "0.75rem" }}
                      >
                        {uploadedPhotoBase64 ? "Change Image" : "Choose File"}
                      </button>
                      {uploadedPhotoBase64 && (
                        <button
                          type="button"
                          onClick={() => setUploadedPhotoBase64(null)}
                          className="onboard-btn-secondary"
                          style={{ height: 30, padding: "0 0.75rem", fontSize: "0.75rem", color: "#dc2626" }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* About You / Bio */}
                <div className="onboard-form-group">
                  <div className="onboard-label">
                    <span>About You</span>
                    <span style={{ fontSize: "0.6875rem", color: "#71717a" }}>
                      Optional
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Short introduction for your company team directory (optional)..."
                    value={onboardBio}
                    onChange={(e) => setOnboardBio(e.target.value)}
                    className="onboard-textarea"
                  />
                </div>
              </>
            )}

            <div className="onboard-footer">
              {onboardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setOnboardStep((p) => p - 1)}
                  className="onboard-btn-secondary"
                >
                  <ArrowLeft size={14} />
                  <span>Back</span>
                </button>
              ) : (
                <div />
              )}
              {onboardStep < 6 ? (
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  {(onboardStep === 4 || onboardStep === 5) && (
                    <button
                      type="button"
                      onClick={() => setOnboardStep((p) => p + 1)}
                      className="onboard-btn-skip"
                    >
                      Skip
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={
                      (onboardStep === 1 && (!phone || !dob)) ||
                      (onboardStep === 2 && (!addr1 || !city || !state || !postal)) ||
                      (onboardStep === 3 && (!emergencyName || !emergencyPhone))
                    }
                    onClick={() => setOnboardStep((p) => p + 1)}
                    className="onboard-btn-primary"
                  >
                    <span>Continue</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => handleOnboardingSubmit({ skipPhotoAndBio: true })}
                    className="onboard-btn-skip"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOnboardingSubmit()}
                    className="onboard-btn-primary"
                  >
                    <span>Complete Onboarding</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

        {/* Photo Adjust Modal (Fit by default, Smooth Zoom & Reposition) */}
        <Dialog open={Boolean(pendingOnboardPhoto)} onOpenChange={(open) => !open && setPendingOnboardPhoto(null)}>
          <DialogContent
            hideCornerClose={true}
            style={{ maxWidth: 360, padding: "1.25rem 1.5rem", borderRadius: 4, border: "1px solid #e4e4e7" }}
          >
            <div className="onboard-modal-header-row">
              <div>
                <h3 className="onboard-modal-title">Adjust Photo</h3>
                <p style={{ fontSize: "0.6875rem", color: "#71717a", margin: "2px 0 0 0" }}>
                  Fit to frame &middot; Drag to reposition
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingOnboardPhoto(null)}
                className="onboard-modal-close-btn"
                title="Close"
              >
                <X size={15} />
              </button>
            </div>

            {pendingOnboardPhoto && onboardImgDims && (() => {
              const rot = ((pendingOnboardPhoto.rotation % 360) + 360) % 360;
              const isSwapped = rot === 90 || rot === 270;
              const effW = isSwapped ? onboardImgDims.h : onboardImgDims.w;
              const effH = isSwapped ? onboardImgDims.w : onboardImgDims.h;
              const fitScale = Math.min(ONBOARD_ADJUST_BOX / effW, ONBOARD_ADJUST_BOX / effH);

              return (
                <div className="onboard-crop-content">
                  <div
                    className="onboard-crop-box"
                    onWheel={(e) => {
                      e.preventDefault();
                      const delta = e.deltaY < 0 ? 0.08 : -0.08;
                      const newZoom = Math.min(3.5, Math.max(1, +(pendingOnboardPhoto.zoom + delta).toFixed(2)));
                      const c = clampOnboardOffset(pendingOnboardPhoto.x, pendingOnboardPhoto.y, newZoom, pendingOnboardPhoto.rotation);
                      setPendingOnboardPhoto({ ...pendingOnboardPhoto, zoom: newZoom, ...c });
                    }}
                    onPointerDown={(e) => {
                      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                      onboardDragRef.current = {
                        px: e.clientX,
                        py: e.clientY,
                        bx: pendingOnboardPhoto.x,
                        by: pendingOnboardPhoto.y,
                      };
                    }}
                    onPointerMove={(e) => {
                      const d = onboardDragRef.current;
                      if (!d) return;
                      const c = clampOnboardOffset(
                        d.bx + (e.clientX - d.px),
                        d.by + (e.clientY - d.py),
                        pendingOnboardPhoto.zoom,
                        pendingOnboardPhoto.rotation,
                      );
                      setPendingOnboardPhoto({ ...pendingOnboardPhoto, ...c });
                    }}
                    onPointerUp={() => (onboardDragRef.current = null)}
                    onPointerCancel={() => (onboardDragRef.current = null)}
                  >
                    <img
                      src={pendingOnboardPhoto.src}
                      alt="Crop preview"
                      draggable={false}
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        width: `${onboardImgDims.w * fitScale}px`,
                        height: `${onboardImgDims.h * fitScale}px`,
                        transform: `translate(calc(-50% + ${pendingOnboardPhoto.x}px), calc(-50% + ${pendingOnboardPhoto.y}px)) scale(${pendingOnboardPhoto.zoom}) rotate(${pendingOnboardPhoto.rotation}deg)`,
                        transformOrigin: "center center",
                        pointerEvents: "none",
                        maxWidth: "none",
                        maxHeight: "none",
                      }}
                    />
                  </div>

                  {/* Controls */}
                  <div className="onboard-crop-controls">
                    <div className="onboard-crop-slider-row">
                      <button
                        type="button"
                        onClick={() => {
                          const newZoom = Math.max(1, +(pendingOnboardPhoto.zoom - 0.1).toFixed(2));
                          const c = clampOnboardOffset(pendingOnboardPhoto.x, pendingOnboardPhoto.y, newZoom, pendingOnboardPhoto.rotation);
                          setPendingOnboardPhoto({ ...pendingOnboardPhoto, zoom: newZoom, ...c });
                        }}
                        className="onboard-crop-btn-icon"
                        title="Zoom out"
                      >
                        <Minus size={13} />
                      </button>
                      <input
                        type="range"
                        min={1}
                        max={3.5}
                        step={0.05}
                        value={pendingOnboardPhoto.zoom}
                        onChange={(e) => {
                          const zoom = parseFloat(e.target.value);
                          const c = clampOnboardOffset(pendingOnboardPhoto.x, pendingOnboardPhoto.y, zoom, pendingOnboardPhoto.rotation);
                          setPendingOnboardPhoto({ ...pendingOnboardPhoto, zoom, ...c });
                        }}
                        className="onboard-crop-slider"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const newZoom = Math.min(3.5, +(pendingOnboardPhoto.zoom + 0.1).toFixed(2));
                          const c = clampOnboardOffset(pendingOnboardPhoto.x, pendingOnboardPhoto.y, newZoom, pendingOnboardPhoto.rotation);
                          setPendingOnboardPhoto({ ...pendingOnboardPhoto, zoom: newZoom, ...c });
                        }}
                        className="onboard-crop-btn-icon"
                        title="Zoom in"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="onboard-crop-toolbar">
                      <button
                        type="button"
                        onClick={() => {
                          const newRot = (pendingOnboardPhoto.rotation + 90) % 360;
                          const c = clampOnboardOffset(pendingOnboardPhoto.x, pendingOnboardPhoto.y, pendingOnboardPhoto.zoom, newRot);
                          setPendingOnboardPhoto({ ...pendingOnboardPhoto, rotation: newRot, ...c });
                        }}
                        className="onboard-crop-tool-btn"
                        title="Rotate 90 degrees"
                      >
                        <RotateCw size={12} />
                        <span>Rotate</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPendingOnboardPhoto({
                            ...pendingOnboardPhoto,
                            zoom: 1,
                            x: 0,
                            y: 0,
                            rotation: 0,
                          });
                        }}
                        className="onboard-crop-tool-btn"
                        title="Reset to default fit"
                      >
                        <RefreshCw size={11} />
                        <span>Reset</span>
                      </button>
                    </div>

                    <p className="onboard-crop-hint">
                      Drag image to reposition &middot; Scroll to zoom
                    </p>
                  </div>
                </div>
              );
            })()}

            <DialogFooter style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem", marginTop: "0.375rem" }}>
              <button
                type="button"
                onClick={() => setPendingOnboardPhoto(null)}
                className="onboard-btn-secondary"
                style={{ height: 34, padding: "0 0.875rem", fontSize: 13 }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyOnboardAdjustedPhoto}
                className="onboard-btn-primary"
                style={{ height: 34, padding: "0 1rem", fontSize: 13 }}
              >
                Save Crop
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  interface InductionSlideItem {
    id: string;
    title: string;
    description: string;
    contentType: "video" | "text" | "pdf";
    contentPath: string;
  }

  const renderInductionFlow = () => {
    // Map dynamic company training sections if configured
    const slides: InductionSlideItem[] =
      companyInductionSections.length > 0
        ? companyInductionSections.map((sec: any, idx: number) => {
            const firstEmbed = (sec.content || []).find((b: any) => b.type === "embed" && b.url);
            const firstImage = (sec.content || []).find((b: any) => b.type === "image" && b.url);
            const textBlocks = (sec.content || [])
              .filter((b: any) => b.type === "text" && b.content)
              .map((b: any) => b.content)
              .join("\n\n");

            let contentType: "video" | "text" | "pdf" = "text";
            let contentPath = "";

            if (firstEmbed?.url) {
              contentType = "video";
              contentPath = firstEmbed.url;
            } else if (firstImage?.url) {
              contentType = "text";
              contentPath = firstImage.url;
            }

            return {
              id: sec.id || String(idx + 1),
              title: sec.title || "Induction Topic",
              description: textBlocks || sec.description || "",
              contentType,
              contentPath,
            };
          })
        : [
            {
              id: "1",
              title: `Welcome to ${inductionCompanyName} Induction Hub! 🌟`,
              description: `Welcome aboard to ${inductionCompanyName}! Here you can explore our team vision, workplace guidelines, and orientation resources.`,
              contentType: "text" as const,
              contentPath: "",
            },
          ];

    const currentSlide: InductionSlideItem = slides[inductionSlide] || slides[0]!;

    const getYoutubeEmbedUrl = (urlStr: string) => {
      try {
        if (urlStr.includes("youtu.be/")) {
          const parts = urlStr.split("youtu.be/");
          const idAndParams = parts[1] || "";
          const id = idAndParams.split("?")[0] || "";
          return `https://www.youtube.com/embed/${id}`;
        }
        const url = new URL(urlStr);
        if (url.hostname.includes("youtube.com")) {
          const v = url.searchParams.get("v");
          if (v) return `https://www.youtube.com/embed/${v}`;
          if (url.pathname.includes("embed")) return urlStr;
        }
        return urlStr.replace("watch?v=", "embed/");
      } catch (e) {
        return urlStr;
      }
    };

    return (
      <div className="induction-flow-container">
        {/* Left Sidebar Checklist Panel */}
        <aside className="induction-flow-sidebar">
          <div style={{ padding: "1.5rem" }}>
            {/* Brand Logo Header */}
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
              <span style={{ fontSize: "13px", fontWeight: 600, letterSpacing: "0.05em", color: "#f8fafc" }}>
                {inductionCompanyName} INDUCTION
              </span>
            </div>

            {/* Stepper items checklist */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
              {slides.map((slide, idx) => {
                const isActive = idx === inductionSlide;
                const isCompleted = idx < inductionSlide;

                return (
                  <button
                    type="button"
                    key={slide.id}
                    onClick={() => setInductionSlide(idx)}
                    className={cn(
                      "induction-flow-topic-btn",
                      isActive && "active"
                    )}
                  >
                    {/* Circle Bullet Indicator */}
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 9999,
                        background: isCompleted ? "#10b981" : isActive ? "#38bdf8" : "#334155",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      {isCompleted ? "✓" : idx + 1}
                    </div>

                    {/* Stepper Details */}
                    <div>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: isActive ? 600 : 500, color: isActive ? "#fff" : "#cbd5e1" }}>
                        {slide.title}
                      </p>
                      <p style={{ margin: 0, fontSize: 11, color: "#64748b", textTransform: "capitalize" }}>
                        {slide.contentType} Topic
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progress Percent footer */}
          <div style={{ padding: "1.25rem 1.5rem", borderTop: "1px solid #334155" }}>
            <span style={{ fontSize: "11px", fontWeight: 600, letterSpacing: "0.05em", color: "#64748b", display: "block", marginBottom: "6px" }}>
              INDUCTION PROGRESS
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <div style={{ flex: 1, height: 6, background: "#334155", borderRadius: 9999, overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    background: "#38bdf8",
                    width: `${Math.round(((inductionSlide + 1) / slides.length) * 100)}%`,
                    transition: "width 0.3s ease",
                  }}
                />
              </div>
              <span style={{ fontSize: "12px", fontWeight: 600, color: "#94a3b8" }}>
                {Math.round(((inductionSlide + 1) / slides.length) * 100)}%
              </span>
            </div>
          </div>
        </aside>

        {/* Right Active Viewport Panel */}
        <div className="induction-flow-main">
          {/* Fixed Small Header at top of Right Panel */}
          <header className="induction-flow-header">
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600, margin: 0, color: "#fff" }}>
              {currentSlide.title}
            </h2>
            <span style={{ fontSize: "12px", color: "#94a3b8" }}>
              Topic {inductionSlide + 1} of {slides.length}
            </span>
          </header>

          {/* Main workspace container: scrollable */}
          <div className="induction-flow-content">
            <div>
              {/* Media Block render */}
              {currentSlide.contentType === "video" && (
                <div style={{ width: "100%", aspectRatio: "16/9", borderRadius: "12px", overflow: "hidden", background: "#000", marginBottom: "1.5rem" }}>
                  <iframe
                    width="100%"
                    height="100%"
                    src={getYoutubeEmbedUrl(currentSlide.contentPath)}
                    title={currentSlide.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              )}

              {currentSlide.contentType === "pdf" && (
                <div style={{ padding: "2rem", background: "#1e293b", borderRadius: "12px", border: "1px solid #334155", marginBottom: "1.5rem" }}>
                  <h3 style={{ fontSize: "1.125rem", fontWeight: 600, margin: "0 0 0.5rem", color: "#fff" }}>
                    Employee Handbook
                  </h3>
                  <p style={{ fontSize: "13px", color: "#94a3b8", margin: "0 0 1rem" }}>
                    Please download and read the official handbook layout file.
                  </p>
                  <a
                    href={currentSlide.contentPath}
                    download
                    target="_blank"
                    rel="noreferrer"
                    className="onboard-btn-primary"
                    style={{ background: "#38bdf8", color: "#0f172a", textDecoration: "none" }}
                  >
                    Download Handbook PDF
                  </a>
                </div>
              )}

              {/* Description content panel */}
              <div style={{ lineHeight: 1.6, color: "#cbd5e1", fontSize: "14px" }}>
                <p style={{ margin: 0, whiteSpace: "pre-line" }}>
                  {currentSlide.description}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Actions footer bar: fixed/sticky to bottom */}
          <footer className="induction-flow-footer">
            <button
              type="button"
              disabled={inductionSlide === 0}
              onClick={() => setInductionSlide((p) => p - 1)}
              className="onboard-btn-secondary"
              style={{ background: "#334155", borderColor: "#475569", color: "#f8fafc" }}
            >
              Previous
            </button>

            {inductionSlide < slides.length - 1 ? (
              <button
                type="button"
                onClick={() => setInductionSlide((p) => p + 1)}
                className="onboard-btn-primary"
                style={{ background: "#38bdf8", color: "#0f172a" }}
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setProfileStatus("Completed");
                  setShowInduction(false);
                }}
                className="onboard-btn-primary"
                style={{ background: "#10b981", color: "#fff" }}
              >
                Finish Journey
              </button>
            )}
          </footer>
        </div>
      </div>
    );
  };

  if (!isPublicView && checkingStatus) {
    return (
      <div className="global-app-loader">
        <div className="global-app-loader-card">
          {branding?.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding.name || "Company Logo"}
              style={{ maxHeight: 38, maxWidth: 140, objectFit: "contain" }}
            />
          ) : null}
          <Loader2 className="global-app-spinner" size={26} />
        </div>
      </div>
    );
  }

  if (!isPublicView && showInduction) {
    return renderInductionFlow();
  }

  if (!isPublicView && profileStatus === "Pending") {
    return renderOnboardingWizard();
  }

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. */}
      <Outlet />

      {/* Trial Expired / Subscription Paywall Modal */}
      {isSubscriptionLocked &&
        lockedCompanyData &&
        sessionUser &&
        !isPublicView &&
        location.pathname !== "/login" &&
        location.pathname !== "/settings" && (
          <TrialExpiredPaywall
            company={lockedCompanyData}
            user={sessionUser}
            activeSeatsCount={activeSeatsCount}
            onActivated={() => {
              setIsSubscriptionLocked(false);
              const uid = sessionUser?.id;
              if (uid) checkCompanyStatus(uid);
            }}
          />
        )}

      {/* Timed Bottom-Center Notification Reminders (Pending KYC Docs & Incomplete Profile) */}
      {(pendingDocAlert.open || pendingProfileAlert.open) && !isPublicView && (
        <div className="floating-alerts-stack">
          {pendingDocAlert.open && (
            <aside
              role="alert"
              aria-live="polite"
              className="pending-docs-floating-banner"
            >
              <div className="pending-docs-banner-content">
                <div className="pending-docs-icon-wrap">
                  <FileText size={18} />
                </div>

                <div className="pending-docs-text-group">
                  <p className="pending-docs-title">
                    Documents Pending
                  </p>
                  <p className="pending-docs-subtitle">
                    {pendingDocAlert.totalPending} verification document{pendingDocAlert.totalPending > 1 ? "s" : ""} required
                  </p>
                </div>

                <div className="pending-docs-actions">
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.setItem("doc_submission_reminder_dismissed", "true");
                      setPendingDocAlert((prev) => ({ ...prev, open: false }));
                    }}
                    className="pending-docs-btn-secondary"
                  >
                    Remind Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.setItem("doc_submission_reminder_dismissed", "true");
                      setPendingDocAlert((prev) => ({ ...prev, open: false }));
                      navigate({ to: "/profile" });
                      if (typeof window !== "undefined") {
                        window.location.hash = "#documents";
                      }
                    }}
                    className="pending-docs-btn-primary"
                  >
                    Upload
                  </button>
                </div>

                {/* Timed progress indicator line */}
                <div className="pending-docs-progress-line" />
              </div>
            </aside>
          )}

          {pendingProfileAlert.open && (
            <aside
              role="alert"
              aria-live="polite"
              className="pending-docs-floating-banner"
            >
              <div className="pending-docs-banner-content">
                <div className="pending-docs-icon-wrap">
                  <UserIcon size={18} />
                </div>

                <div className="pending-docs-text-group">
                  <p className="pending-docs-title">
                    Profile Incomplete
                  </p>
                  <p className="pending-docs-subtitle">
                    {pendingProfileAlert.missingPhoto && pendingProfileAlert.missingBio
                      ? "Add your profile photo and bio"
                      : pendingProfileAlert.missingPhoto
                        ? "Add your profile photo for the team directory"
                        : "Add a short bio about yourself"}
                  </p>
                </div>

                <div className="pending-docs-actions">
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.setItem("profile_completion_reminder_dismissed", "true");
                      setPendingProfileAlert((prev) => ({ ...prev, open: false }));
                    }}
                    className="pending-docs-btn-secondary"
                  >
                    Remind Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.setItem("profile_completion_reminder_dismissed", "true");
                      setPendingProfileAlert((prev) => ({ ...prev, open: false }));
                      navigate({ to: "/profile", hash: "edit-profile" });
                    }}
                    className="pending-docs-btn-primary"
                  >
                    Complete
                  </button>
                </div>

                {/* Timed progress indicator line */}
                <div className="pending-docs-progress-line" />
              </div>
            </aside>
          )}
        </div>
      )}

      <Toaster richColors closeButton position="bottom-center" />
    </QueryClientProvider>
  );
}
