/** Reminders repeat every six hours and exclude completed or future tasks. */
export function reminderDue(task:{done:boolean;date:string;created_at:string},today:string,now:number,lastSent:number|null):boolean {
 if(task.done||task.date>today)return false;
 const last=lastSent??Date.parse(task.created_at);
 return Number.isFinite(last)&&now-last>=6*60*60*1000;
}
