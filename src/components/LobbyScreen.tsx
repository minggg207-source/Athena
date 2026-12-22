import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ArenaBadgeId, MapTimePreference, MatchFormat, TacticalMatchMode } from '../game/types';
import { LOBBY_BACKGROUNDS } from '../lobby/backgroundRegistry';
import type { LobbyBannerTarget } from '../lobby/bannerRegistry';
import type { LobbyModeCardConfig, LobbyModeId } from '../lobby/modeRegistry';
import type { PlayerProfile } from '../lobby/playerProfile';
import { HeroesRosterView } from './lobby/HeroesRosterView';
import { LobbyBottomNav, type LobbyNavTab } from './lobby/LobbyBottomNav';
import { LobbyEventBanner } from './lobby/LobbyEventBanner';
import { LobbyHeroStage } from './lobby/LobbyHeroStage';
import { LobbyModeGrid } from './lobby/LobbyModeGrid';
import {
  EmblemView,
  FormationView,
  LobbyUtilityModal,
  ProfileView,
  type LobbyModalKind,
} from './lobby/LobbySubViews';
import { LobbyTopBar } from './lobby/LobbyTopBar';
import { MatchPrepModal } from './lobby/MatchPrepModal';

export interface LobbyScreenProps {
  profile: PlayerProfile;
  onUpdateProfile: (updater: (prev: PlayerProfile) => PlayerProfile) => void;
  mode: TacticalMatchMode;
  onChangeMode: (mode: TacticalMatchMode) => void;
  teamA: [string, string, string];
  teamB: [string, string, string];
  playerControlSlot: 0 | 1 | 2;
  onChangePlayerControlSlot: (slot: 0 | 1 | 2) => void;
  onChangeTeamA: (next: [string, string, string]) => void;
  onChangeTeamB: (next: [string, string, string]) => void;
  duelHeroA: string;
  duelHeroB: string;
  onChangeDuelHeroes: (heroA: string, heroB: string) => void;
  teamBBadges: [ArenaBadgeId | null, ArenaBadgeId | null, ArenaBadgeId | null];
  duelBadgeB: ArenaBadgeId | null;
  onChangeTeamBBadge: (index: 0 | 1 | 2, badgeId: ArenaBadgeId | null) => void;
  onChangeDuelBadgeB: (badgeId: ArenaBadgeId | null) => void;
  selectedMapId: string;
  onChangeMapId: (mapId: string) => void;
  mapTimePref: MapTimePreference;
  onChangeMapTimePref: (pref: MapTimePreference) => void;
  customGlbNames: Record<string, string>;
  onUploadGlb: (templateId: string, file: File) => Promise<void>;
  onClearGlb: (templateId: string) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMusic: () => void;
  onPlayUiSound: (kind: 'click' | 'confirm') => void;
  onParallaxChange?: (offset: { x: number; y: number }) => void;
  onStartMatch: (format: MatchFormat) => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  profile,
  onUpdateProfile,
  mode,
  onChangeMode,
  teamA,
  teamB,
  playerControlSlot,
  onChangePlayerControlSlot,
  onChangeTeamA,
  onChangeTeamB,
  duelHeroA,
  duelHeroB,
  onChangeDuelHeroes,
  teamBBadges,
  duelBadgeB,
  onChangeTeamBBadge,
  onChangeDuelBadgeB,
  selectedMapId,
  onChangeMapId,
  mapTimePref,
  onChangeMapTimePref,
  customGlbNames,
  onUploadGlb,
  onClearGlb,
  muted,
  onToggleMute,
  onOpenMusic,
  onPlayUiSound,
  onParallaxChange,
  onStartMatch,
}) => {
  const [activeTab, setActiveTab] = useState<LobbyNavTab>('LOBBY');
  const [selectedModeId, setSelectedModeId] = useState<LobbyModeId>('MODE_RANKED_3V3');
  const [matchPrep, setMatchPrep] = useState<{
    format: MatchFormat;
    intent: 'FIND_MATCH' | 'CREATE_ROOM';
  } | null>(null);
  const [utilityModal, setUtilityModal] = useState<LobbyModalKind>(null);
  const [inspectedRosterHeroId, setInspectedRosterHeroId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (matchPrep) {
          e.stopPropagation();
          setMatchPrep(null);
        } else if (utilityModal) {
          e.stopPropagation();
          setUtilityModal(null);
        } else if (activeTab !== 'LOBBY') {
          e.stopPropagation();
          setActiveTab('LOBBY');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeTab, matchPrep, utilityModal]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    onParallaxChange?.({ x: -nx, y: -ny });
  };

  const handleSelectNavTab = (tab: LobbyNavTab) => {
    onPlayUiSound('click');
    if (tab === 'EVENTS_LOCKED') {
      showToast('Mục Sự kiện sẽ mở trong bản cập nhật tiếp theo (COMING SOON).');
      return;
    }
    if (tab === 'SHOP_LOCKED') {
      showToast('Mục Cửa hàng đang được phát triển (COMING SOON).');
      return;
    }
    if (tab === 'HEROES') {
      setInspectedRosterHeroId(null);
    }
    setActiveTab(tab);
  };

  const handleBannerTarget = (target: LobbyBannerTarget) => {
    onPlayUiSound('confirm');
    if (target === 'RANKED_3V3') {
      setMatchPrep({ format: 'RANKED_3V3', intent: 'FIND_MATCH' });
    } else if (target === '3V3') {
      setMatchPrep({ format: '3V3', intent: 'FIND_MATCH' });
    } else if (target === '1V1') {
      setMatchPrep({ format: '1V1', intent: 'FIND_MATCH' });
    } else if (target === 'TRAINING') {
      setMatchPrep({ format: 'TRAINING', intent: 'FIND_MATCH' });
    } else if (target === 'HEROES') {
      setInspectedRosterHeroId(null);
      setActiveTab('HEROES');
    } else if (target === 'WORLDS') {
      setUtilityModal('BACKGROUNDS');
    }
  };

  const handleLockedModeClick = (modeCard: LobbyModeCardConfig) => {
    onPlayUiSound('click');
    showToast(`${modeCard.title} đang khóa · Sẽ ra mắt sớm (COMING SOON).`);
  };

  const bgTheme = LOBBY_BACKGROUNDS[profile.backgroundId] ?? LOBBY_BACKGROUNDS.fantasy_city_day;

  return (
    <div
      data-testid="eclipse-lobby-shell"
      onMouseMove={handleMouseMove}
      className="fixed inset-0 z-10 flex flex-col justify-between overflow-hidden text-slate-100"
    >
      {/* Top Player Bar */}
      <LobbyTopBar
        profile={profile}
        muted={muted}
        onToggleMute={() => {
          onToggleMute();
          onPlayUiSound('click');
        }}
        onOpenProfile={() => {
          onPlayUiSound('click');
          setActiveTab('PROFILE');
        }}
        onOpenBackgroundPicker={() => {
          onPlayUiSound('click');
          setUtilityModal('BACKGROUNDS');
        }}
        onOpenSettings={() => {
          onPlayUiSound('click');
          setUtilityModal('SETTINGS');
        }}
        onOpenNotifications={() => {
          onPlayUiSound('click');
          setUtilityModal('NOTIFICATIONS');
        }}
        onOpenFriends={() => {
          onPlayUiSound('click');
          setUtilityModal('FRIENDS');
        }}
        onOpenMusic={() => {
          onPlayUiSound('click');
          onOpenMusic();
        }}
      />

      {/* Non-blocking Coming Soon / Status Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          data-testid="lobby-toast"
          className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-amber-400/80 bg-slate-950/95 px-4 py-2 text-xs font-bold text-amber-200 shadow-2xl"
        >
          {toastMsg}
        </div>
      )}

      {/* Main Content Area */}
      <main
        className={`relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start overflow-y-auto overflow-x-hidden px-3 py-3 sm:px-6 ${
          activeTab === 'LOBBY' ? 'lg:justify-center' : 'py-4'
        }`}
      >
        {activeTab === 'LOBBY' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            {/* Zone A (Left): Representative Hero Stage */}
            <div className="lg:col-span-4 xl:col-span-4 flex justify-center lg:justify-start">
              <LobbyHeroStage
                representativeHeroId={profile.representativeHeroId}
                heroDisplayMode={profile.heroDisplayMode}
                onSelectHero={(heroId) => {
                  onPlayUiSound('confirm');
                  onUpdateProfile((prev) => ({ ...prev, representativeHeroId: heroId }));
                }}
                onToggleDisplayMode={(nextMode) => {
                  onPlayUiSound('click');
                  onUpdateProfile((prev) => ({ ...prev, heroDisplayMode: nextMode }));
                }}
                onInspectHero={(heroId) => {
                  onPlayUiSound('click');
                  setInspectedRosterHeroId(heroId);
                  setActiveTab('HEROES');
                }}
              />
            </div>

            {/* Zone B (Center & Right): Event Banner Carousel + 5 Game Mode Cards */}
            <div className="lg:col-span-8 xl:col-span-8 flex flex-col gap-3 lg:pl-4">
              <LobbyEventBanner onSelectBannerTarget={handleBannerTarget} />

              <LobbyModeGrid
                selectedModeId={selectedModeId}
                rankPoints={profile.rankPoints ?? 1000}
                onHoverOrSelect={setSelectedModeId}
                onStartRanked3v3Flow={(intent) => {
                  onPlayUiSound('confirm');
                  setMatchPrep({ format: 'RANKED_3V3', intent });
                }}
                onStart3v3Flow={(intent) => {
                  onPlayUiSound('confirm');
                  setMatchPrep({ format: '3V3', intent });
                }}
                onStart1v1Flow={(intent) => {
                  onPlayUiSound('confirm');
                  setMatchPrep({ format: '1V1', intent });
                }}
                onStartTrainingFlow={() => {
                  onPlayUiSound('confirm');
                  setMatchPrep({ format: 'TRAINING', intent: 'FIND_MATCH' });
                }}
                onLockedModeClick={handleLockedModeClick}
              />

              {/* Subtle World Context Footnote */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/75 bg-slate-950/82 px-3.5 py-1.5 text-[11px] text-slate-200 shadow-lg">
                <span>
                  Bối cảnh hiện tại: <strong className="text-amber-300">{bgTheme.name}</strong> ·{' '}
                  {bgTheme.subtitle}
                </span>
                <span className="text-slate-300">Bàn cờ chiến thuật 4×10 · Máu gốc 13 / 14 / 15</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'HEROES' && (
          <HeroesRosterView
            initialHeroId={inspectedRosterHeroId}
            representativeHeroId={profile.representativeHeroId}
            customGlbNames={customGlbNames}
            onSetRepresentative={(heroId) => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({ ...prev, representativeHeroId: heroId }));
              showToast('Đã cập nhật Tướng đại diện tại sảnh chính.');
            }}
            onUploadGlb={onUploadGlb}
            onClearGlb={onClearGlb}
            onClose={() => setActiveTab('LOBBY')}
          />
        )}

        {activeTab === 'EMBLEMS' && (
          <EmblemView
            equippedEmblemId={profile.equippedEmblemId}
            onSelectEmblem={(id) => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({ ...prev, equippedEmblemId: id }));
            }}
            heroArenaBadges={profile.heroArenaBadges}
            initialHeroId={profile.representativeHeroId}
            onAssignHeroArenaBadge={(heroId, badgeId) => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({
                ...prev,
                heroArenaBadges: {
                  ...prev.heroArenaBadges,
                  [heroId]: badgeId,
                },
              }));
            }}
            onClose={() => setActiveTab('LOBBY')}
          />
        )}

        {activeTab === 'FORMATIONS' && (
          <FormationView
            formations={profile.formations}
            activeTeamA={teamA}
            onApplyFormation={(ids) => {
              onPlayUiSound('confirm');
              onChangeTeamA(ids);
              showToast('Đã nạp đội hình 3v3 vào Đội A.');
            }}
            onSaveCurrentAsFormation={() => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({
                ...prev,
                formations: [
                  ...prev.formations.slice(0, 2),
                  {
                    id: `form_custom_${Date.now()}`,
                    name: 'Đội Hình Tùy Chỉnh',
                    teamIds: [...teamA] as [string, string, string],
                    note: 'Đội hình 3 tướng bạn vừa lưu từ hàng chờ 3v3.',
                  },
                ],
              }));
              showToast('Đã lưu Đội A hiện tại vào Trận Phái.');
            }}
            onStartWithFormation={(ids) => {
              onPlayUiSound('confirm');
              onChangeTeamA(ids);
              setMatchPrep({ format: '3V3', intent: 'FIND_MATCH' });
            }}
            onClose={() => setActiveTab('LOBBY')}
          />
        )}

        {activeTab === 'PROFILE' && (
          <ProfileView
            profile={profile}
            onUpdateName={(name) => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({ ...prev, name }));
              showToast(`Đã đổi tên thành ${name}.`);
            }}
            onSelectHero={(heroId) => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({ ...prev, representativeHeroId: heroId }));
            }}
            onSelectBackground={(bgId) => {
              onPlayUiSound('confirm');
              onUpdateProfile((prev) => ({ ...prev, backgroundId: bgId }));
            }}
            onClose={() => setActiveTab('LOBBY')}
          />
        )}
      </main>

      {/* Bottom 7-Tab Navigation Bar */}
      <LobbyBottomNav activeTab={activeTab} onSelectTab={handleSelectNavTab} />

      {/* Match Prep / Room Creation Modal (3v3 / 1v1 / Training) */}
      {matchPrep && (
        <MatchPrepModal
          format={matchPrep.format}
          intent={matchPrep.intent}
          mode={mode}
          teamA={teamA}
          teamB={teamB}
          playerControlSlot={playerControlSlot}
          rankPoints={profile.rankPoints ?? 1000}
          duelHeroA={duelHeroA}
          duelHeroB={duelHeroB}
          heroArenaBadges={profile.heroArenaBadges}
          teamBBadges={teamBBadges}
          duelBadgeB={duelBadgeB}
          selectedMapId={selectedMapId}
          mapTimePref={mapTimePref}
          formations={profile.formations}
          onChangeMode={onChangeMode}
          onChangeTeamA={onChangeTeamA}
          onChangeTeamB={onChangeTeamB}
          onChangePlayerControlSlot={onChangePlayerControlSlot}
          onChangeDuelHeroes={onChangeDuelHeroes}
          onChangeHeroArenaBadge={(heroId, badgeId) => {
            onPlayUiSound('click');
            onUpdateProfile((prev) => ({
              ...prev,
              heroArenaBadges: {
                ...prev.heroArenaBadges,
                [heroId]: badgeId,
              },
            }));
          }}
          onChangeTeamBBadge={(idx, badgeId) => {
            onPlayUiSound('click');
            onChangeTeamBBadge(idx, badgeId);
          }}
          onChangeDuelBadgeB={(badgeId) => {
            onPlayUiSound('click');
            onChangeDuelBadgeB(badgeId);
          }}
          onChangeMapId={(id) => {
            onPlayUiSound('click');
            onChangeMapId(id);
          }}
          onChangeMapTimePref={(pref) => {
            onPlayUiSound('click');
            onChangeMapTimePref(pref);
          }}
          onLaunchMatch={() => {
            const fmt = matchPrep.format;
            setMatchPrep(null);
            onPlayUiSound('confirm');
            onStartMatch(fmt);
          }}
          onClose={() => setMatchPrep(null)}
        />
      )}

      {/* Utility Modals (World Picker / Settings / Notifications / Friends) */}
      <LobbyUtilityModal
        kind={utilityModal}
        profile={profile}
        muted={muted}
        onToggleMute={onToggleMute}
        onSelectBackground={(bgId) => {
          onPlayUiSound('confirm');
          onUpdateProfile((prev) => ({ ...prev, backgroundId: bgId }));
        }}
        onSelectHeroDisplayMode={(heroDisplayMode) => {
          onPlayUiSound('click');
          onUpdateProfile((prev) => ({ ...prev, heroDisplayMode }));
        }}
        onUpdateName={(name) => {
          onPlayUiSound('confirm');
          onUpdateProfile((prev) => ({ ...prev, name }));
          showToast(`Đã lưu tên ${name}.`);
        }}
        onCreateRoom3v3={() => {
          setMatchPrep({ format: '3V3', intent: 'CREATE_ROOM' });
        }}
        onClose={() => setUtilityModal(null)}
      />
    </div>
  );
};
