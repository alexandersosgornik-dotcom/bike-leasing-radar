// src/utils/api.js
// API-Client für die Kommunikation mit dem FastAPI-Backend

const DEFAULT_API_PORT = 8000;

function resolveDefaultBaseUrl() {
  if (typeof window !== "undefined" && window.location) {
    const protocol = window.location.protocol === "http:" || window.location.protocol === "https:"
      ? window.location.protocol
      : "http:";
    const hostname = window.location.hostname || "localhost";
    return `${protocol}//${hostname}:${DEFAULT_API_PORT}`;
  }
  return `http://localhost:${DEFAULT_API_PORT}`;
}

const rawBaseUrl = import.meta.env.VITE_API_URL;
const API_BASE_URL = (rawBaseUrl && rawBaseUrl.trim()
  ? rawBaseUrl.trim()
  : resolveDefaultBaseUrl()
).replace(/\/+$/, "");

// Debug: Zeige die verwendete Backend-URL in der Konsole
console.log("🔧 Backend-URL konfiguriert:", API_BASE_URL);
console.log("🔧 VITE_API_URL aus .env:", import.meta.env.VITE_API_URL || "(nicht gesetzt)");

class ApiClient {
  constructor() {
    this.baseUrl = API_BASE_URL;
    this.token = localStorage.getItem("auth_token");
    console.log("🔧 ApiClient initialisiert mit BaseURL:", this.baseUrl);
  }

  buildUrl(endpoint = "") {
    if (/^https?:\/\//i.test(endpoint)) {
      return endpoint;
    }

    const normalizedPath = endpoint
      ? endpoint.startsWith("/") ? endpoint : `/${endpoint}`
      : "";

    return `${this.baseUrl}${normalizedPath}`;
  }

  // Token-Verwaltung
  setToken(token) {
    this.token = token;
    localStorage.setItem("auth_token", token);
  }

  getToken() {
    return this.token || localStorage.getItem("auth_token");
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem("auth_token");
  }

  // Generische Request-Methode
  async request(endpoint, options = {}) {
    const url = this.buildUrl(endpoint);
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    // Token hinzufügen, falls vorhanden
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    try {
      // Timeout für Requests (30 Sekunden)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      
      const response = await fetch(url, {
        ...config,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      // Token abgelaufen oder ungültig
      if (response.status === 401) {
        this.clearToken();
        throw new Error("Unauthorized - Please login again");
      }

      // Für DELETE-Requests ohne Content
      if (response.status === 204) {
        return null;
      }

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { detail: `HTTP Error ${response.status}: ${response.statusText}` };
        }
        const errorMessage = errorData.detail || errorData.message || `HTTP Error ${response.status}`;
        const error = new Error(errorMessage);
        error.status = response.status;
        error.data = errorData;
        throw error;
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      if (error.name === 'AbortError') {
        const timeoutError = new Error("Request timeout - Backend antwortet nicht");
        timeoutError.status = 0;
        throw timeoutError;
      }
      if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError') || error.name === 'TypeError') {
        // Detailliertere Fehlerinformationen
        const isCorsError = error.message?.includes('CORS') || error.message?.includes('Access-Control');
        const errorMsg = isCorsError 
          ? `CORS-Fehler beim Zugriff auf ${url}. Das Backend blockiert die Anfrage.`
          : `Backend nicht erreichbar unter ${url}. Fehler: ${error.message}`;
        
        const networkError = new Error(errorMsg + ` Prüfen Sie: 1) Backend läuft, 2) Backend hört auf 0.0.0.0:8000 (nicht nur localhost), 3) Firewall blockiert Port 8000 nicht.`);
        networkError.status = 0;
        networkError.url = url;
        networkError.isCors = isCorsError;
        console.error("❌ Backend-Verbindungsfehler:", {
          url: url,
          error: error.message,
          errorName: error.name,
          configuredBaseUrl: this.baseUrl,
          isCorsError: isCorsError,
          stack: error.stack
        });
        throw networkError;
      }
      throw error;
    }
  }

  // GET Request
  async get(endpoint) {
    return this.request(endpoint, { method: "GET" });
  }

  // POST Request
  async post(endpoint, data) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  // PUT Request
  async put(endpoint, data) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // DELETE Request
  async delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  }

  // ===== Authentifizierung =====

  async loginSimple(employeeId) {
    const data = await this.post("/auth/login-simple", { employee_id: employeeId });
    this.setToken(data.access_token);
    return data;
  }

  async login(employeeId, password) {
    const formData = new URLSearchParams();
    formData.append("username", employeeId);
    formData.append("password", password);

    const response = await fetch(this.buildUrl("/auth/token"), {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Login failed");
    }

    const data = await response.json();
    this.setToken(data.access_token);
    return data;
  }

  async register(employeeId, password, isAdmin = false) {
    return this.post("/auth/register", {
      employee_id: employeeId,
      password,
      is_admin: isAdmin,
    });
  }

  // ===== Datensätze =====

  async getDatasets() {
    return this.get("/data/");
  }

  async createDataset(datasetPayload) {
    return this.post("/data/", datasetPayload);
  }

  async lockDataset(datasetId) {
    return this.post(`/data/${datasetId}/lock`);
  }

  async unlockDataset(datasetId) {
    return this.post(`/data/${datasetId}/unlock`);
  }

  async updateDataset(datasetId, data) {
    return this.put(`/data/${datasetId}`, data);
  }

  async deleteDataset(datasetId) {
    return this.delete(`/data/${datasetId}`);
  }

  // ===== Admin =====

  async getEmployeeStatus() {
    return this.get("/admin/status");
  }

  async getAllDatasets() {
    return this.get("/admin/datasets");
  }

  async getWeeklyStats() {
    return this.get("/admin/stats/weekly");
  }

  async getMonthlyStats() {
    return this.get("/admin/stats/monthly");
  }

  // ===== Benutzerverwaltung =====

  async getUsers() {
    return this.get("/admin/users");
  }

  async createUser(userData) {
    return this.post("/admin/users", userData);
  }

  async updateUser(userId, userData) {
    return this.put(`/admin/users/${userId}`, userData);
  }

  async deleteUser(userId) {
    return this.delete(`/admin/users/${userId}`);
  }

  // ===== Kalender =====

  async getCalendarEvents(timeMin, timeMax, maxResults = 250) {
    const params = new URLSearchParams();
    if (timeMin) params.append("time_min", timeMin.toISOString());
    if (timeMax) params.append("time_max", timeMax.toISOString());
    params.append("max_results", maxResults.toString());
    return this.get(`/calendar/events?${params.toString()}`);
  }

  async getUpcomingEvents(days = 7) {
    return this.get(`/calendar/events/upcoming?days=${days}`);
  }

  async createCalendarEvent(eventData) {
    return this.post("/calendar/events", eventData);
  }

  async updateCalendarEvent(eventId, eventData) {
    return this.put(`/calendar/events/${eventId}`, eventData);
  }

  async deleteCalendarEvent(eventId) {
    return this.delete(`/calendar/events/${eventId}`);
  }

  // ===== Health Check =====

  async healthCheck() {
    return this.get("/api/health");
  }
}

// Singleton-Instanz exportieren
export const api = new ApiClient();

// Auch die Klasse exportieren für Tests
export default ApiClient;
