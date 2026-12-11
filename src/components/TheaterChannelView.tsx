import React, { useState } from 'react';
import { ExternalLink, Film, Menu, MessageSquare, Play, Search, Tv, Users, Youtube } from 'lucide-react';
import { Server, ServerChannel, ServerMember, UserProfile } from '../types';
import { ChatWorkspace } from './ChatWorkspace';

interface TheaterChannelViewProps {
  server: Server;
  channel: ServerChannel;
  profile: UserProfile;
  members: ServerMember[];
  onOpenMobileNav?: () => void;
  onOpenMobileMembers?: () => void;
  onCoinsSpent: (coins: number) => void;
  onTelemetry: (kind: string, detail: string) => void;
}

export const TheaterChannelView: React.FC<TheaterChannelViewProps> = ({
  server,
  channel,
  profile,
  members,
  onOpenMobileNav,
  onOpenMobileMembers,
  onCoinsSpent,
  onTelemetry,
}) => {
  const [provider, setProvider] = useState<'multimovies' | 'youtube'>('youtube');
  const [theaterUrl, setTheaterUrl] = useState('https://m1.multimovies.bar/');
  
  // YouTube state
  const [youtubeQuery, setYoutubeQuery] = useState('');
  const [youtubeVideoId, setYoutubeVideoId] = useState('5qap5aO4i9A'); // Default lofi / ambient cinematic stream or movie
  const [showSideChat, setShowSideChat] = useState(true);
  const [iframeError, setIframeError] = useState(false);

  const presetCatalog = [
    { title: 'MultiMovies Home', url: 'https://m1.multimovies.bar/' },
    { title: 'Trending Movies', url: 'https://m1.multimovies.bar/trending' },
    { title: 'Latest Web Series', url: 'https://m1.multimovies.bar/series' },
    { title: 'Action & Sci-Fi', url: 'https://m1.multimovies.bar/genre/action' },
  ];

  const youtubeSuggestions = [
    { title: 'Sci-Fi Epic Trailer', id: '8Qn_spdM5Zg' },
    { title: 'Action Movie Stream', id: '2Vv-BfVoq4g' },
    { title: 'Animation Masterpiece', id: 'g8Xhx97mXh0' },
    { title: 'Free Movie Showcase', id: 'LXb3EKWsInQ' },
  ];

  const handleYoutubeSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = youtubeQuery.trim();
    if (!q) return;

    // Check if input is a youtube watch URL or ID
    const watchMatch = q.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (watchMatch) {
      setYoutubeVideoId(watchMatch[1]);
      setYoutubeQuery('');
      return;
    }
    if (/^[\w-]{11}$/.test(q)) {
      setYoutubeVideoId(q);
      setYoutubeQuery('');
      return;
    }

    setYoutubeQuery('');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--bg-canvas)] min-w-0 overflow-hidden relative">
      {/* Top Header Bar */}
      <div className="h-14 px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between shrink-0 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenMobileNav && (
            <button
              type="button"
              onClick={onOpenMobileNav}
              aria-label="Open navigation"
              className="md:hidden p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-2 text-[var(--accent)] shrink-0">
            <Film className="w-5 h-5" />
            <span className="font-bold font-display text-base">🎬 {channel.name}</span>
          </div>
          <div className="h-4 w-px bg-[var(--border-subtle)] hidden sm:block" />
          
          {/* Provider Switcher */}
          <div className="flex items-center bg-[var(--bg-elevated)] p-0.5 rounded-lg border border-[var(--border-subtle)] shrink-0">
            <button
              type="button"
              onClick={() => { setProvider('youtube'); setIframeError(false); }}
              className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                provider === 'youtube' ? 'bg-rose-600 text-white shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Youtube className="w-3.5 h-3.5" />
              <span>YouTube Watch Party</span>
            </button>
            <button
              type="button"
              onClick={() => { setProvider('multimovies'); setIframeError(false); }}
              className={`px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                provider === 'multimovies' ? 'bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>MultiMovies</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSideChat((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-subtle)] inline-flex items-center gap-1.5 transition-colors ${
              showSideChat ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent' : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Theater Chat</span>
          </button>
          {onOpenMobileMembers && (
            <button
              type="button"
              onClick={onOpenMobileMembers}
              aria-label="Open members"
              className="lg:hidden p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            >
              <Users className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Sub-bar: YouTube Search or MultiMovies Quick Catalog */}
      {provider === 'youtube' ? (
        <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <form onSubmit={handleYoutubeSearch} className="flex-1 max-w-lg flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={youtubeQuery}
                onChange={(e) => setYoutubeQuery(e.target.value)}
                placeholder="Search movies, trailers or paste YouTube link..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg text-xs bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm shrink-0"
            >
              Load Video
            </button>
          </form>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-medium text-[var(--text-muted)] shrink-0 mr-1">Suggestions:</span>
            {youtubeSuggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setYoutubeVideoId(item.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                  youtubeVideoId === item.id
                    ? 'bg-rose-600 text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                }`}
              >
                {item.title}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <Tv className="w-3 h-3 text-[var(--accent)]" /> Quick Catalog:
          </span>
          {presetCatalog.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => {
                setTheaterUrl(item.url);
                setIframeError(false);
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                theaterUrl === item.url
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] shadow-sm'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              {item.title}
            </button>
          ))}
          <a
            href={theaterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto px-3 py-1 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] inline-flex items-center gap-1 shrink-0 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ExternalLink className="w-3 h-3" /> Open in Tab
          </a>
        </div>
      )}

      {/* Main Theater View + Companion Chat Split */}
      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 flex flex-col min-w-0 bg-black relative">
          {provider === 'youtube' ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1&enablejsapi=1`}
              title="YouTube Watch Party"
              className="w-full h-full border-0 bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
            />
          ) : iframeError ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[var(--bg-canvas)] space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center">
                <Film className="w-8 h-8" />
              </div>
              <div className="max-w-md space-y-1">
                <h3 className="text-lg font-bold font-display">MultiMovies Security Sandbox Restriction</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Some external streaming providers restrict direct in-app iframe embedding. Click below to open MultiMovies in a full tab!
                </p>
              </div>
              <a
                href={theaterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent)] text-[var(--accent-contrast)] inline-flex items-center gap-2 shadow-lg hover:opacity-95"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Launch MultiMovies Theater in New Tab</span>
              </a>
            </div>
          ) : (
            <iframe
              src={theaterUrl}
              title="MultiMovies Theater"
              className="w-full h-full border-0 bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              onError={() => setIframeError(true)}
            />
          )}
        </div>

        {/* Companion Chat Drawer */}
        {showSideChat && (
          <div className="w-80 sm:w-96 border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col shrink-0 h-full shadow-xl z-20">
            <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0 bg-[var(--bg-canvas)]">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-semibold uppercase tracking-wider font-display">Theater Live Chat</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">
                Sync Active
              </span>
            </div>
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <ChatWorkspace
                mode="channel"
                profile={profile}
                server={server}
                channel={channel}
                canText={true}
                canSendMedia={true}
                isStaff={true}
                onSelectAuthor={() => {}}
                onCoinsSpent={onCoinsSpent}
                onTelemetry={onTelemetry}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
