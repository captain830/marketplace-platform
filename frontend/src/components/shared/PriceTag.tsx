export function PriceTag({
  price,
  compareAt,
  currency = 'KES',
}: {
  price: number;
  compareAt?: number | null;
  currency?: string;
}) {
  const fmt = (n: number) =>
    new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(n);

  const discount =
    compareAt && compareAt > price
      ? Math.round(((compareAt - price) / compareAt) * 100)
      : null;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="font-semibold text-foreground">{fmt(price)}</span>
      {compareAt && compareAt > price && (
        <>
          <span className="text-xs text-muted-foreground line-through">
            {fmt(compareAt)}
          </span>
          <span className="text-xs font-medium text-destructive">
            -{discount}%
          </span>
        </>
      )}
    </div>
  );
}