import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getNotificationTests, requestNotificationTest } from "@/lib/notification-tests.functions";

async function currentSubscriptionEndpoint() {
  if (!("Notification" in window) || Notification.permission !== "granted")
    throw new Error("Allow notifications in your browser and turn on task reminders first.");
  if (!("serviceWorker" in navigator))
    throw new Error("This browser does not support background notifications.");
  const registration = await navigator.serviceWorker.getRegistration("/push/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription)
    throw new Error("Turn task reminders off and on to register this browser, then try again.");
  return subscription.endpoint;
}

export function NotificationTestFlow({ reminders }: { reminders: boolean }) {
  const [permission, setPermission] = useState("Checking browser permission…");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const requestTest = useServerFn(requestNotificationTest);
  const readTests = useServerFn(getNotificationTests);
  const history = useQuery({
    queryKey: ["notification-tests"],
    queryFn: () => readTests(),
    retry: false,
  });
  const test = useMutation({
    mutationFn: async (mode: "immediate" | "scheduled") =>
      requestTest({ data: { mode, endpoint: await currentSubscriptionEndpoint() } }),
    onSuccess: async () => {
      setError("");
      await queryClient.invalidateQueries({ queryKey: ["notification-tests"] });
    },
    onError: (failure) => setError(failure.message),
  });
  useEffect(() => {
    function checkPermission() {
      setPermission(
        !("Notification" in window)
          ? "Not supported in this browser"
          : Notification.permission === "granted"
            ? "Allowed"
            : Notification.permission === "denied"
              ? "Blocked in browser settings"
              : "Not allowed yet",
      );
    }
    checkPermission();
    window.addEventListener("focus", checkPermission);
    return () => window.removeEventListener("focus", checkPermission);
  }, [reminders]);
  const pending =
    history.data?.some((item) => item.status === "pending" || item.status === "sending") ?? false;
  return (
    <section
      aria-label="Notification test"
      className="mt-6 rounded-lg border border-border bg-card p-5"
    >
      <h3 className="flex items-center gap-2 font-semibold">
        <BellRing size={17} className="text-success" />
        Test notification delivery
      </h3>
      <ol className="list-decimal space-y-2 pl-4 mt-3 text-xs text-muted-foreground leading-relaxed">
        <li>Publish the app, open the published site, and sign in.</li>
        <li>Turn on Task reminders above and allow browser notifications.</li>
        <li>
          Send a test now, then queue a scheduled test to check delivery while this page is closed.
        </li>
      </ol>
      <p className="text-xs mt-4">
        Browser permission: <strong>{permission}</strong>
      </p>
      <p className="text-xs text-muted-foreground mt-2">
        Scheduled tests use the existing hourly job, around the start of the next hour (up to 60
        minutes). Keep the device online; return here and refresh the status afterward.
      </p>
      <div className="flex flex-wrap gap-2 mt-4">
        <Button
          size="sm"
          disabled={!reminders || test.isPending || pending}
          onClick={() => test.mutate("immediate")}
        >
          {test.isPending && test.variables === "immediate" ? "Sending test…" : "Send test now"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!reminders || test.isPending || pending}
          onClick={() => test.mutate("scheduled")}
        >
          {test.isPending && test.variables === "scheduled"
            ? "Queuing test…"
            : "Queue scheduled test"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={history.isFetching}
          onClick={() => {
            setError("");
            history.refetch().catch(() => setError("Could not refresh the test results."));
          }}
        >
          <RefreshCw size={14} />
          {history.isFetching ? "Refreshing…" : "Refresh status"}
        </Button>
      </div>
      {!reminders && (
        <p className="text-xs text-muted-foreground mt-3">
          Enable Task reminders to unlock the tests.
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive mt-3">
          {error}
        </p>
      )}
      {history.error && (
        <p role="alert" className="text-xs text-destructive mt-3">
          Could not load test results. Try Refresh status.
        </p>
      )}
      <div aria-live="polite" className="mt-4 space-y-3">
        {history.data?.map((item) => (
          <div key={item.id} className="border-t border-border pt-3 text-xs">
            <div className="flex flex-wrap justify-between gap-2">
              <span className="font-medium">
                {item.mode === "scheduled" ? "Scheduled test" : "Immediate test"}
              </span>
              <span className={item.status === "failed" ? "text-destructive" : "text-success"}>
                {item.status === "pending"
                  ? "Queued for the next hourly run"
                  : item.status === "sending"
                    ? "Sending"
                    : item.status === "accepted"
                      ? "Accepted by push service"
                      : "Test failed"}
              </span>
            </div>
            <p className="text-muted-foreground mt-1">
              Requested {new Date(item.created_at).toLocaleString()}
            </p>
            {item.message && <p className="text-muted-foreground mt-1">{item.message}</p>}
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground mt-4">
        “Accepted” means the push service received the message, not that your device displayed it.
        Check your device notifications and Do Not Disturb settings. Tests never change your tasks
        or reminder timing.
      </p>
    </section>
  );
}
