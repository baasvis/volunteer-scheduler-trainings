import { type NextRequest, NextResponse } from "next/server";
import { gateDecision } from "@/lib/preview/basic-auth";

export function proxy(request: NextRequest) {
  const decision = gateDecision(
    process.env,
    request.nextUrl.pathname,
    request.headers.get("authorization"),
  );

  if (decision === "open" || decision === "allow") {
    return NextResponse.next();
  }

  if (decision === "locked") {
    return new NextResponse(
      "This preview is locked until its password is set.",
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return new NextResponse("This preview is private.", {
    status: 401,
    headers: {
      "WWW-Authenticate":
        'Basic realm="Volunteer scheduler preview", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
