import { NextResponse } from "next/server";

const ALLOWED_FORMATS = new Set(["showroom", "video"]);
const ALLOWED_INTERESTS = new Set([
  "bridal",
  "engagement",
  "everyday",
  "gifting",
  "bespoke",
  "other",
]);
const ALLOWED_TIMES = new Set([
  "10:30-12:30",
  "12:30-15:00",
  "15:00-17:30",
  "17:30-19:30",
]);

type AppointmentPayload = {
  format: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  interest: string;
  preferredDate: string;
  preferredTime: string;
  message: string;
  contactConsent: string;
};

const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_BODY_LENGTH = 16_000;

function text(value: unknown, maxLength = 500) {
  return String(value ?? "").trim().slice(0, maxLength);
}

function parsePayload(value: Record<string, unknown>): AppointmentPayload {
  return {
    format: text(value.format, 20),
    name: text(value.name, 120),
    phone: text(value.phone, 24),
    email: text(value.email, 180),
    city: text(value.city, 120),
    interest: text(value.interest, 24),
    preferredDate: text(value.preferredDate, 10),
    preferredTime: text(value.preferredTime, 20),
    message: text(value.message, 1000),
    contactConsent: text(value.contactConsent, 8),
  };
}

function validate(payload: AppointmentPayload) {
  const errors: string[] = [];
  if (!ALLOWED_FORMATS.has(payload.format)) errors.push("format");
  if (payload.name.length < 2) errors.push("name");
  const phoneDigits = payload.phone.replace(/\D/g, "");
  if (!/^[0-9+() -]{8,20}$/.test(payload.phone) || phoneDigits.length < 8 || phoneDigits.length > 15) {
    errors.push("phone");
  }
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    errors.push("email");
  }
  if (payload.city.length < 2) errors.push("city");
  if (!ALLOWED_INTERESTS.has(payload.interest)) errors.push("interest");
  if (!isValidAppointmentDate(payload.preferredDate)) errors.push("preferredDate");
  if (!ALLOWED_TIMES.has(payload.preferredTime)) errors.push("preferredTime");
  if (payload.contactConsent !== "yes") errors.push("contactConsent");
  return errors;
}

function isValidAppointmentDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const latest = todayUtc + 366 * 24 * 60 * 60_000;
  return date.getTime() >= todayUtc && date.getTime() <= latest;
}

function isRateLimited(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? "local-preview";
  const now = Date.now();
  if (attempts.size > 500) {
    for (const [key, value] of attempts) {
      if (value.resetAt <= now) attempts.delete(key);
    }
    while (attempts.size > 500) attempts.delete(attempts.keys().next().value as string);
  }
  const key = ip.trim();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 10 * 60_000 });
    return false;
  }
  current.count += 1;
  return current.count > 5;
}

function wantsHtml(request: Request) {
  return request.headers.get("content-type")?.includes("application/x-www-form-urlencoded") ?? false;
}

function formRedirect(request: Request, state: "1" | "demo" | "error") {
  return NextResponse.redirect(new URL(`/appointments?submitted=${state}`, request.url), 303);
}

function isAllowedWebhook(value: string) {
  try {
    const url = new URL(value);
    const isLocalDevelopment =
      process.env.NODE_ENV !== "production" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    return !url.username && !url.password && (url.protocol === "https:" || isLocalDevelopment);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ ok: false, error: "Invalid request origin." }, { status: 403 });
  }

  if (isRateLimited(request)) {
    return NextResponse.json({ ok: false, error: "Too many requests. Please try again shortly." }, { status: 429 });
  }

  const isForm = wantsHtml(request);
  const contentType = request.headers.get("content-type") ?? "";
  if (!isForm && !contentType.includes("application/json")) {
    return NextResponse.json({ ok: false, error: "Unsupported request format." }, { status: 415 });
  }
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_LENGTH) {
    return NextResponse.json({ ok: false, error: "Request body is too large." }, { status: 413 });
  }

  let raw: Record<string, unknown>;
  try {
    const body = await request.text();
    if (body.length > MAX_BODY_LENGTH) {
      return NextResponse.json({ ok: false, error: "Request body is too large." }, { status: 413 });
    }
    const parsed: unknown = isForm
      ? Object.fromEntries(new URLSearchParams(body).entries())
      : JSON.parse(body);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new TypeError("Appointment payload must be an object.");
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  if (text(raw.website, 80)) {
    if (isForm) return formRedirect(request, "demo");
    return NextResponse.json({ ok: true, mode: "demo" }, { status: 202 });
  }

  const payload = parsePayload(raw);
  const errors = validate(payload);
  if (errors.length) {
    if (isForm) return formRedirect(request, "error");
    return NextResponse.json({ ok: false, error: "Please check the highlighted details.", fields: errors }, { status: 422 });
  }

  const configuredWebhook = process.env.APPOINTMENTS_WEBHOOK_URL?.trim();
  if (configuredWebhook && !isAllowedWebhook(configuredWebhook)) {
    if (isForm) return formRedirect(request, "error");
    return NextResponse.json({ ok: false, error: "Appointment delivery is not securely configured." }, { status: 503 });
  }
  const webhook = configuredWebhook;
  if (webhook) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(process.env.APPOINTMENTS_WEBHOOK_TOKEN
          ? { authorization: `Bearer ${process.env.APPOINTMENTS_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({ ...payload, source: "sunaar-web", receivedAt: new Date().toISOString() }),
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    }).catch(() => null);

    if (!response?.ok) {
      if (isForm) return formRedirect(request, "error");
      return NextResponse.json({ ok: false, error: "Concierge delivery failed." }, { status: 502 });
    }

    if (isForm) return formRedirect(request, "1");
    return NextResponse.json({ ok: true, mode: "connected" }, { status: 201 });
  }

  if (isForm) return formRedirect(request, "demo");
  return NextResponse.json({ ok: true, mode: "demo" }, { status: 202 });
}
