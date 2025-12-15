// src/components/CalendarView.jsx
import React, { useState, useEffect } from "react";
import { api } from "../utils/api";

export function CalendarView({ onEventClick, onDateClick }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month"); // "month" or "week"

  useEffect(() => {
    loadEvents();
  }, [currentDate, view]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const start = new Date(currentDate);
      const end = new Date(currentDate);

      if (view === "month") {
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        end.setMonth(end.getMonth() + 1);
        end.setDate(0);
        end.setHours(23, 59, 59, 999);
      } else {
        // Week view
        const day = start.getDay();
        start.setDate(start.getDate() - day);
        start.setHours(0, 0, 0, 0);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
      }

      const data = await api.getCalendarEvents(start, end);
      console.log("📅 Kalender-Events geladen:", data);
      console.log("📅 Anzahl Events:", data?.length || 0);
      console.log("📅 Zeitbereich:", {
        start: start.toISOString(),
        end: end.toISOString(),
        startLocal: start.toLocaleString("de-DE"),
        endLocal: end.toLocaleString("de-DE")
      });
      if (data && data.length > 0) {
        console.log("📅 Event-Details:", data.map(e => ({
          id: e.id,
          title: e.title,
          start: e.start,
          startParsed: new Date(e.start).toLocaleString("de-DE")
        })));
      }
      setEvents(data || []);
    } catch (err) {
      console.error("Fehler beim Laden der Kalender-Events:", err);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const navigateWeek = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + direction * 7);
    setCurrentDate(newDate);
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Leere Zellen für Tage vor dem ersten Tag des Monats
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Tage des Monats
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getWeekDays = () => {
    const start = new Date(currentDate);
    const day = start.getDay();
    start.setDate(start.getDate() - day);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const getEventsForDate = (date) => {
    if (!date) return [];
    // Verwende lokale Datums-Vergleiche statt ISO-String (vermeidet Zeitzonen-Verschiebungen)
    const dateYear = date.getFullYear();
    const dateMonth = date.getMonth();
    const dateDay = date.getDate();
    
    return events.filter(event => {
      const eventStart = new Date(event.start);
      // Vergleiche Jahr, Monat und Tag in lokaler Zeit
      return (
        eventStart.getFullYear() === dateYear &&
        eventStart.getMonth() === dateMonth &&
        eventStart.getDate() === dateDay
      );
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-content" style={{ textAlign: "center", padding: "40px" }}>
          <p>Kalender wird geladen...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              className="btn btn-sm"
              onClick={() => view === "month" ? navigateMonth(-1) : navigateWeek(-1)}
            >
              ←
            </button>
            <h3 style={{ margin: 0, minWidth: "200px", textAlign: "center" }}>
              {view === "month" 
                ? currentDate.toLocaleDateString("de-DE", { month: "long", year: "numeric" })
                : `Woche ${formatDate(getWeekDays()[0])} - ${formatDate(getWeekDays()[6])}`
              }
            </h3>
            <button
              className="btn btn-sm"
              onClick={() => view === "month" ? navigateMonth(1) : navigateWeek(1)}
            >
              →
            </button>
            <button
              className="btn btn-sm"
              onClick={() => setCurrentDate(new Date())}
            >
              Heute
            </button>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              className={`btn btn-sm ${view === "month" ? "btn-primary" : ""}`}
              onClick={() => setView("month")}
            >
              Monat
            </button>
            <button
              className={`btn btn-sm ${view === "week" ? "btn-primary" : ""}`}
              onClick={() => setView("week")}
            >
              Woche
            </button>
          </div>
        </div>
      </div>
      <div className="card-content">
        {view === "month" ? (
          <div className="calendar-month-view">
            <div className="calendar-weekdays">
              {["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"].map(day => (
                <div key={day} className="calendar-weekday">{day}</div>
              ))}
            </div>
            <div className="calendar-days">
              {getDaysInMonth().map((date, index) => {
                const dayEvents = getEventsForDate(date);
                const isToday = date && date.toDateString() === new Date().toDateString();
                
                return (
                  <div
                    key={index}
                    className={`calendar-day ${!date ? "calendar-day-empty" : ""} ${isToday ? "calendar-day-today" : ""}`}
                    onClick={() => date && onDateClick && onDateClick(date)}
                  >
                    {date && (
                      <>
                        <div className="calendar-day-number">{date.getDate()}</div>
                        <div className={`calendar-day-events ${dayEvents.length > 3 ? 'calendar-day-events-scrollable' : ''}`}>
                          {dayEvents.map(event => (
                            <div
                              key={event.id}
                              className="calendar-event"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEventClick && onEventClick(event);
                              }}
                              title={`${event.title} - ${formatTime(event.start)}`}
                            >
                              <span className="calendar-event-time">{formatTime(event.start)}</span>
                              <span className="calendar-event-title">{event.title}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="calendar-week-view">
            <div className="calendar-week-header">
              <div className="calendar-time-column"></div>
              {getWeekDays().map((date, index) => {
                const isToday = date.toDateString() === new Date().toDateString();
                return (
                  <div
                    key={index}
                    className={`calendar-week-day-header ${isToday ? "calendar-day-today" : ""}`}
                  >
                    <div className="calendar-week-day-name">
                      {date.toLocaleDateString("de-DE", { weekday: "short" })}
                    </div>
                    <div className="calendar-week-day-number">{date.getDate()}</div>
                  </div>
                );
              })}
            </div>
            <div className="calendar-week-body">
              {Array.from({ length: 24 }, (_, hour) => (
                <div key={hour} className="calendar-week-hour-row">
                  <div className="calendar-time-column">
                    {hour.toString().padStart(2, "0")}:00
                  </div>
                  {getWeekDays().map((date, dayIndex) => {
                    const hourEvents = events.filter(event => {
                      const eventDate = new Date(event.start);
                      // Vergleiche Datum und Stunde in lokaler Zeit
                      return (
                        eventDate.getFullYear() === date.getFullYear() &&
                        eventDate.getMonth() === date.getMonth() &&
                        eventDate.getDate() === date.getDate() &&
                        eventDate.getHours() === hour
                      );
                    });
                    
                    return (
                      <div
                        key={dayIndex}
                        className="calendar-week-hour-cell"
                        onClick={() => {
                          const clickDate = new Date(date);
                          clickDate.setHours(hour, 0, 0, 0);
                          onDateClick && onDateClick(clickDate);
                        }}
                      >
                        {hourEvents.map(event => (
                          <div
                            key={event.id}
                            className="calendar-week-event"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick && onEventClick(event);
                            }}
                            title={event.title}
                          >
                            {formatTime(event.start)} {event.title}
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

