import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { localDateString } from "@/lib/localDate";

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay(); // 0=Sun
}

function fmt(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAY_LABELS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

export default function SubmissionsCalendar({ submissions, selectedDate, onSelectDate }) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  // Build a map: dateStr -> array of submissions
  const subsByDate = {};
  submissions.forEach((s) => {
    if (!subsByDate[s.date]) subsByDate[s.date] = [];
    subsByDate[s.date].push(s);
  });

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const todayStr = localDateString(today);

  // Build calendar grid cells
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Submission Calendar</CardTitle>
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-1 rounded-lg hover:bg-slate-100 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-bold text-sm w-32 text-center">{MONTH_NAMES[viewMonth]} {viewYear}</span>
            <button onClick={nextMonth} className="p-1 rounded-lg hover:bg-slate-100 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
        {/* Legend */}
        <div className="flex gap-3 text-xs text-slate-500 mt-1">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-500 inline-block" /> Has submissions</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-slate-200 inline-block" /> No data</span>
        </div>
      </CardHeader>
      <CardContent>
        {/* Day labels */}
        <div className="grid grid-cols-7 mb-1">
          {DAY_LABELS.map((d) => (
            <div key={d} className="text-center text-xs font-semibold text-slate-400 py-1">{d}</div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;

            const dateStr = fmt(viewYear, viewMonth, day);
            const subs = subsByDate[dateStr] || [];
            const hasData = subs.length > 0;
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const isFuture = dateStr > todayStr;

            // Count statuses
            const green = subs.filter(s => s.status === "Green").length;
            const yellow = subs.filter(s => s.status === "Yellow").length;
            const red = subs.filter(s => s.status === "Red").length;

            return (
              <button
                key={dateStr}
                onClick={() => !isFuture && onSelectDate(isSelected ? null : dateStr)}
                disabled={isFuture}
                className={`
                  relative rounded-lg p-1 min-h-[52px] flex flex-col items-center transition-all border-2
                  ${isFuture ? "opacity-30 cursor-not-allowed border-transparent" : "cursor-pointer hover:shadow-md"}
                  ${isSelected ? "border-black bg-black text-white" : isToday ? "border-black border-2" : "border-transparent"}
                  ${!isSelected && hasData ? "bg-green-50" : !isSelected ? "bg-slate-50" : ""}
                `}
              >
                <span className={`text-xs font-bold mb-1 ${isSelected ? "text-white" : isToday ? "text-black" : "text-slate-700"}`}>
                  {day}
                </span>
                {hasData && (
                  <div className="flex gap-0.5 flex-wrap justify-center">
                    {green > 0 && <span className="w-2 h-2 rounded-full bg-green-500" title={`${green} green`} />}
                    {yellow > 0 && <span className="w-2 h-2 rounded-full bg-amber-400" title={`${yellow} yellow`} />}
                    {red > 0 && <span className="w-2 h-2 rounded-full bg-red-400" title={`${red} red`} />}
                  </div>
                )}
                {hasData && (
                  <span className={`text-[10px] font-semibold mt-0.5 ${isSelected ? "text-white" : "text-green-700"}`}>
                    {subs.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {selectedDate && (
          <div className="mt-3 text-xs text-center text-slate-500">
            Showing submissions for <strong>{selectedDate}</strong> —{" "}
            <button className="underline text-slate-700 font-semibold" onClick={() => onSelectDate(null)}>
              Clear filter
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}