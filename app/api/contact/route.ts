// API route for landing-page enquiries — both the Contact Us form and the FAQ
// "Ask a Question" popover post here.
//
// This stays as a same-origin route rather than having the forms call the backend
// directly: the subscription service's address is server-only, and keeping the
// hop here means the browser needs no CORS and learns nothing about the topology.
// Persistence lives in the backend (ContactMessageController.SubmitAsync) — this
// route validates, forwards, and reports the real outcome.
import { NextRequest, NextResponse } from "next/server";
import { SUBSCRIPTION_SERVICE_URL } from "@/lib/bff/config";

type ContactPayload = {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
  /** Which form this came from — recorded so marketing can see what converts. */
  source?: string;
  /** Honeypot; see the matching field on the backend's ContactSubmitDto. */
  website?: string;
};

export async function POST(request: NextRequest) {
  let body: ContactPayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid request body" }, { status: 400 });
  }

  const name = body.name?.trim();
  const email = body.email?.trim();
  const message = body.message?.trim();

  // Name, email and message are the minimum needed to reply.
  if (!name || !email || !message) {
    return NextResponse.json(
      { success: false, message: "Name, email and message are required" },
      { status: 422 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${SUBSCRIPTION_SERVICE_URL}api/contactmessage/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Pass the visitor's address through so the backend's per-IP throttle
        // sees the real submitter rather than this server.
        ...(clientIp(request) ? { "X-Forwarded-For": clientIp(request)! } : {}),
      },
      body: JSON.stringify({
        name,
        email,
        phone: body.phone?.trim() ?? "",
        message,
        source: body.source?.trim() || "contact-section",
        website: body.website ?? "",
      }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "We couldn't reach our servers. Please try again shortly." },
      { status: 502 },
    );
  }

  const json = await upstream.json().catch(() => null);

  // The backend answers in the ResponseJson envelope: { state, message, data }.
  if (!upstream.ok || !json?.state) {
    return NextResponse.json(
      {
        success: false,
        message:
          typeof json?.message === "string" && json.message
            ? json.message
            : "We couldn't record your message. Please try again.",
      },
      { status: upstream.status === 200 ? 502 : upstream.status },
    );
  }

  return NextResponse.json({ success: true, message: "Enquiry received" });
}

/** First hop of X-Forwarded-For, else the platform-provided address. */
function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip");
}
