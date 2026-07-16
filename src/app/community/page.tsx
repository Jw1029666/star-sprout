'use client';

import { useState, useEffect } from 'react';
import { Users, MessageCircle, MapPin, User, Heart } from 'lucide-react';
import type { ParentProfile } from '@/types/community';
import { getMyProfile, saveProfile, getNearbyFamilies } from '@/lib/community-storage';
import { authApi } from '@/lib/api-client';
import NearbyFamilies from '@/components/community/NearbyFamilies';
import DiscussionBoard from '@/components/community/DiscussionBoard';
import FriendsPanel from '@/components/community/FriendsPanel';
import AuthPage from '@/components/AuthPage';

type Tab = 'nearby' | 'discussion' | 'friends';

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState<Tab>('nearby');
  const [myProfile, setMyProfile] = useState<ParentProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [nickname, setNickname] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [childAgeRange, setChildAgeRange] = useState('');
  const [childDiagnosis, setChildDiagnosis] = useState('');
  const [bio, setBio] = useState('');
  const [contactPref, setContactPref] = useState('');

  useEffect(() => {
    if (authApi.isLoggedIn()) {
      setIsAuthenticated(true);
      const profile = getMyProfile();
      setMyProfile(profile);
      if (!profile) setShowSetup(true);
    }
    setAuthChecked(true);
  }, []);

  const handleSaveProfile = () => {
    if (!nickname.trim() || !city.trim()) return;
    const profile: ParentProfile = {
      id: 'me-' + Date.now().toString(36),
      nickname: nickname.trim(),
      city: city.trim(),
      district: district.trim(),
      childAgeRange: childAgeRange || '未填写',
      childDiagnosis: childDiagnosis || '未填写',
      bio: bio.trim() || '还没有介绍自己',
      contactPreference: contactPref || '平台聊天',
      createdAt: new Date().toISOString(),
    };
    saveProfile(profile);
    setMyProfile(profile);
    setShowSetup(false);
  };

  const ageRanges = ['2-4岁', '4-6岁', '6-8岁', '8-12岁', '12-16岁', '16岁以上'];
  const cities = ['北京', '上海', '广州', '深圳', '成都', '杭州', '武汉', '南京', '重庆', '其他'];

  const tabs: { key: Tab; label: string; icon: React.ElementType; emoji: string }[] = [
    { key: 'nearby', label: '附近家庭', icon: Users, emoji: '🏘️' },
    { key: 'discussion', label: '分享广场', icon: MessageCircle, emoji: '💬' },
    { key: 'friends', label: '好友', icon: Users, emoji: '👥' },
  ];

  // 未登录 → 显示登录/注册
  if (authChecked && !isAuthenticated) {
    return <AuthPage onSuccess={() => { setIsAuthenticated(true); }} />;
  }

  // 加载中
  if (!authChecked) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-pulse text-stone-400">加载中…</div></div>;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10">
      {/* 页头 */}
      <h1 className="text-2xl font-bold text-stone-900 mb-1">守望</h1>
      <p className="text-sm text-stone-400 mb-4">找到身边的同行者，你不是一个人在路上。</p>

      {/* 真实案例 */}
      <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl border border-emerald-100 p-4 mb-6">
        <p className="text-xs text-emerald-600 font-medium mb-2">🌐 在我们的身边</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="bg-white/70 rounded-xl p-3">
            <p className="text-sm text-stone-700 leading-relaxed">
              <span className="font-medium text-emerald-700">上海的"星妈下午茶"</span>
              <br /><span className="text-xs text-stone-500">四位自闭症妈妈从微信群相识，现在每周末轮流在家办下午茶，孩子一起玩，大人一起聊。三年了。</span>
            </p>
          </div>
          <div className="bg-white/70 rounded-xl p-3">
            <p className="text-sm text-stone-700 leading-relaxed">
              <span className="font-medium text-emerald-700">北京的"爸爸群"</span>
              <br /><span className="text-xs text-stone-500">十几个自闭症儿童的父亲，每月一次深夜烧烤摊聚会。不谈干预方法，只谈"你今天过得怎么样"。</span>
            </p>
          </div>
        </div>
        <p className="text-xs text-emerald-500 mt-3 italic">这些故事都从"你好，我也在这个城市"开始。</p>
      </div>

      {/* 个人档案 */}
      {myProfile && !showSetup && (
        <div className="bg-white rounded-2xl border border-stone-200 p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <User className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="font-medium text-stone-800">{myProfile.nickname}</p>
                <p className="text-xs text-stone-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {myProfile.city}{myProfile.district ? ' · ' + myProfile.district : ''}
                  {myProfile.childAgeRange !== '未填写' && ' · ' + myProfile.childAgeRange}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setNickname(myProfile.nickname);
                setCity(myProfile.city);
                setDistrict(myProfile.district);
                setChildAgeRange(myProfile.childAgeRange);
                setChildDiagnosis(myProfile.childDiagnosis);
                setBio(myProfile.bio);
                setContactPref(myProfile.contactPreference);
                setShowSetup(true);
              }}
              className="text-xs text-stone-400 hover:text-emerald-600 transition-colors"
              type="button"
            >
              编辑
            </button>
          </div>
        </div>
      )}

      {/* 档案设置表单 */}
      {showSetup && (
        <div className="bg-white rounded-2xl border border-emerald-200 p-4 mb-6 space-y-3">
          <h3 className="font-bold text-stone-800 flex items-center gap-2">
            <Heart className="w-4 h-4 text-emerald-500" />
            {myProfile ? '编辑我的档案' : '建立我的档案'}
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-stone-500 block mb-1">昵称 *</label>
              <input value={nickname} onChange={e => setNickname(e.target.value)}
                placeholder="怎么称呼你？" className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm
                focus:outline-none focus:ring-2 focus:ring-emerald-200" />
            </div>
            <div>
              <label className="text-xs text-stone-500 block mb-1">孩子年龄</label>
              <select value={childAgeRange} onChange={e => setChildAgeRange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-emerald-200 bg-white">
                <option value="">请选择</option>
                {ageRanges.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-stone-500 block mb-1">城市 *</label>
              <select value={city} onChange={e => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm
                           focus:outline-none focus:ring-2 focus:ring-emerald-200 bg-white">
                <option value="">请选择</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-stone-500 block mb-1">区/县</label>
              <input value={district} onChange={e => setDistrict(e.target.value)}
                placeholder="如：朝阳区" className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm
                focus:outline-none focus:ring-2 focus:ring-emerald-200" />
            </div>
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">诊断情况（可选）</label>
            <input value={childDiagnosis} onChange={e => setChildDiagnosis(e.target.value)}
              placeholder='如：中度自闭症，或"还在评估中"'
              className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm
                         focus:outline-none focus:ring-2 focus:ring-emerald-200" />
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">一句话介绍</label>
            <textarea value={bio} onChange={e => setBio(e.target.value)}
              placeholder="让大家了解你和孩子…"
              className="w-full min-h-[50px] p-3 rounded-lg border border-stone-200 text-sm resize-none
                         focus:outline-none focus:ring-2 focus:ring-emerald-200" />
            <p className="text-xs text-stone-400 mt-1">💡 例如：<span className="text-stone-500">"孩子四岁，刚确诊两个月，希望能和有经验的家长聊聊。"</span> 或 <span className="text-stone-500">"走了六年了，有一些经验可以分享。"</span></p>
          </div>

          <div>
            <label className="text-xs text-stone-500 block mb-1">愿意怎样被联系？</label>
            <div className="flex gap-1.5 flex-wrap">
              {['平台聊天', '先平台后加微信', '线下见面', '先线上熟悉再说'].map(opt => (
                <button
                  key={opt}
                  onClick={() => setContactPref(opt)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                    contactPref === opt
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                      : 'bg-stone-50 border-transparent text-stone-400 hover:bg-stone-100'
                  }`}
                  type="button"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            {myProfile && (
              <button onClick={() => setShowSetup(false)}
                className="flex-1 py-2 text-sm text-stone-500 hover:bg-stone-50 rounded-xl" type="button">
                取消
              </button>
            )}
            <button
              onClick={handleSaveProfile}
              disabled={!nickname.trim() || !city.trim()}
              className="flex-1 py-2.5 bg-emerald-500 text-white text-sm font-medium rounded-xl
                         hover:bg-emerald-600 disabled:opacity-30 transition-all" type="button"
            >
              保存
            </button>
          </div>
        </div>
      )}

      {/* Tab 切换 */}
      <div className="grid grid-cols-3 gap-2.5 mb-8">
        {tabs.map(({ key, label, emoji }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex flex-col items-center gap-1 p-4 rounded-2xl border-2 text-sm font-bold
                        transition-all active:scale-95 ${
                          activeTab === key
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm'
                            : 'border-transparent bg-stone-100 text-stone-400 hover:bg-stone-200'
                        }`}
            type="button"
          >
            <span className="text-2xl">{emoji}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 内容区 */}
      {activeTab === 'nearby' && <NearbyFamilies />}
      {activeTab === 'discussion' && <DiscussionBoard />}
      {activeTab === 'friends' && <FriendsPanel />}
    </div>
  );
}
