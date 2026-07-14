"use client";
/* eslint-disable @next/next/no-img-element */

import "./commerce.css";

import type {
  CSSProperties,
  FormEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  RefObject,
} from "react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

export interface CommerceProduct {
  id: string;
  name: string;
  collection: string;
  price: number;
  image: string;
  alt?: string;
  href?: string;
  badge?: string;
  material?: string;
  availability?: string | boolean;
}

export interface CommerceNavigationItem {
  label: string;
  href: string;
}

export interface CommerceExperienceProps {
  products: readonly CommerceProduct[];
  children?: ReactNode;
  brandName?: string;
  brandMonogram?: string;
  navigation?: readonly CommerceNavigationItem[];
  locale?: string;
  currency?: string;
  showProductShowcase?: boolean;
  showcasePath?: string;
  showcaseEyebrow?: string;
  showcaseTitle?: string;
  showcaseDescription?: string;
  contactEmail?: string;
  supportPhone?: string;
  appointmentInterests?: readonly string[];
}

export interface CommerceProductActionsProps {
  product: CommerceProduct;
  appointmentHref?: string;
  className?: string;
}

export interface CommerceAppointmentFormProps {
  compact?: boolean;
  defaultInterest?: string;
  interests?: readonly string[];
  showIntro?: boolean;
  onDone?: () => void;
}

type ActivePanel = "menu" | "search" | "cart" | "appointment" | null;

interface CartLine {
  productId: string;
  quantity: number;
}

interface CommerceUpdateDetail {
  kind: "cart" | "wishlist";
  message?: string;
  openCart?: boolean;
}

const CART_STORAGE_KEY = "sunaar-cart-v1";
const WISHLIST_STORAGE_KEY = "sunaar-wishlist-v1";
const COMMERCE_UPDATE_EVENT = "sunaar:commerce-update";
const MAX_LINE_QUANTITY = 9;

const DEFAULT_NAVIGATION: readonly CommerceNavigationItem[] = [
  { label: "Collections", href: "/collections" },
  { label: "The wedding edit", href: "/collections/the-wedding-edit" },
  { label: "The atelier", href: "/#craft" },
  { label: "Private viewing", href: "/appointments" },
];

const DEFAULT_INTERESTS = [
  "Bridal jewellery",
  "Necklaces",
  "Rings",
  "Earrings",
  "Bespoke design",
  "Care & resizing",
] as const;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];

  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]",
    );
    if (!Array.isArray(parsed)) return [];

    const combined = new Map<string, number>();
    for (const item of parsed) {
      if (
        typeof item === "object" &&
        item !== null &&
        "productId" in item &&
        "quantity" in item &&
        typeof item.productId === "string" &&
        typeof item.quantity === "number" &&
        Number.isFinite(item.quantity)
      ) {
        const quantity = Math.min(
          MAX_LINE_QUANTITY,
          Math.max(1, Math.floor(item.quantity)),
        );
        combined.set(
          item.productId,
          Math.min(
            MAX_LINE_QUANTITY,
            (combined.get(item.productId) ?? 0) + quantity,
          ),
        );
      }
    }

    return Array.from(combined, ([productId, quantity]) => ({
      productId,
      quantity,
    }));
  } catch {
    return [];
  }
}

function readWishlist(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(WISHLIST_STORAGE_KEY) ?? "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is string => typeof item === "string")),
    );
  } catch {
    return [];
  }
}

function storeCart(cart: readonly CartLine[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Shopping remains usable for this session when storage is unavailable.
  }
}

function storeWishlist(wishlist: readonly string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      WISHLIST_STORAGE_KEY,
      JSON.stringify(wishlist),
    );
  } catch {
    // Wishlist remains usable for this session when storage is unavailable.
  }
}

function broadcastCommerceUpdate(detail: CommerceUpdateDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<CommerceUpdateDetail>(COMMERCE_UPDATE_EVENT, { detail }),
  );
}

function productHref(product: CommerceProduct) {
  return product.href ?? `/products/${encodeURIComponent(product.id)}`;
}

function availabilityText(availability: CommerceProduct["availability"]) {
  if (typeof availability === "boolean") {
    return availability ? "Available" : "Currently unavailable";
  }
  return availability;
}

function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reducedMotion;
}

function useManagedDialog(
  activePanel: ActivePanel,
  dialogRef: RefObject<HTMLDivElement | null>,
  onClose: () => void,
) {
  useEffect(() => {
    if (!activePanel) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarGap = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarGap > 0) {
      document.body.style.paddingRight = `${scrollbarGap}px`;
    }

    const frame = window.requestAnimationFrame(() => {
      const dialog = dialogRef.current;
      const preferred = dialog?.querySelector<HTMLElement>(
        "[data-dialog-autofocus]",
      );
      const first = dialog?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (preferred ?? first ?? dialog)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element.getAttribute("aria-hidden") !== "true" &&
          element.getClientRects().length > 0,
      );

      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      previouslyFocused?.focus();
    };
  }, [activePanel, dialogRef, onClose]);
}

