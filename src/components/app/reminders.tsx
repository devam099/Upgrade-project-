import {
  endOfDayReminderDue,
  reminderDue,
  taskReminderContent,
  twelveHourCheckinDue,
} from "@/lib/reminder-rules";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useBundle } from "@/lib/store";
import { toDateStr } from "@/lib/upgrade";
import { toast } from "sonner";

function notifyBrowser(title: string, body: string) {
  if ("Notification" in window && Notification.permission === "granted") {
    const notification = new Notification(title, { body });
    notification.addEventListener("error", () =>
      toast.error("Could not display the reminder."),
    );
  }
}

export function Reminders() {
  const data = useBundle();
  const q = useQueryClient();
  useEffect(() => {
    let currentDay = toDateStr(new Date());
    function check() {
      const nowDate = new Date();
      const now = nowDate.getTime();
      const today = toDateStr(nowDate);
      if (today !== currentDay) {
        currentDay = today;
        void q.invalidateQueries({ queryKey: ["upgrade"] });
      }
      if (localStorage.getItem("upgrade-reminders") !== "true") return;

      for (const task of data.tasks) {
        const key = `upgrade-reminder-${task.id}-${task.date}`;
        const stored = localStorage.getItem(key);
        if (!reminderDue(task, today, now, stored ? Number(stored) : null)) continue;
        localStorage.setItem(key, String(now));
        const content = taskReminderContent(task, today);
        toast(content.body, {
          description: content.sarcastic
            ? "Friendly roast from Upgrade."
            : "A little step toward your goals.",
          action: task.app_url
            ? {
                label: "Open session",
                onClick: () => window.open(task.app_url ?? "", "_blank", "noopener,noreferrer"),
              }
            : undefined,
        });
        notifyBrowser(content.title, content.body);
      }

      const eodKey = "upgrade-eod-reminder-day";
      const lastEodDay = localStorage.getItem(eodKey);
      if (endOfDayReminderDue(nowDate, lastEodDay, today)) {
        localStorage.setItem(eodKey, today);
        const pendingCount = data.tasks.filter((t) => t.date === today && !t.done).length;
        const body =
          pendingCount > 0
            ? `End of day check-in: you still have ${pendingCount} task${pendingCount === 1 ? "" : "s"} today. Log in and tick off what you finished!`
            : "End of day check-in: log in and tick off any tasks you completed today.";
        toast("End-of-day check-in", { description: body });
        notifyBrowser("Upgrade · End-of-day check-in", body);
      }

      const checkinKey = "upgrade-12h-checkin";
      const lastCheckin = localStorage.getItem(checkinKey);
      if (twelveHourCheckinDue(now, lastCheckin ? Number(lastCheckin) : null)) {
        localStorage.setItem(checkinKey, String(now));
        if (lastCheckin !== null) {
          const body = "12-hour check-in: add your next task or mark off what you've completed!";
          toast("Check-in reminder", { description: body });
          notifyBrowser("Upgrade", body);
        }
      }
    }
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, [data.tasks, q]);
  return null;
}
