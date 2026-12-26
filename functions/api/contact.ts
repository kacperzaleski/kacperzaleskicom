/**
 * Contact form endpoint (Cloudflare Pages Function, POST /api/contact).
 *
 * Sends the message to Kacper through Cloudflare Email Service. Nothing is
 * stored. Setup and variables: see "Contact form" in the README.
 */
interface Env {
  /** Cloudflare account ID. */
  CF_ACCOUNT_ID?: string;
  /** API token with only the "Email Sending: Edit" permission (secret). */
  EMAIL_API_TOKEN?: string;
  /** Verified destination address in Email Routing (secret, not public). */
  CONTACT_TO?: string;
}

const FROM = {
  address: "website@kacperzaleski.com",
  name: "kacperzaleski.com",
};
const LIMITS = { name: 100, email: 200, message: 5000 };

type Result = "sent" | "invalid" | "failed";
const STATUS: Record<Result, number> = { sent: 200, invalid: 400, failed: 502 };

export async function onRequestPost({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const url = new URL(request.url);
  // Only our own pages may post here.
  if (request.headers.get("Origin") !== url.origin)
    return new Response("Forbidden", { status: 403 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const result = await handle(form, env);

  if (request.headers.get("Accept")?.includes("application/json"))
    return Response.json({ result }, { status: STATUS[result] });
  // Without JavaScript: back to the form, where :target shows the outcome.
  const home = form.get("lang") === "de" ? "/de" : "/";
  return new Response(null, {
    status: 303,
    headers: {
      Location: `${home}#message-${result === "sent" ? "sent" : "failed"}`,
    },
  });
}

async function handle(form: FormData, env: Env): Promise<Result> {
  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value.trim() : "";
  };
  // Hidden field that only bots fill in. Pretend it worked.
  if (field("website")) return "sent";

  const name = field("name").replace(/\s+/g, " ");
  const email = field("email");
  const message = field("message");
  if (
    !name ||
    !message ||
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    message.length > LIMITS.message ||
    !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)
  )
    return "invalid";

  const { CF_ACCOUNT_ID, EMAIL_API_TOKEN, CONTACT_TO } = env;
  if (!CF_ACCOUNT_ID || !EMAIL_API_TOKEN || !CONTACT_TO) {
    console.error("Contact form: environment variables are missing");
    return "failed";
  }

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/email/sending/send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${EMAIL_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: CONTACT_TO,
          from: FROM,
          reply_to: email,
          subject: `Website: message from ${name}`,
          text: `${message}\n\n--\n${name} <${email}>\nSent with the form on kacperzaleski.com`,
        }),
      },
    );
    if (response.ok) return "sent";
    // Cloudflare's error text, never the message or the sender.
    console.error("Contact form:", response.status, await response.text());
  } catch (error) {
    console.error("Contact form:", error);
  }
  return "failed";
}