function formatPrice(value: number, locale: string, currency: string) {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString(locale)}`;
  }
}

function appointmentInterestValue(label: string) {
  const value = label.toLowerCase();
  if (value.includes("bridal")) return "bridal";
  if (value.includes("ring") || value.includes("engagement")) return "engagement";
  if (value.includes("gift")) return "gifting";
  if (value.includes("bespoke")) return "bespoke";
  if (value.includes("necklace") || value.includes("earring") || value.includes("everyday")) return "everyday";
  return "other";
}

function productCanBeAdded(product: CommerceProduct) {
  if (product.availability === false) return false;
  if (typeof product.availability !== "string") return true;
  return !/(unavailable|out of stock|verification required)/i.test(product.availability);
}

export function CommerceAppointmentForm({
  compact = false,
  defaultInterest,
  interests = DEFAULT_INTERESTS,
  showIntro = true,
  onDone,
}: CommerceAppointmentFormProps) {
  const [submission, setSubmission] = useState<{ name: string; mode: "connected" | "demo" } | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const formId = useId();
  const minimumDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "Guest").trim();
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          format: String(formData.get("format") ?? "showroom"),
          name,
          phone: String(formData.get("phone") ?? ""),
          email: "",
          city: String(formData.get("city") ?? ""),
          interest: String(formData.get("interest") ?? "other"),
          preferredDate: String(formData.get("preferredDate") ?? ""),
          preferredTime: String(formData.get("preferredTime") ?? ""),
          message: String(formData.get("message") ?? ""),
          contactConsent: "yes",
          website: String(formData.get("website") ?? ""),
        }),
      });
      const result = await response.json() as { mode?: "connected" | "demo"; error?: string };
      if (!response.ok) throw new Error(result.error || "Please check your details and try again.");

      setSubmission({ name: name || "Guest", mode: result.mode === "connected" ? "connected" : "demo" });
      form.reset();
      onDone?.();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "We could not validate your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submission) {
    return (
      <div className="commerce-appointment-success" role="status">
        <span className="commerce-success-mark" aria-hidden="true">
          &#10003;
        </span>
        <p className="commerce-kicker">Request received</p>
        <h3>Thank you, {submission.name.split(" ")[0]}.</h3>
        {submission.mode === "connected" ? (
          <p>Your request is with the Sunaar concierge, who will contact you to confirm the details.</p>
        ) : (
          <p>This preview validated your request. Live concierge delivery activates when the appointment webhook is connected.</p>
        )}
        <button
          className="commerce-text-button"
          type="button"
          onClick={() => setSubmission(null)}
        >
          Request another visit
        </button>
      </div>
    );
  }

  return (
    <div
      className={`commerce-appointment-form-wrap${compact ? " is-compact" : ""}`}
    >
      {showIntro ? (
        <div className="commerce-form-intro">
          <p className="commerce-kicker">Private consultation</p>
          <h2>Meet your jewellery concierge</h2>
          <p>
            Tell us what you are looking for. We will curate pieces before your
            visit and confirm the appointment personally.
          </p>
        </div>
      ) : null}

      <form className="commerce-appointment-form" onSubmit={handleSubmit}>
        <input aria-hidden="true" autoComplete="off" className="commerce-sr-only" name="website" tabIndex={-1} type="text" />
        <div className="commerce-field-grid">
          <label className="commerce-field" htmlFor={`${formId}-format`}>
            <span>How would you like to meet?</span>
            <select id={`${formId}-format`} name="format" defaultValue="showroom" required>
              <option value="showroom">At the showroom</option>
              <option value="video">By video call</option>
            </select>
          </label>
          <label className="commerce-field" htmlFor={`${formId}-name`}>
            <span>Name</span>
            <input
              id={`${formId}-name`}
              name="name"
              type="text"
              autoComplete="name"
              required
              data-dialog-autofocus={!showIntro ? true : undefined}
            />
          </label>

          <label className="commerce-field" htmlFor={`${formId}-phone`}>
            <span>Phone</span>
            <input
              id={`${formId}-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              pattern="[0-9+() -]{8,}"
              aria-describedby={`${formId}-phone-help`}
              required
            />
            <small id={`${formId}-phone-help`}>
              Include your area or country code
            </small>
          </label>

          <label className="commerce-field" htmlFor={`${formId}-city`}>
            <span>City</span>
            <input
              id={`${formId}-city`}
              name="city"
              type="text"
              autoComplete="address-level2"
              required
            />
          </label>

          <label className="commerce-field" htmlFor={`${formId}-date`}>
            <span>Preferred date</span>
            <input id={`${formId}-date`} min={minimumDate} name="preferredDate" type="date" required />
          </label>

          <label className="commerce-field" htmlFor={`${formId}-time`}>
            <span>Preferred time</span>
            <select id={`${formId}-time`} name="preferredTime" defaultValue="" required>
              <option value="" disabled>Select a time</option>
              <option value="10:30-12:30">10:30 AM–12:30 PM</option>
              <option value="12:30-15:00">12:30 PM–3:00 PM</option>
              <option value="15:00-17:30">3:00 PM–5:30 PM</option>
              <option value="17:30-19:30">5:30 PM–7:30 PM</option>
            </select>
          </label>

          <label
            className="commerce-field commerce-field--wide"
            htmlFor={`${formId}-interest`}
          >
            <span>I am interested in</span>
            <select
              id={`${formId}-interest`}
              name="interest"
              defaultValue={defaultInterest ? appointmentInterestValue(defaultInterest) : ""}
              required
            >
              <option value="" disabled>
                Select an interest
              </option>
              {interests.map((interest) => (
                <option key={interest} value={appointmentInterestValue(interest)}>
                  {interest}
                </option>
              ))}
            </select>
          </label>

          <label
            className="commerce-field commerce-field--wide"
            htmlFor={`${formId}-note`}
          >
            <span>
              Anything we should know? <em>Optional</em>
            </span>
            <textarea
              id={`${formId}-note`}
              name="message"
              rows={compact ? 2 : 3}
              placeholder="Occasion, preferred style, size or budget"
            />
          </label>
        </div>

        <p className="commerce-form-note">
          By continuing, you agree to be contacted about this request. We do
          not add consultation requests to marketing lists.
        </p>
        {submitError ? <p className="commerce-form-error" role="alert">{submitError}</p> : null}
        <button className="commerce-primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Validating…" : "Request appointment"}
        </button>
      </form>
    </div>
  );
}

