import { useCallback, useEffect, useRef, useState } from 'react';
import { getWsUrl } from '../lib/runtimeUrls';
import { PublicPresence, UserProfile } from '../types';

interface UseRealtimeSocketArgs {
  profile: UserProfile | null;
  email: string;
  method: string;
}

export function useRealtimeSocket({ profile, email, method }: UseRealtimeSocketArgs) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<PublicPresence[]>([]);

  const sendWs = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  // Connect WebSocket when profile is available
  useEffect(() => {
    if (!profile) return;
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const ws = new WebSocket(getWsUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        ws.send(
          JSON.stringify({
            type: 'user:hello',
            uid: profile.uid,
            username: profile.username,
            displayName: profile.displayName,
            avatarUrl: profile.avatarUrl || '',
            overlayId: profile.overlayId || '',
            nameplateId: profile.nameplateId || '',
            fontId: profile.fontId || '',
            serverTag: profile.serverTag || null,
            currentActivity: profile.currentActivity || null,
            region: profile.region || 'Global / Multi-Region',
            email,
            method,
            status: profile.status || 'online',
          })
        );
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'presence:list' && Array.isArray(msg.users)) {
          setOnlineUsers(msg.users as PublicPresence[]);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!unmounted) {
          reconnectTimerRef.current = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [profile?.uid]);

  // Sync profile changes over WS
  useEffect(() => {
    if (!profile || !connected) return;
    sendWs({
      type: 'user:status',
      status: profile.status,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl || '',
      overlayId: profile.overlayId || '',
      nameplateId: profile.nameplateId || '',
      fontId: profile.fontId || '',
      serverTag: profile.serverTag || null,
      currentActivity: profile.currentActivity || null,
      region: profile.region || 'Global / Multi-Region',
    });
  }, [
    profile?.status,
    profile?.displayName,
    profile?.avatarUrl,
    profile?.overlayId,
    profile?.nameplateId,
    profile?.fontId,
    profile?.serverTag,
    profile?.currentActivity,
    profile?.region,
    connected,
    sendWs,
  ]);

  const updateLocationContext = useCallback(
    (serverName: string, channelName: string) => {
      sendWs({
        type: 'user:status',
        currentServerName: serverName,
        currentChannelName: channelName,
      });
    },
    [sendWs]
  );

  const emitTelemetry = useCallback(
    (kind: string, detail: string) => {
      sendWs({ type: 'telemetry:event', kind, detail });
    },
    [sendWs]
  );

  return {
    connected,
    onlineUsers,
    updateLocationContext,
    emitTelemetry,
  };
}
