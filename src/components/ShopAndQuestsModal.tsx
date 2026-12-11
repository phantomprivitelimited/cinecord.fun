import React, { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Check, Coins, ShoppingBag, Sparkles, Trophy, Type, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getFontClass, QUESTS, SHOP_ITEMS, ShopItem } from '../constants/catalog';
import { NitroTier, UserProfile } from '../types';
import { AvatarFrame } from './AvatarFrame';
import { ProfileFrameWrapper } from './ProfileFrameWrapper';
import { NameplateBar } from './NameplateBar';

interface ShopAndQuestsModalProps {
  profile: UserProfile;
  initialTab?: 'quests' | 'shop';
  eligibleQuestIds: Set<string>;
  onClose: () => void;
  onUpdated: (next: UserProfile) => void;
}

type ShopCategoryFilter =
  | 'all'
  | 'overlay'
  | 'profile_frame'
  | 'profile_effect'
  | 'nameplate'
  | 'font'
  | 'theme'
  | 'nitro';

const CATEGORY_TABS: { id: ShopCategoryFilter; label: string }[] = [
  { id: 'all', label: 'All Shop Items' },
  { id: 'nameplate', label: 'Nameplates' },
  { id: 'profile_effect', label: 'Profile Effects' },
  { id: 'profile_frame', label: 'Profile Frames' },
  { id: 'overlay', label: 'PFP Decorations' },
  { id: 'font', label: 'Fonts' },
  { id: 'theme', label: 'Themes' },
  { id: 'nitro', label: 'Nitro' },
];