export function CommerceProductActions({
  product,
  appointmentHref = "/#appointment",
  className = "",
}: CommerceProductActionsProps) {
  const [wishlisted, setWishlisted] = useState(false);
  const [added, setAdded] = useState(false);
  const canAdd = productCanBeAdded(product);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setWishlisted(readWishlist().includes(product.id));
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [product.id]);

  const addProduct = () => {
    if (!canAdd) return;
    const current = readCart();
    const existing = current.find((line) => line.productId === product.id);
    const next = existing
      ? current.map((line) =>
          line.productId === product.id
            ? {
                ...line,
                quantity: Math.min(MAX_LINE_QUANTITY, line.quantity + 1),
              }
            : line,
        )
      : [...current, { productId: product.id, quantity: 1 }];

    storeCart(next);
    setAdded(true);
    broadcastCommerceUpdate({
      kind: "cart",
      message: `${product.name} added to your bag.`,
      openCart: true,
    });
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setAdded(false), 1800);
  };

  const toggleSaved = () => {
    const current = readWishlist();
    const isSaved = current.includes(product.id);
    const next = isSaved
      ? current.filter((id) => id !== product.id)
      : [...current, product.id];
    storeWishlist(next);
    setWishlisted(!isSaved);
    broadcastCommerceUpdate({
      kind: "wishlist",
      message: isSaved
        ? `${product.name} removed from saved pieces.`
        : `${product.name} saved to your wishlist.`,
    });
  };

  return (
    <div className={`commerce-product-actions ${className}`.trim()}>
      <button className="commerce-primary-button" type="button" onClick={addProduct} disabled={!canAdd}>
        {canAdd ? (added ? "Added to bag" : "Add to bag") : "Arihant verification required"}
      </button>
      <button
        className="commerce-secondary-button"
        type="button"
        aria-pressed={wishlisted}
        aria-label={`${wishlisted ? "Remove" : "Save"} ${product.name} ${
          wishlisted ? "from" : "to"
        } wishlist`}
        onClick={toggleSaved}
      >
        <span aria-hidden="true">{wishlisted ? "\u2665" : "\u2661"}</span>
        {wishlisted ? "Saved" : "Save"}
      </button>
      <a className="commerce-text-link" href={appointmentHref}>
        Book a private viewing
      </a>
      <span className="commerce-sr-only" aria-live="polite">
        {added ? `${product.name} added to your bag.` : ""}
      </span>
    </div>
  );
}

