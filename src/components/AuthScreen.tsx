import { useState } from 'react';
import { Button, Input, Segmented } from 'antd';
import { ArrowRight, HardDrive, Lock, Mail, Truck } from 'lucide-react';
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
    <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-8 relative overflow-hidden">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, var(--accent-soft), transparent 45%), radial-gradient(circle at 80% 80%, var(--profit-soft), transparent 45%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[400px] space-y-6">
        {/* Centered Brand Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center shadow-sm">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] leading-none">
              КурьерПро
            </h1>
            <p className="text-xs font-medium text-[var(--ink-secondary)] mt-1.5">
              Учёт смен, расходов и синхронизация между устройствами
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="panel-surface rounded-2xl p-5 sm:p-6">
          <Segmented<'login' | 'register'>
            size="large"
            block
            value={mode}
            onChange={(val) => {
              setMode(val);
              setError(null);
              setInfo(null);
            }}
            options={[
              { label: 'Вход', value: 'login' },
              { label: 'Регистрация', value: 'register' },
            ]}
            className="!mb-5"
          />

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Email
              </label>
              <Input
                size="large"
                variant="filled"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                prefix={<Mail className="w-4 h-4 text-[var(--ink-muted)] mr-0.5" />}
                placeholder="name@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Пароль
              </label>
              <Input.Password
                size="large"
                variant="filled"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                prefix={<Lock className="w-4 h-4 text-[var(--ink-muted)] mr-0.5" />}
                placeholder="Минимум 6 символов"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[var(--cost-soft)] text-[var(--cost)] text-xs font-medium leading-relaxed">
                {error}
              </div>
            )}

            {info && (
              <div className="p-3 rounded-xl bg-[var(--profit-soft)] text-[var(--profit)] text-xs font-medium leading-relaxed">
                {info}
              </div>
            )}

            <div className="pt-1">
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={loading}
                icon={!loading ? <ArrowRight className="w-4 h-4" /> : undefined}
                iconPlacement="end"
                className="!font-semibold !shadow-none"
              >
                {mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт'}
              </Button>
            </div>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-[11px] font-medium text-[var(--ink-muted)] uppercase tracking-wider">
              или
            </span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <Button
            size="large"
            type="text"
            block
            onClick={onContinueOffline}
            icon={<HardDrive className="w-4 h-4 text-[var(--ink-secondary)]" />}
            className="!font-semibold !bg-[var(--bg-recessed)] !text-[var(--ink-primary)] !border-0"
          >
            Продолжить локально (без облака)
          </Button>
        </div>
      </div>
    </div>
  );
}
