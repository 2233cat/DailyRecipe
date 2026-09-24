import { createClient } from "npm:@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

interface ReminderDispatch {
  notificationId: string;
  userId: string;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
  tokens: string[];
}

async function sendFcm(token: string, dispatch: ReminderDispatch) {
  const endpoint = Deno.env.get("FCM_SEND_ENDPOINT");
  const serverKey = Deno.env.get("FCM_SERVER_KEY");
  if (!endpoint || !serverKey) return { sent: false, reason: "fcm_not_configured" };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `key=${serverKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: token,
      notification: { title: dispatch.title, body: dispatch.body },
      data: {
        notificationId: dispatch.notificationId,
        ...Object.fromEntries(
          Object.entries(dispatch.metadata).map(([key, value]) => [key, String(value)]),
        ),
      },
    }),
  });

  return { sent: response.ok, reason: response.ok ? null : await response.text() };
}

serve(async () => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Missing service role environment" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const client = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.rpc("process_due_reminders_all", { p_limit: 100 });
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const dispatches = (Array.isArray(data) ? data : []) as ReminderDispatch[];
  const pushResults = [];
  for (const dispatch of dispatches) {
    for (const token of dispatch.tokens ?? []) {
      pushResults.push({
        notificationId: dispatch.notificationId,
        token,
        ...(await sendFcm(token, dispatch)),
      });
    }
  }

  return new Response(JSON.stringify({ notifications: dispatches.length, pushResults }), {
    headers: { "Content-Type": "application/json" },
  });
});
