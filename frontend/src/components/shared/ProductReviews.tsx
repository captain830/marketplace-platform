import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { getProductReviews, createReview } from '../../api/reviews';
import { useAuth } from '../../hooks/useAuth';

export function ProductReviews({ productId }: { productId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', productId],
    queryFn: () => getProductReviews(productId),
  });

  const submitMut = useMutation({
    mutationFn: () =>
      createReview({ product_id: productId, rating, title, comment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reviews', productId] });
      qc.invalidateQueries({ queryKey: ['product'] });
      toast.success('Review posted');
      setTitle('');
      setComment('');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold mb-4">
        Customer Reviews ({reviews.length})
      </h2>

      {reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground mb-6">No reviews yet. Be the first!</p>
      ) : (
        <div className="space-y-3 mb-6">
          {reviews.map((r) => (
            <div key={r.id} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      size={14}
                      className={i <= r.rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40'}
                    />
                  ))}
                </div>
                {r.is_verified_purchase && (
                  <span className="text-[10px] bg-success/10 text-success px-2 py-0.5 rounded-full">
                    Verified purchase
                  </span>
                )}
              </div>
              {r.title && <div className="font-medium text-sm">{r.title}</div>}
              {r.comment && <p className="text-sm text-muted-foreground mt-1">{r.comment}</p>}
              <div className="text-xs text-muted-foreground mt-2">
                {r.user?.full_name ?? 'Anonymous'} · {new Date(r.created_at).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}

      {user && (
        <div className="bg-card border border-border rounded-lg p-4">
          <h3 className="font-semibold mb-3">Write a review</h3>
          <div className="flex items-center gap-1 mb-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} onClick={() => setRating(i)}>
                <Star
                  size={22}
                  className={i <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground/40'}
                />
              </button>
            ))}
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Review title (optional)"
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm mb-2"
          />
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            className="w-full border border-border rounded-md px-3 py-2 bg-background text-sm mb-2"
          />
          <button
            onClick={() => submitMut.mutate()}
            disabled={submitMut.isPending}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-60"
          >
            {submitMut.isPending ? 'Posting...' : 'Post review'}
          </button>
        </div>
      )}
    </section>
  );
}