export default function CommerceExperience({
  products,
  children,
  brandName = "Sunaar",
  brandMonogram = "S",
  navigation = DEFAULT_NAVIGATION,
  locale = "en-IN",
  currency = "INR",
  showProductShowcase = true,
  showcasePath = "/",
  showcaseEyebrow = "The house selection",
  showcaseTitle = "Objects of lasting beauty",
  showcaseDescription =
    "Sculptural silhouettes, exceptional stones and a distinctly modern sense of occasion.",
  contactEmail = "",
  supportPhone = "",
  appointmentInterests = DEFAULT_INTERESTS,
}: CommerceExperienceProps) {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [newsletterSent, setNewsletterSent] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const showcaseRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const currentPathname = usePathname();
  const searchTitleId = useId();
  const menuTitleId = useId();
  const cartTitleId = useId();
  const appointmentTitleId = useId();

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const showcaseVisible =
    showProductShowcase && currentPathname === showcasePath;

  const closePanel = useCallback(() => {
    setActivePanel(null);
    if (
      typeof window !== "undefined" &&
      window.location.hash === "#appointment"
    ) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, []);

  const openPanel = useCallback((panel: Exclude<ActivePanel, null>) => {
    if (panel === "search") setSearchQuery("");
    setActivePanel(panel);
  }, []);

  const announce = useCallback((message: string) => {
    setLiveMessage(message);
  }, []);

  useManagedDialog(activePanel, dialogRef, closePanel);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    if (activePanel) {
      page.setAttribute("inert", "");
      page.setAttribute("aria-hidden", "true");
    } else {
      page.removeAttribute("inert");
      page.removeAttribute("aria-hidden");
    }
  }, [activePanel]);

  useEffect(() => {
    const syncStoredCommerce = () => {
      setCart(readCart().filter((line) => productById.has(line.productId)));
      setWishlist(readWishlist().filter((id) => productById.has(id)));
    };

    const frame = window.requestAnimationFrame(() => {
      syncStoredCommerce();
      setStorageReady(true);
    });

    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === CART_STORAGE_KEY ||
        event.key === WISHLIST_STORAGE_KEY ||
        event.key === null
      ) {
        syncStoredCommerce();
      }
    };

    const handleCommerceUpdate = (event: Event) => {
      const detail = (event as CustomEvent<CommerceUpdateDetail>).detail;
      syncStoredCommerce();
      if (detail?.message) announce(detail.message);
      if (detail?.openCart) openPanel("cart");
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(COMMERCE_UPDATE_EVENT, handleCommerceUpdate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(COMMERCE_UPDATE_EVENT, handleCommerceUpdate);
    };
  }, [announce, openPanel, productById]);

  useEffect(() => {
    if (!storageReady) return;
    storeCart(cart);
  }, [cart, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    storeWishlist(wishlist);
  }, [storageReady, wishlist]);

  useEffect(() => {
    const openAppointmentFromHash = () => {
      if (window.location.hash === "#appointment") openPanel("appointment");
    };
    openAppointmentFromHash();
    window.addEventListener("hashchange", openAppointmentFromHash);
    return () =>
      window.removeEventListener("hashchange", openAppointmentFromHash);
  }, [openPanel]);

  const cartCount = cart.reduce((sum, line) => sum + line.quantity, 0);
  const cartSubtotal = cart.reduce((sum, line) => {
    const product = productById.get(line.productId);
    return sum + (product?.price ?? 0) * line.quantity;
  }, 0);

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase(locale);
    if (!query) return products.slice(0, 6);
    return products
      .filter((product) =>
        [
          product.name,
          product.collection,
          product.material,
          product.badge,
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase(locale)
          .includes(query),
      )
      .slice(0, 8);
  }, [locale, products, searchQuery]);

  const visibleProducts = showSavedOnly
    ? products.filter((product) => wishlist.includes(product.id))
    : products;

  const addToCart = (product: CommerceProduct, revealCart = true) => {
    if (!productCanBeAdded(product)) {
      announce(`${product.name} needs live Arihant price and stock verification before it can be added.`);
      return;
    }
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id);
      if (!existing) return [...current, { productId: product.id, quantity: 1 }];
      return current.map((line) =>
        line.productId === product.id
          ? {
              ...line,
              quantity: Math.min(MAX_LINE_QUANTITY, line.quantity + 1),
            }
          : line,
      );
    });
    announce(`${product.name} added to your bag.`);
    if (revealCart) setActivePanel("cart");
  };

  const toggleWishlist = (product: CommerceProduct) => {
    const wasSaved = wishlist.includes(product.id);
    setWishlist((current) =>
      current.includes(product.id)
        ? current.filter((id) => id !== product.id)
        : [...current, product.id],
    );
    announce(
      wasSaved
        ? `${product.name} removed from saved pieces.`
        : `${product.name} saved to your wishlist.`,
    );
  };

  const updateQuantity = (productId: string, change: number) => {
    const product = productById.get(productId);
    setCart((current) =>
      current.map((line) =>
        line.productId === productId
          ? {
              ...line,
              quantity: Math.max(
                1,
                Math.min(MAX_LINE_QUANTITY, line.quantity + change),
              ),
            }
          : line,
      ),
    );
    if (product) announce(`${product.name} quantity updated.`);
  };

  const removeFromCart = (productId: string) => {
    const product = productById.get(productId);
    setCart((current) =>
      current.filter((line) => line.productId !== productId),
    );
    if (product) announce(`${product.name} removed from your bag.`);
  };

  const scrollToShowcase = (savedOnly: boolean) => {
    setShowSavedOnly(savedOnly);
    closePanel();
    window.requestAnimationFrame(() => {
      showcaseRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  };

  const closeFromBackdrop = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) closePanel();
  };

  return (
    <div className="commerce-root">
      <a className="commerce-skip-link" href="#main-content">
        Skip to content
      </a>

      <div ref={pageRef} className="commerce-page">
        <div className="commerce-announcement" role="note">
          <p>
            <span>Complimentary insured delivery across India</span>
            <span aria-hidden="true">·</span>
            <span>Private appointments available</span>
          </p>
        </div>

        <header className="commerce-header">
          <div className="commerce-header-inner">
            <button
              className="commerce-menu-button"
              type="button"
              aria-label="Open navigation menu"
              aria-haspopup="dialog"
              onClick={() => openPanel("menu")}
            >
              <span className="commerce-menu-lines" aria-hidden="true">
                <i />
                <i />
              </span>
              <span>Menu</span>
            </button>

            <Link className="commerce-brand" href="/" aria-label={`${brandName} home`}>
              <span className="commerce-brand-mark" aria-hidden="true">
                {brandMonogram}
              </span>
              <span className="commerce-brand-word">{brandName}</span>
              <small>Fine Jewellery</small>
            </Link>

            <nav className="commerce-desktop-nav" aria-label="Primary navigation">
              {navigation.map((item) => (
                <a key={`${item.label}-${item.href}`} href={item.href}>
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="commerce-header-actions">
              <button
                className="commerce-header-action commerce-header-action--search"
                type="button"
                aria-label="Search jewellery"
                aria-haspopup="dialog"
                onClick={() => openPanel("search")}
              >
                <span className="commerce-search-glyph" aria-hidden="true" />
                <span>Search</span>
              </button>
              <button
                className="commerce-header-action commerce-action-desktop"
                type="button"
                aria-haspopup="dialog"
                onClick={() => openPanel("appointment")}
              >
                Visit
              </button>
              {showcaseVisible ? (
                <button
                  className="commerce-header-action commerce-action-desktop"
                  type="button"
                  aria-pressed={showSavedOnly}
                  aria-label={`Show wishlist, ${wishlist.length} saved ${
                    wishlist.length === 1 ? "piece" : "pieces"
                  }`}
                  onClick={() => scrollToShowcase(true)}
                >
                  Saved <span aria-hidden="true">{wishlist.length || ""}</span>
                </button>
              ) : null}
              <button
                className="commerce-bag-button"
                type="button"
                aria-label={`Open shopping bag, ${cartCount} ${
                  cartCount === 1 ? "item" : "items"
                }`}
                aria-haspopup="dialog"
                onClick={() => openPanel("cart")}
              >
                Bag <span aria-hidden="true">{cartCount}</span>
              </button>
            </div>
          </div>
        </header>

        <div id="main-content" tabIndex={-1}>
          {children}

          {showcaseVisible ? (
            <section
              ref={showcaseRef}
              className="commerce-showcase"
              id="house-selection"
              aria-labelledby="commerce-showcase-title"
            >
              <div className="commerce-section-heading">
                <div>
                  <p className="commerce-kicker">{showcaseEyebrow}</p>
                  <h2 id="commerce-showcase-title">{showcaseTitle}</h2>
                </div>
                <p>{showcaseDescription}</p>
              </div>

              <div className="commerce-showcase-controls" aria-label="Product view">
                <button
                  type="button"
                  className={!showSavedOnly ? "is-active" : ""}
                  aria-pressed={!showSavedOnly}
                  onClick={() => setShowSavedOnly(false)}
                >
                  All pieces
                </button>
                <button
                  type="button"
                  className={showSavedOnly ? "is-active" : ""}
                  aria-pressed={showSavedOnly}
                  onClick={() => setShowSavedOnly(true)}
                >
                  Saved <span>{wishlist.length}</span>
                </button>
              </div>

              {visibleProducts.length ? (
                <div className="commerce-product-grid">
                  {visibleProducts.map((product, index) => {
                    const isSaved = wishlist.includes(product.id);
                    return (
                      <article
                        className="commerce-product-card"
                        id={`product-${product.id}`}
                        key={product.id}
                        style={{ "--tile-order": index } as CSSProperties}
                      >
                        <div className="commerce-product-media">
                          <a
                            href={productHref(product)}
                            aria-label={`View ${product.name}`}
                          >
                            <img
                              src={product.image}
                              alt={product.alt ?? product.name}
                              loading={index < 2 ? "eager" : "lazy"}
                            />
                          </a>
                          {product.badge ? (
                            <span className="commerce-product-badge">
                              {product.badge}
                            </span>
                          ) : null}
                          <button
                            className="commerce-wishlist-button"
                            type="button"
                            aria-pressed={isSaved}
                            aria-label={`${isSaved ? "Remove" : "Save"} ${
                              product.name
                            } ${isSaved ? "from" : "to"} wishlist`}
                            onClick={() => toggleWishlist(product)}
                          >
                            <span aria-hidden="true">
                              {isSaved ? "\u2665" : "\u2661"}
                            </span>
                          </button>
                          {productCanBeAdded(product) ? (
                            <button
                              className="commerce-quick-add"
                              type="button"
                              onClick={() => addToCart(product)}
                            >
                              Add to bag
                            </button>
                          ) : (
                            <a className="commerce-quick-add" href={productHref(product)}>
                              View details
                            </a>
                          )}
                        </div>
                        <div className="commerce-product-copy">
                          <div>
                            <p>{product.collection}</p>
                            <h3>
                              <a href={productHref(product)}>{product.name}</a>
                            </h3>
                          </div>
                          <p className="commerce-product-price">
                            {formatPrice(product.price, locale, currency)}
                          </p>
                        </div>
                        {product.material || product.availability !== undefined ? (
                          <p className="commerce-product-meta">
                            {[
                              product.material,
                              availabilityText(product.availability),
                            ]
                              .filter(Boolean)
                              .join(" \u00b7 ")}
                          </p>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="commerce-empty-showcase">
                  <span aria-hidden="true">♡</span>
                  <h3>Your edit is waiting</h3>
                  <p>
                    Save a piece to keep a considered shortlist across your
                    visits.
                  </p>
                  <button
                    className="commerce-secondary-button"
                    type="button"
                    onClick={() => setShowSavedOnly(false)}
                  >
                    Explore all pieces
                  </button>
                </div>
              )}
            </section>
          ) : null}
        </div>

        <footer className="commerce-footer" id="stores">
          <div className="commerce-trust-strip" aria-label="Our service promises">
            <div>
              <span aria-hidden="true">01</span>
              <p>
                <strong>BIS hallmarked</strong>
                Transparent purity details
              </p>
            </div>
            <div>
              <span aria-hidden="true">02</span>
              <p>
                <strong>Insured delivery</strong>
                Secure, tracked and discreet
              </p>
            </div>
            <div>
              <span aria-hidden="true">03</span>
              <p>
                <strong>Private service</strong>
                In-store and video appointments
              </p>
            </div>
            <div>
              <span aria-hidden="true">04</span>
              <p>
                <strong>Lifetime care</strong>
                Cleaning and expert guidance
              </p>
            </div>
          </div>

          <div className="commerce-footer-main">
            <div className="commerce-footer-brand">
              <Link className="commerce-brand commerce-brand--footer" href="/">
                <span className="commerce-brand-mark" aria-hidden="true">
                  {brandMonogram}
                </span>
                <span className="commerce-brand-word">{brandName}</span>
              </Link>
              <p>
                Modern heirlooms shaped by Indian craft, made to move through
                generations.
              </p>
            </div>

            <nav className="commerce-footer-links" aria-label="Explore Sunaar">
              <div>
                <h2>Discover</h2>
                <Link href="/collections">New arrivals</Link>
                <Link href="/collections/the-wedding-edit">Bridal</Link>
                <Link href="/#craft">Our craft</Link>
                <button type="button" onClick={() => openPanel("appointment")}>
                  Book an appointment
                </button>
              </div>
              <div>
                <h2>Client care</h2>
                {supportPhone ? <a href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}>{supportPhone}</a> : null}
                {contactEmail ? <a href={`mailto:${contactEmail}`}>{contactEmail}</a> : null}
                <Link href="/appointments">Contact the concierge</Link>
                <Link href="/shipping-returns">Shipping &amp; returns</Link>
              </div>
            </nav>

            <div className="commerce-newsletter">
              <p className="commerce-kicker">Private notes from the house</p>
              <h2>New chapters, quietly announced.</h2>
              <p>
                Receive collection previews, craft stories and private event
                invitations.
              </p>
              {newsletterSent ? (
                <div className="commerce-newsletter-success" role="status">
                  <span aria-hidden="true">&#10003;</span>
                  Preview saved. Newsletter delivery activates when the CRM is connected.
                </div>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    event.currentTarget.reset();
                    setNewsletterSent(true);
                  }}
                >
                  <label className="commerce-sr-only" htmlFor="commerce-email">
                    Email address
                  </label>
                  <input
                    id="commerce-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Email address"
                    required
                  />
                  <button type="submit">Join</button>
                </form>
              )}
              <small>No noise. Unsubscribe whenever you wish.</small>
            </div>
          </div>

          <div className="commerce-footer-legal">
            <p>&copy; {new Date().getFullYear()} {brandName}. All rights reserved.</p>
            <div>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/accessibility">Accessibility</Link>
            </div>
          </div>
        </footer>
      </div>

      <div className="commerce-sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>

      {activePanel === "menu" ? (
        <div className="commerce-overlay commerce-overlay--menu" onMouseDown={closeFromBackdrop}>
          <div
            className="commerce-mobile-menu"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={menuTitleId}
            tabIndex={-1}
          >
            <div className="commerce-dialog-header">
              <p id={menuTitleId}>Menu</p>
              <button
                className="commerce-close-button"
                type="button"
                aria-label="Close navigation menu"
                data-dialog-autofocus
                onClick={closePanel}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <nav aria-label="Mobile navigation">
              {navigation.map((item, index) => (
                <a
                  key={`${item.label}-${item.href}`}
                  href={item.href}
                  onClick={closePanel}
                >
                  <span aria-hidden="true">0{index + 1}</span>
                  {item.label}
                </a>
              ))}
            </nav>
            <div className="commerce-mobile-menu-actions">
              <button type="button" onClick={() => setActivePanel("search")}>
                Search the collection
              </button>
              <button type="button" onClick={() => setActivePanel("appointment")}>
                Book a private appointment
              </button>
              {showcaseVisible ? (
                <button type="button" onClick={() => scrollToShowcase(true)}>
                  Saved pieces ({wishlist.length})
                </button>
              ) : null}
              <button type="button" onClick={() => setActivePanel("cart")}>
                Shopping bag ({cartCount})
              </button>
            </div>
            <p className="commerce-mobile-menu-note">
              Available Monday to Saturday, 10:30 am–7:30 pm
            </p>
          </div>
        </div>
      ) : null}

      {activePanel === "search" ? (
        <div className="commerce-overlay commerce-overlay--search" onMouseDown={closeFromBackdrop}>
          <div
            className="commerce-search-dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={searchTitleId}
            tabIndex={-1}
          >
            <div className="commerce-dialog-header">
              <div>
                <p className="commerce-kicker">Discover</p>
                <h2 id={searchTitleId}>Search the collection</h2>
              </div>
              <button
                className="commerce-close-button"
                type="button"
                aria-label="Close search"
                onClick={closePanel}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>

            <label className="commerce-search-field">
              <span className="commerce-sr-only">Search by name, collection or material</span>
              <span className="commerce-search-glyph" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Try emerald, bridal or gold"
                autoComplete="off"
                data-dialog-autofocus
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                >
                  Clear
                </button>
              ) : null}
            </label>

            <div className="commerce-search-summary" aria-live="polite">
              <p>
                {searchQuery
                  ? `${searchResults.length} ${
                      searchResults.length === 1 ? "piece" : "pieces"
                    } found`
                  : "A considered place to begin"}
              </p>
            </div>

            {searchResults.length ? (
              <div className="commerce-search-results">
                {searchResults.map((product) => {
                  const isSaved = wishlist.includes(product.id);
                  return (
                    <article key={product.id}>
                      <a
                        className="commerce-search-result-main"
                        href={productHref(product)}
                        onClick={closePanel}
                      >
                        <img src={product.image} alt="" />
                        <span>
                          <small>{product.collection}</small>
                          <strong>{product.name}</strong>
                          <em>{formatPrice(product.price, locale, currency)}</em>
                        </span>
                      </a>
                      <div className="commerce-search-result-actions">
                        <button
                          type="button"
                          aria-label={`Add ${product.name} to bag`}
                          disabled={!productCanBeAdded(product)}
                          onClick={() => addToCart(product)}
                        >
                          {productCanBeAdded(product) ? "Add" : "Verify"}
                        </button>
                        <button
                          type="button"
                          aria-pressed={isSaved}
                          aria-label={`${isSaved ? "Remove" : "Save"} ${
                            product.name
                          } ${isSaved ? "from" : "to"} wishlist`}
                          onClick={() => toggleWishlist(product)}
                        >
                          <span aria-hidden="true">
                            {isSaved ? "\u2665" : "\u2661"}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="commerce-search-empty">
                <p>No exact match, but your concierge may be able to help.</p>
                <button type="button" onClick={() => setActivePanel("appointment")}>
                  Ask a concierge
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {activePanel === "cart" ? (
        <div className="commerce-overlay commerce-overlay--drawer" onMouseDown={closeFromBackdrop}>
          <div
            className="commerce-cart-drawer"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={cartTitleId}
            tabIndex={-1}
          >
            <div className="commerce-dialog-header commerce-cart-heading">
              <div>
                <p className="commerce-kicker">Your selection</p>
                <h2 id={cartTitleId}>Shopping bag</h2>
              </div>
              <button
                className="commerce-close-button"
                type="button"
                aria-label="Close shopping bag"
                data-dialog-autofocus
                onClick={closePanel}
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>

            {cart.length ? (
              <>
                <div className="commerce-cart-lines">
                  {cart.map((line) => {
                    const product = productById.get(line.productId);
                    if (!product) return null;
                    return (
                      <article className="commerce-cart-line" key={line.productId}>
                        <a href={productHref(product)} onClick={closePanel}>
                          <img src={product.image} alt="" />
                        </a>
                        <div className="commerce-cart-line-copy">
                          <p>{product.collection}</p>
                          <h3>
                            <a href={productHref(product)} onClick={closePanel}>
                              {product.name}
                            </a>
                          </h3>
                          <p>{formatPrice(product.price, locale, currency)}</p>
                          <div className="commerce-quantity-row">
                            <div className="commerce-quantity-control" aria-label={`Quantity for ${product.name}`}>
                              <button
                                type="button"
                                aria-label={`Decrease ${product.name} quantity`}
                                disabled={line.quantity <= 1}
                                onClick={() => updateQuantity(line.productId, -1)}
                              >
                                <span aria-hidden="true">&minus;</span>
                              </button>
                              <span aria-live="polite" aria-atomic="true">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase ${product.name} quantity`}
                                disabled={line.quantity >= MAX_LINE_QUANTITY}
                                onClick={() => updateQuantity(line.productId, 1)}
                              >
                                <span aria-hidden="true">+</span>
                              </button>
                            </div>
                            <button
                              className="commerce-remove-button"
                              type="button"
                              onClick={() => removeFromCart(line.productId)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="commerce-cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <strong>{formatPrice(cartSubtotal, locale, currency)}</strong>
                  </div>
                  <p>
                    Final price, availability and applicable taxes are verified
                    securely at checkout.
                  </p>
                  <button className="commerce-primary-button" type="button" onClick={() => setActivePanel("appointment")}>
                    Reserve with concierge
                  </button>
                  <button
                    className="commerce-text-button"
                    type="button"
                    onClick={closePanel}
                  >
                    Continue exploring
                  </button>
                </div>
              </>
            ) : (
              <div className="commerce-cart-empty">
                <span aria-hidden="true">S</span>
                <h3>Your bag is ready for something remarkable.</h3>
                <p>
                  Explore the house selection, or arrange a private viewing with
                  a jewellery concierge.
                </p>
                {showcaseVisible ? (
                  <button
                    className="commerce-primary-button"
                    type="button"
                    onClick={() => scrollToShowcase(false)}
                  >
                    Explore the collection
                  </button>
                ) : null}
                <button
                  className="commerce-text-button"
                  type="button"
                  onClick={() => setActivePanel("appointment")}
                >
                  Book an appointment
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {activePanel === "appointment" ? (
        <div className="commerce-overlay commerce-overlay--appointment" onMouseDown={closeFromBackdrop}>
          <div
            className="commerce-appointment-dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={appointmentTitleId}
            tabIndex={-1}
          >
            <div className="commerce-appointment-visual" aria-hidden="true">
              <div>
                <span>{brandMonogram}</span>
                <p>Made personal</p>
              </div>
            </div>
            <div className="commerce-appointment-content">
              <div className="commerce-dialog-header">
                <h2 className="commerce-sr-only" id={appointmentTitleId}>
                  Book a private appointment
                </h2>
                <span />
                <button
                  className="commerce-close-button"
                  type="button"
                  aria-label="Close appointment form"
                  onClick={closePanel}
                >
                  <span aria-hidden="true">&times;</span>
                </button>
              </div>
              <CommerceAppointmentForm
                compact
                interests={appointmentInterests}
                showIntro
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
