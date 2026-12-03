import { DateTime } from "luxon";

import { type DataByDay, type Filter, Item, type ItemProps } from "@/lib/types";

const DATE_OPTIONS = {
  zone: "Europe/Istanbul",
  locale: "tr"
} as const;

/**
 * Ham AFAD kayıtlarını `Item` nesnelerine dönüştürür. Önceki yanıttaki
 * değişmemiş kayıtlar korunur; böylece `React.memo` yenileme sırasında satırı
 * tekrar render etmez.
 */
export function createItems(
  rows: ItemProps[],
  previousItems: ReadonlyMap<number, Item> = new Map()
): Item[] {
  return rows.map(row => {
    const previousItem = previousItems.get(row.id);

    if (previousItem && hasSameData(previousItem, row)) return previousItem;

    const date = DateTime.fromISO(row.date, DATE_OPTIONS).plus({ hours: 3 });

    return new Item({ ...row, date: date.toISO() }, row.date);
  });
}

function hasSameData(item: Item, row: ItemProps): boolean {
  return (
    item.sourceDate === row.date &&
    item.depth === row.depth &&
    item.latitude === row.latitude &&
    item.longitude === row.longitude &&
    item.magnitude === row.magnitude &&
    item.location === row.location &&
    item.province === row.province &&
    item.district === row.district &&
    item.neighborhood === row.neighborhood &&
    item.type === row.type
  );
}

/** Depremleri güne göre gruplar ve aktif filtreyi uygular. */
export function groupByDay(items: Item[], filter: Filter): DataByDay {
  const groups: DataByDay = {};

  for (const item of items) {
    if (item.magnitude < filter.hide) continue;

    const city = item.province || item.location;
    if (filter.city && city !== filter.city) continue;

    const day = groups[item.dayKey];

    if (day) {
      day.push(item);
    } else {
      groups[item.dayKey] = [item];
    }
  }

  return groups;
}
