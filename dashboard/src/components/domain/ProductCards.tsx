import { ExternalLink } from 'lucide-react';
import type { SuggestedProduct } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { formatPrice, isLink } from '@/lib/products';
import { ProductImage } from '@/features/products/shared';

/** What the customer saw under a reply: the products it suggested, with picture, price and link. */
export function ProductCards({ products, align = 'start' }: { products?: SuggestedProduct[]; align?: 'start' | 'end' }) {
  if (!products?.length) return null;
  return (
    <ul aria-label="Suggested products" className={cn('flex w-full max-w-[640px] flex-wrap gap-2', align === 'end' && 'justify-end')}>
      {products.map((p, i) => {
        const linked = Boolean(p.url) && isLink(p.url!);
        const Card = linked ? 'a' : 'div';
        const price = p.price ? `${formatPrice(p.price, p.currency ?? '')}${p.price_max ? ` – ${formatPrice(p.price_max, p.currency ?? '')}` : ''}` : '';
        return (
          <li key={`${p.url ?? p.name}-${i}`} className="w-full max-w-[280px]">
            <Card
              {...(linked && { href: p.url, target: '_blank', rel: 'noreferrer' })}
              className={cn('flex h-full items-start gap-2.5 rounded-[12px] border border-line bg-surface p-2 text-xs', linked && 'hover:border-brand/40')}
            >
              <ProductImage src={p.image_url} name="" size={56} />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="line-clamp-2 font-semibold text-ink">{p.name}</span>
                {(price || p.in_stock === false) && (
                  <span className="text-ink-muted">
                    {price}
                    {p.in_stock === false && <span className="text-danger">{price && ' · '}Out of stock</span>}
                  </span>
                )}
                {p.description && <span className="line-clamp-2 text-ink-faint">{p.description}</span>}
              </span>
              {linked && <ExternalLink className="size-3 shrink-0 text-ink-faint" aria-hidden />}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
