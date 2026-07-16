'use client';

import { useState } from 'react';
import { LogIn, UserPlus, Eye, EyeOff } from 'lucide-react';
import { authApi } from '@/lib/api-client';

interface AuthPageProps {
  onSuccess: () => void;
}

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    if (!nickname.trim() || !password) {
      setError('请填写所有必填项');
      return;
    }
    if (mode === 'register' && !city.trim()) {
      setError('请填写城市');
      return;
    }
    if (password.length < 6) {
      setError('密码至少需要6个字符');
      return;
    }

    setLoading(true);
    try {
      const params = { nickname: nickname.trim(), city: city.trim(), password };
      const result = mode === 'login'
        ? await authApi.login(params)
        : await authApi.register(params);
      if (result.error) { setError(result.error); setLoading(false); return; }
      if (result.data?.token) {
        const { setToken } = await import('@/lib/api-client');
        setToken(result.data.token);
        onSuccess();
      }
    } catch {
      setError('网络错误，请稍后重试');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-sm">
        {/* 品牌 */}
        <div className="text-center mb-8">
          <span className="text-4xl">🌱</span>
          <h1 className="text-2xl font-bold text-stone-900 mt-2">星芽</h1>
          <p className="text-sm text-stone-400 mt-1">
            {mode === 'login' ? '欢迎回来' : '加入守望社区'}
          </p>
        </div>

        {/* 表单 */}
        <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4 shadow-sm">
          {/* 模式切换 */}
          <div className="flex bg-stone-100 rounded-xl p-1">
            {[
              { key: 'login' as const, label: '登录', icon: LogIn },
              { key: 'register' as const, label: '注册', icon: UserPlus },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => { setMode(key); setError(''); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  mode === key ? 'bg-white text-emerald-700 shadow-sm' : 'text-stone-500'
                }`}
                type="button"
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* 昵称 */}
          <div>
            <label className="text-xs font-medium text-stone-600 block mb-1">昵称</label>
            <input
              value={nickname}
              onChange={e => setNickname(e.target.value)}
              placeholder="给自己起一个名字"
              className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm
                         focus:outline-none focus:ring-2 focus:ring-emerald-200"
              autoComplete="username"
            />
          </div>

          {/* 城市（仅注册） */}
          {mode === 'register' && (
            <div>
              <label className="text-xs font-medium text-stone-600 block mb-1">城市</label>
              <input
                value={city}
                onChange={e => setCity(e.target.value)}
                placeholder="你所在的城市"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>
          )}

          {/* 密码 */}
          <div>
            <label className="text-xs font-medium text-stone-600 block mb-1">密码</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                placeholder="至少6个字符"
                className="w-full px-3 py-2.5 pr-10 rounded-xl border border-stone-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-emerald-200"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              />
              <button
                onClick={() => setShowPw(!showPw)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400"
                type="button"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 错误 */}
          {error && (
            <div className="bg-red-50 rounded-xl border border-red-100 p-3">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* 提交 */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3 bg-emerald-500 text-white rounded-xl font-medium
                       hover:bg-emerald-600 disabled:opacity-40 transition-all text-sm"
            type="button"
          >
            {loading ? '请稍候…' : mode === 'login' ? '登录' : '创建账号'}
          </button>
        </div>

        <p className="text-xs text-stone-400 text-center mt-4">
          登录即表示你同意友善交流，不发布商业广告和歧视性言论。
        </p>
      </div>
    </div>
  );
}
