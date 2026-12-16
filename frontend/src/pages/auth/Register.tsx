import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { GoogleButton } from '../../components/auth/GoogleButton';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const pwStrength =
    password.length === 0
      ? 0
      : password.length < 6
      ? 1
      : password.length < 10
      ? 2
      : /[A-Z]/.test(password) && /\d/.test(password)
      ? 4
      : 3;

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][pwStrength];
  const strengthColor = ['', 'bg-destructive', 'bg-warning', 'bg-accent', 'bg-success'][pwStrength];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      await register(email, password, fullName, phone || undefined);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* LEFT — Brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-secondary via-primary to-accent text-primary-foreground relative overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-white/5 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-2 text-xl font-bold">
          <Sparkles size={22} />
          Marketplace
        </Link>

        <div className="relative space-y-6 max-w-md">
          <h2 className="text-4xl font-bold leading-tight">
            Join thousands of<br />happy shoppers.
          </h2>
          <p className="text-white/80 text-lg">
            One account, unlimited possibilities — from groceries to
            gadgets, all with buyer protection.
          </p>

          <div className="space-y-3 pt-4">
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 size={18} />
              <span>Free forever — no subscriptions</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 size={18} />
              <span>Buyer protection on every order</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 size={18} />
              <span>Save addresses & payment methods</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <CheckCircle2 size={18} />
              <span>Track all your orders in one place</span>
            </div>
          </div>
        </div>

        <div className="relative text-xs text-white/60">
          © {new Date().getFullYear()} Marketplace · Secure authentication by Supabase
        </div>
      </div>

      {/* RIGHT — Form panel */}
      <div className="flex items-center justify-center px-6 py-10 lg:px-16">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 text-center">
            <Link to="/" className="inline-flex items-center gap-2 text-xl font-bold text-primary">
              <Sparkles size={22} /> Marketplace
            </Link>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Create account</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Free forever. Takes under 30 seconds.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
              <span className="shrink-0 mt-0.5">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Full name
              </label>
              <input
                type="text"
                required
                autoComplete="name"
                placeholder="Jane Wanjiku"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Email address
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Phone number <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <input
                type="tel"
                autoComplete="tel"
                placeholder="+254 7XX XXX XXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-10 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {password && (
                <div className="mt-2">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition ${
                          i <= pwStrength ? strengthColor : 'bg-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Password strength: <span className="font-medium text-foreground">{strengthLabel}</span>
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 rounded-md font-medium hover:opacity-90 disabled:opacity-60 transition"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Creating account...' : 'Create free account'}
            </button>
          </form>

         <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
  <div className="flex-1 h-px bg-border" />
  <span>or</span>
  <div className="flex-1 h-px bg-border" />
</div>

<GoogleButton label="Sign up with Google" />

<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
  <div className="flex-1 h-px bg-border" />
  <span>Already have an account?</span>
  <div className="flex-1 h-px bg-border" />
</div>

          <Link
            to="/login"
            className="block w-full text-center border border-border py-2.5 rounded-md text-sm font-medium hover:bg-muted transition"
          >
            Sign in
          </Link>

          <p className="mt-8 text-xs text-center text-muted-foreground">
            By creating an account you agree to our{' '}
            <Link to="/terms" className="text-primary hover:underline">Terms</Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}