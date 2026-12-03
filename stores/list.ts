import { create } from "zustand";

import { Data, Filter } from "@/lib/types";

interface State {
  loading: boolean;
  refreshCount: number;
  data: Data;
  error: string | null;
  filter: Filter;
  setLoading: (_state: boolean) => void;
  setData: (_data: Data) => void;
  setError: (_error: string | null) => void;
  setFilter: (_filter: Filter) => void;
  setCity: (_city: string | null) => void;
  fetchData: () => Promise<void>;
}

// Aynı anda birden fazla isteğin (ör. art arda tıklama) çalışmasını engeller.
let inFlight: AbortController | null = null;

const store = create<State>((set, get) => ({
  loading: true,
  refreshCount: 0,
  data: { lastUpdate: "", data: [] },
  error: null,
  filter: { hide: 2 },
  setLoading: state => set(() => ({ loading: state })),
  setData: data => set(() => ({ data })),
  setError: error => set(() => ({ error })),
  setFilter: filter =>
    set(state => ({ filter: { ...state.filter, ...filter } })),
  setCity: city => set(state => ({ filter: { ...state.filter, city } })),
  fetchData: async () => {
    if (inFlight) return;

    const controller = new AbortController();
    inFlight = controller;

    const { setLoading, setData, setError } = get();

    try {
      setLoading(true);
      setError(null);
      // Yenilenen satırları yeniden mount ederek giriş animasyonunun her
      // yenilemede oynatılmasını sağlar.
      set(state => ({ refreshCount: state.refreshCount + 1 }));

      const res = await fetch("/api", { signal: controller.signal });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? `API HTTP ${res.status}`);
      }

      const data = (await res.json()) as Data;
      setData(data);
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        // Son başarılı veri korunur; hata yalnızca ekranda gösterilir.
        setError("AFAD verisi alınamadı.");
        // eslint-disable-next-line no-console
        console.error(error);
      }
    } finally {
      inFlight = null;
      setLoading(false);
    }
  }
}));

export default store;
