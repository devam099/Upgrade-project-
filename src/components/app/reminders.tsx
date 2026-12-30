import { reminderDue } from "@/lib/reminder-rules";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useBundle } from "@/lib/store";
import { toDateStr } from "@/lib/upgrade";
import { toast } from "sonner";
export function Reminders() {
  const data = useBundle();
  const q = useQueryClient();
  useEffect(() => {
    let currentDay = toDateStr(new Date());
    function check() {
      const today = toDateStr(new Date());
      if (today !== currentDay) {
        currentDay = today;
        void q.invalidateQueries({ queryKey: ["upgrade"] });
      }
      if (localStorage.getItem("upgrade-reminders") !== "true") return;
      for (const task of data.tasks) {
        const key = `upgrade-reminder-${task.id}-${task.date}`;
        const stored = localStorage.getItem(key);
        if (!reminderDue(task, today, Date.now(), stored ? Number(stored) : null)) continue;
        localStorage.setItem(key, String(Date.now()));
        const message = `Time for ${task.title}`;
        toast(message, {
          description: "A little step toward your goals.",
          action: task.app_url
            ? {
                label: "Open session",
                onClick: () => window.open(task.app_url ?? "", "_blank", "noopener,noreferrer"),
              }
            : undefined,
        });
        if ("Notification" in window && Notification.permission === "granted") {
          const notification = new Notification("Upgrade", { body: message });
          notification.addEventListener("error", () =>
            toast.error("Could not display the reminder."),
          );
        }
      }
    }
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, [data.tasks, q]);
  return null;
}
