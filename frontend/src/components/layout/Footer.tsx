import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-16">
      <div className="container py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div>
          <h4 className="font-bold text-primary mb-3">Marketplace</h4>
          <p className="text-muted-foreground">
            Discover products from trusted vendors across Kenya.
          </p>
        </div>
        <div>
          <h5 className="font-medium mb-3">Shop</h5>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link to="/products" className="hover:text-primary">All products</Link></li>
            <li><Link to="/products?sort=popular" className="hover:text-primary">Popular</Link></li>
            <li><Link to="/products?featured=true" className="hover:text-primary">Featured</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="font-medium mb-3">Account</h5>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link to="/login" className="hover:text-primary">Sign in</Link></li>
            <li><Link to="/register" className="hover:text-primary">Create account</Link></li>
            <li><Link to="/wishlist" className="hover:text-primary">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="font-medium mb-3">Support</h5>
          <p className="text-muted-foreground">support@marketplace.co.ke</p>
          <p className="text-muted-foreground">+254 700 000 000</p>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Marketplace. All rights reserved.
      </div>
    </footer>
  );
}