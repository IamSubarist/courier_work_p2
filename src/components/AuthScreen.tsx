import { useState } from 'react';
import { Truck, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthScreenProps {
  onContinueOffline: () => void;
}

export function AuthScreen({ onContinueOffline }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) throw signUpErr;
        if (!data.session) {
          setInfo(
            'Аккаунт создан! Если включено подтверждение почты, перейдите по ссылке из письма, затем войдите.'
          );
          setMode('login');
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ошибка авторизации';
      if (message.includes('Invalid login credentials')) {
        setError('Неверный email или пароль.');
      } else if (message.includes('Password should be at least')) {
        setError('Пароль должен содержать минимум 6 символов.');
      } else if (message.includes('User already registered')) {
        setError('Пользователь с таким email уже зарегистрирован.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-none">
              КурьерПро
            </h1>
            <p className="text-xs text-[var(--ink-secondary)] mt-1">
              Облачная синхронизация смен между ПК и телефоном
            </p>
          </div>
        </div>

        <div className="panel-surface rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-recessed)]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`btn-tactile py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'login'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`btn-tactile py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'register'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Регистрация
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl text-base sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                Пароль
              </label>
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                className="w-full px-3.5 py-2.5 rounded-xl text-base sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[var(--cost-soft)] text-[var(--cost)] text-xs font-medium">
                {error}
              </div>
            )}

            {info && (
              <div className="p-3 rounded-xl bg-[var(--profit-soft)] text-[var(--profit)] text-xs font-medium">
                {info}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-[var(--border-subtle)] text-center">
            <button
              type="button"
              onClick={onContinueOffline}
              className="text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Продолжить локально без облака (IndexedDB)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