export const ShopAndQuestsModal: React.FC<ShopAndQuestsModalProps> = ({
  profile,
  initialTab = 'quests',
  eligibleQuestIds,
  onClose,
  onUpdated,
}) => {
  const [tab, setTab] = useState<'quests' | 'shop'>(initialTab);
  const [filterCat, setFilterCat] = useState<ShopCategoryFilter>('all');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const completedSet = new Set(profile.completedQuests || []);
  const ownedSet = new Set(profile.ownedItems || ['theme-pitch-black', 'theme-obsidian-studio', 'font-default']);

  const claimQuest = async (questId: string, reward: number) => {
    if (completedSet.has(questId) || busy) return;
    setBusy(true);
    const boost = profile.nitroTier !== 'free' ? 2 : 1;
    const earned = reward * boost;
    const nextCompleted = Array.from(new Set([...completedSet, questId])).slice(0, 100);
    const nextCoins = profile.coins + earned;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        coins: nextCoins,
        completedQuests: nextCompleted,
        updatedAt: serverTimestamp(),
      });
      onUpdated({ ...profile, coins: nextCoins, completedQuests: nextCompleted });
      setNotice(`Claimed +${earned} Quest Coins! You can unlock any Shop item for free.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setBusy(false);
    }
  };

  const applyItemPatch = (item: ShopItem): Partial<UserProfile> => {
    const patch: Partial<UserProfile> = {};
    if (item.category === 'theme') patch.templateTheme = item.value;
    if (item.category === 'overlay') patch.overlayId = item.value;
    if (item.category === 'profile_frame') patch.profileFrameId = item.value;
    if (item.category === 'profile_effect') patch.profileEffectId = item.value;
    if (item.category === 'nameplate') patch.nameplateId = item.value;
    if (item.category === 'font') patch.fontId = item.value;
    if (item.category === 'nitro') patch.nitroTier = item.value as NitroTier;
    return patch;
  };

  const buyOrEquipItem = async (item: ShopItem) => {
    if (busy) return;
    const alreadyOwned =
      item.price === 0 ||
      ownedSet.has(item.id) ||
      (item.category === 'nitro' && profile.nitroTier === item.value);

    setBusy(true);
    setNotice('');
    try {
      if (alreadyOwned) {
        const patch = applyItemPatch(item);
        await updateDoc(doc(db, 'users', profile.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        onUpdated({ ...profile, ...patch });
        setNotice(`Equipped ${item.name}!`);
      } else {
        if (profile.coins < item.price) {
          setNotice(`Need ${item.price - profile.coins} more Quest Coins — complete any quest in Quest Hub to unlock for free!`);
          setBusy(false);
          return;
        }
        const nextCoins = profile.coins - item.price;
        const nextOwned = Array.from(new Set([...ownedSet, item.id])).slice(0, 250);
        const patch: Partial<UserProfile> = {
          coins: nextCoins,
          ownedItems: nextOwned,
          ...applyItemPatch(item),
        };

        await updateDoc(doc(db, 'users', profile.uid), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
        onUpdated({ ...profile, ...patch });
        setNotice(`Unlocked and equipped ${item.name} for free using Quest Coins!`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
    } finally {
      setBusy(false);
    }
  };

  const visibleItems = SHOP_ITEMS.filter((i) => filterCat === 'all' || i.category === filterCat);

  const categoryBadgeLabel = (cat: ShopItem['category']) => {
    switch (cat) {
      case 'overlay':
        return 'PFP Overlay';
      case 'profile_frame':
        return 'Profile Frame';
      case 'profile_effect':
        return 'Profile Effect';
      case 'nameplate':
        return 'Nameplate';
      case 'font':
        return 'Display Font';
      default:
        return cat;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-5xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-lg bg-[var(--bg-canvas)]">
            <button
              type="button"
              onClick={() => setTab('quests')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'quests' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Quests</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('shop')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === 'shop' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-sky-400" />
              <span>Cosmetics Shop</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-mono font-semibold text-amber-400 tabular-nums whitespace-nowrap">
              <Coins className="w-4 h-4" />
              <span>{profile.coins} Coins</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {notice && (
            <div className="px-4 py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs font-medium text-amber-300">
              {notice}
            </div>
          )}

          {tab === 'quests' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-[var(--text-secondary)]">
                  Complete quests around CineCord to earn Quest Coins and unlock all animated overlays, frames, profile effects, nameplates, fonts, themes, and Nitro completely free.
                </p>
                {profile.nitroTier !== 'free' && (
                  <span className="text-xs font-medium text-amber-400 inline-flex items-center gap-1 shrink-0 anim-pulse-glow">
                    <Sparkles className="w-3.5 h-3.5" />
                    2x Nitro Boost Active
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {QUESTS.map((q) => {
                  const claimed = completedSet.has(q.id);
                  const ready = eligibleQuestIds.has(q.id);
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                          <span>{q.category}</span>
                          <span className="font-mono font-semibold text-amber-400 tabular-nums">+{q.reward} Coins</span>
                        </div>
                        <h4 className="text-sm font-semibold font-display">{q.title}</h4>
                        <p className="text-xs text-[var(--text-secondary)]">{q.description}</p>
                      </div>

                      <button
                        type="button"
                        disabled={claimed || !ready || busy}
                        onClick={() => claimQuest(q.id, q.reward)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                          claimed
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : ready
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                        }`}
                      >
                        {claimed ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Reward Claimed</span>
                          </>
                        ) : ready ? (
                          <span>Claim +{profile.nitroTier !== 'free' ? q.reward * 2 : q.reward} Free Coins</span>
                        ) : (
                          <span>Complete Task to Unlock</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORY_TABS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilterCat(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                        filterCat === cat.id
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setTab('quests')}
                  className="text-xs font-medium text-amber-400 hover:underline inline-flex items-center gap-1"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Earn Free Coins in Quests</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {visibleItems.map((item) => {
                  const isOwned = item.price === 0 || ownedSet.has(item.id);
                  const isEquipped =
                    (item.category === 'theme' && (profile.templateTheme || 'pitch-black') === item.value) ||
                    (item.category === 'overlay' && profile.overlayId === item.value) ||
                    (item.category === 'profile_frame' && profile.profileFrameId === item.value) ||
                    (item.category === 'profile_effect' && profile.profileEffectId === item.value) ||
                    (item.category === 'nameplate' && profile.nameplateId === item.value) ||
                    (item.category === 'font' && (profile.fontId || 'font-default') === item.value) ||
                    (item.category === 'nitro' && profile.nitroTier === item.value);

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-[var(--text-muted)] capitalize">
                            {categoryBadgeLabel(item.category)}
                          </span>
                          <span
                            className="w-3 h-3 rounded-full border border-white/20 anim-pulse-glow"
                            style={{ backgroundColor: item.previewColor }}
                          />
                        </div>

                        {item.category === 'overlay' && (
                          <div className="py-3 flex justify-center">
                            <AvatarFrame
                              src={profile.avatarUrl}
                              name={profile.displayName}
                              overlayId={item.value}
                              size="md"
                            />
                          </div>
                        )}

                        {(item.category === 'profile_frame' || item.category === 'profile_effect') && (
                          <div className="pt-4 pb-2 flex justify-center">
                            <ProfileFrameWrapper
                              frameId={item.category === 'profile_frame' ? item.value : ''}
                              effectId={item.category === 'profile_effect' ? item.value : ''}
                              compact
                              className="w-28"
                            >
                              <div className="rounded-lg border border-white/10 bg-[#141418] overflow-hidden">
                                <div className="h-7 bg-[#20222a]" />
                                <div className="px-2.5 pb-2.5 -mt-3.5 space-y-1.5">
                                  <div className="w-7 h-7 rounded-full border-2 border-[#141418] bg-[#2a2d37] overflow-hidden flex items-center justify-center text-[10px] font-bold text-white/70">
                                    {profile.avatarUrl ? (
                                      <img
                                        src={profile.avatarUrl}
                                        alt={profile.displayName}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      (profile.displayName || 'U').slice(0, 1).toUpperCase()
                                    )}
                                  </div>
                                  <div className="h-1.5 w-14 rounded bg-white/20" />
                                  <div className="h-1 w-10 rounded bg-white/10" />
                                  <div className="h-1 w-16 rounded bg-white/10" />
                                </div>
                              </div>
                            </ProfileFrameWrapper>
                          </div>
                        )}

                        {item.category === 'nameplate' && (
                          <div className="py-3">
                            <NameplateBar
                              nameplateId={item.value}
                              fontId={profile.fontId}
                              displayName={profile.displayName}
                              avatarUrl={profile.avatarUrl}
                              overlayId={profile.overlayId}
                              compact
                            />
                          </div>
                        )}

                        {item.category === 'font' && (
                          <div className="py-3 px-3 rounded-lg border border-white/10 bg-[#111216] text-center overflow-hidden">
                            <p className={`text-base text-white truncate anim-float ${getFontClass(item.value)}`}>
                              {profile.displayName || 'SK SOLO G'}
                            </p>
                            <p className="text-[10px] text-[var(--text-muted)] inline-flex items-center gap-1 mt-0.5">
                              <Type className="w-3 h-3" />
                              <span>Live Font Preview</span>
                            </p>
                          </div>
                        )}

                        {item.category === 'theme' && (
                          <div className="py-2">
                            <div
                              className="h-12 rounded-lg border border-white/15 anim-shimmer-bar relative overflow-hidden flex items-center justify-between px-3"
                              style={{
                                backgroundImage: `linear-gradient(120deg, #09090b 0%, ${item.previewColor}55 50%, #09090b 100%)`,
                              }}
                            >
                              <span className="text-[11px] font-medium text-white/90">Animated Theme</span>
                              <span
                                className="w-4 h-4 rounded-full anim-pulse-glow border border-white/30"
                                style={{ backgroundColor: item.previewColor }}
                              />
                            </div>
                          </div>
                        )}

                        {item.category === 'nitro' && (
                          <div className="py-2 flex justify-center">
                            <div className="px-4 py-2 rounded-lg border border-white/15 bg-gradient-to-r from-amber-500/20 via-sky-500/20 to-fuchsia-500/20 anim-shimmer-bar flex items-center gap-2">
                              <Sparkles className="w-4 h-4 anim-twinkle" style={{ color: item.previewColor }} />
                              <span className="text-xs font-bold anim-float" style={{ color: item.previewColor }}>
                                2x Boost Active
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <h4 className="text-sm font-semibold font-display leading-snug">{item.name}</h4>
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{item.description}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={busy || isEquipped}
                        onClick={() => buyOrEquipItem(item)}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-semibold tabular-nums ${
                          isEquipped
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : isOwned
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        }`}
                      >
                        {isEquipped
                          ? 'Equipped'
                          : isOwned
                          ? 'Equip Now'
                          : `Free · ${item.price} Coins`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
