"use client";

import { DateTime } from "luxon";
import { useEffect, useMemo, useRef } from "react";

import Day from "@/components/day";
import Filter from "@/components/filter";
import Row from "@/components/row";
import RowSkeleton from "@/components/row-skeleton";
import { createItems, groupByDay } from "@/lib/items";
import type { Item } from "@/lib/types";
import store from "@/stores/list";

const MAX_SKELETON_ROWS = 10;

export default function List() {
  const fetchData = store(state => state.fetchData);
  const setFilter = store(state => state.setFilter);
  const filter = store(state => state.filter);
  const loading = store(state => state.loading);
  const refreshCount = store(state => state.refreshCount);
  const error = store(state => state.error);
  const data = store(state => state.data.data);
  const itemCache = useRef<ReadonlyMap<number, Item>>(new Map());

  // Değişmemiş kayıtların nesne kimliğini korur. Bu, yenilemelerde memo'lanmış
  // satırların render edilmesini önler.
  const items = useMemo(() => {
    const nextItems = createItems(data, itemCache.current);
    itemCache.current = new Map(nextItems.map(item => [item.id, item]));

    return nextItems;
  }, [data]);
  const grouped = useMemo(() => groupByDay(items, filter), [items, filter]);

  const visibleRowCount = useMemo(
    () =>
      Object.values(grouped).reduce((total, rows) => total + rows.length, 0),
    [grouped]
  );

  // İlk yüklemede varsayılan iskeletler gösterilir; yenilemede mevcut satır
  // sayısından fazla iskelet çizilmez.
  const skeletonCount =
    data.length === 0
      ? MAX_SKELETON_ROWS
      : Math.min(MAX_SKELETON_ROWS, visibleRowCount);

  useEffect(() => {
    const cacheFilter = localStorage.getItem("filter");

    if (cacheFilter) {
      try {
        setFilter(JSON.parse(cacheFilter));
      } catch {
        localStorage.removeItem("filter");
      }
    }

    fetchData();
  }, [fetchData, setFilter]);

  useEffect(() => {
    localStorage.setItem("filter", JSON.stringify(filter));
  }, [filter]);

  const hasData = Object.keys(grouped).length > 0;
  const isInitialLoading = loading && data.length === 0;

  return (
    <div className="pb-40">
      {isInitialLoading ? (
        <div className="max-h-[calc(100vh-10rem)] overflow-hidden">
          <Day date={DateTime.now().toISO()} />
          {Array.from({ length: skeletonCount }, (_, index) => (
            <RowSkeleton key={index} />
          ))}
        </div>
      ) : hasData ? (
        Object.entries(grouped).map(([key, rows]) => (
          <div key={key}>
            {rows.length > 0 && <Day date={key} animate />}
            {rows.map(row => (
              <Row key={`${refreshCount}-${row.id}`} item={row} />
            ))}
          </div>
        ))
      ) : error ? (
        <div className="py-20 text-center">
          <h4 className="text-lg font-medium">AFAD verisi alınamadı</h4>
          <p className="opacity-60">
            Deprem verileri şu anda alınamıyor. Lütfen biraz sonra tekrar
            deneyin.
          </p>
        </div>
      ) : (
        <div className="py-20 text-center">
          <h4 className="text-lg font-medium">Çok şükür</h4>
          <p className="opacity-60">
            Son 100 kayıtta bu büyüklükte bir deprem bulunamadı.
          </p>
        </div>
      )}

      <Filter />
    </div>
  );
}
