import { create, AxiosError, AxiosInstance } from "axios";
import { API_CONFIG, DB_SHEETS, SheetName } from "@/constants/api";
import { ApiResponse } from "@/types";
import { STRINGS } from "@/constants/strings";

// Create central Axios instance
export const apiClient: AxiosInstance = create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT_MS,
  headers: {
    "Content-Type": "text/plain;charset=utf-8", // Google Apps Script handles text/plain with JSON body smoothly without CORS preflight issues
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  },
);

// Response interceptor for centralized error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error: AxiosError) => {
    let message: string = STRINGS.networkError;
    if (error.response) {
      message = `خطأ من الخادم (${error.response.status}): يرجى إعادة المحاولة`;
    } else if (error.code === "ECONNABORTED") {
      message = "انتهت مهلة الاتصال بالخادم. يرجى التحقق من سرعة الإنترنت.";
    }
    return Promise.reject(new Error(message));
  },
);

/**
 * Fetch records from a Google Sheet
 */
export const fetchSheet = async <T>(
  sheetName: SheetName | string,
): Promise<T[]> => {
  try {
    const response = await apiClient.get<ApiResponse<T[]>>("", {
      params: { sheet: sheetName },
    });

    if (
      response.data &&
      response.data.success &&
      Array.isArray(response.data.data)
    ) {
      return response.data.data;
    }

    // Sometimes Apps Script returns raw array directly
    if (Array.isArray(response.data)) {
      return response.data as unknown as T[];
    }

    return [];
  } catch (error) {
    console.error(`[API] Error fetching sheet ${sheetName}:`, error);
    throw error;
  }
};

/**
 * Post or upsert a record in a Google Sheet
 */
export const postSheet = async <T, R = T>(
  sheetName: SheetName | string,
  data: T,
): Promise<ApiResponse<R>> => {
  try {
    const payload = JSON.stringify({
      sheet: sheetName,
      data: data,
    });

    const response = await apiClient.post<ApiResponse<R>>("", payload);

    if (response.data) {
      return response.data;
    }

    return { success: true };
  } catch (error) {
    console.error(`[API] Error posting to sheet ${sheetName}:`, error);
    throw error;
  }
};

/**
 * Delete a record from a Google Sheet by ID
 */
export const deleteSheet = async <R = unknown>(
  sheetName: SheetName | string,
  id: string | number,
): Promise<ApiResponse<R>> => {
  try {
    const payload = JSON.stringify({
      action: "delete",
      sheet: sheetName,
      id: id,
      data: { id: id },
    });

    const response = await apiClient.post<ApiResponse<R>>("", payload);

    if (response.data) {
      return response.data;
    }

    return { success: true };
  } catch (error) {
    console.error(`[API] Error deleting from sheet ${sheetName}:`, error);
    throw error;
  }
};

// Aliases for compatibility
export const upsertSheet = postSheet;
export { DB_SHEETS };
